import type { BrewLog, Coffee, DialIn, PourStep, Recipe, Taste, TimeRange } from "./types";
import { targetWindow } from "./recipes";
import { grinderIdFor, type Gear } from "./equipment";

/** A recipe with a coffee's dial-in applied: everything the timer needs. */
export interface Brew {
  recipe: Recipe;
  coffee: Coffee | null;
  dose: number;
  /** Pour-over total water, grams. */
  water?: number;
  /** Espresso grams out. */
  yield?: number;
  steps: PourStep[];
  temp: number;
  /** "93°" or "Fixed" when the machine has no temperature control. */
  tempLabel: string;
  ratio: string;
  target: TimeRange;
  /** The coffee's dial-in, when it was made on the selected grinder. */
  dialIn?: DialIn;
  gear: Gear;
  unit: string;
  /** How far to move the grinder per adjustment. */
  step: { min: number; max: number };
  /** Grinder setting to use, when one is known. */
  grind?: number;
  grindLabel: string;
  /** Where the grind came from, so the UI can explain it. */
  grindSource: "logged" | "coffee" | "grinder" | "recipe";
  /** Set when the coffee was dialed in on a different grinder. */
  otherGrinderDialIn?: DialIn;
  /** The log the grind came from, when it came from one. */
  dialedLog?: BrewLog;
}

export function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
}

export function formatRange(range: TimeRange, espresso = false) {
  return espresso ? `${range.min}-${range.max}s` : `${formatTime(range.min)}-${formatTime(range.max)}`;
}

function ratioLabel(dose: number, out: number) {
  const r = out / dose;
  return `1:${Number.isInteger(r) ? r : r.toFixed(1)}`;
}

/** Logs for one coffee and brew kind, newest first. */
export function logsFor(logs: BrewLog[], coffeeId: string | null, kind: Recipe["kind"]) {
  return logs.filter((l) => l.coffeeId === coffeeId && l.kind === kind);
}

/** True when a brew tasted right and finished inside its target window. */
export function isDialedIn(log: BrewLog, target: TimeRange) {
  return log.taste === "balanced" && log.time >= target.min && log.time <= target.max;
}

/** Scales gram amounts written in step text, e.g. "Pour to 150g". */
function scaleGrams(text: string | undefined, multiplier: number) {
  if (!text || multiplier === 1) return text;
  return text.replace(/(\d+)g\b/g, (_, n: string) => `${Math.round(Number(n) * multiplier)}g`);
}

/** About how fast a gooseneck kettle pours, for steps that don't say. */
const POUR_RATE = 5;

/** Seconds of pouring in a step, scaled with the batch. 0 for a wait step. */
function pourSeconds(step: PourStep, multiplier: number) {
  if (step.water <= 0) return 0;
  const base = step.pour ?? Math.ceil(step.water / POUR_RATE);
  // A pour that fills its step (e.g. "pour to 300g by 1:15") stays that way.
  if (base >= step.duration) return step.duration;
  return Math.min(step.duration, Math.max(5, Math.round(base * multiplier)));
}

/** A log or dial-in without a grinder id predates gear selection and counts as a match. */
function sameGrinder(grinderId: string | undefined, gear: Gear) {
  return grinderId == null || grinderId === gear.grinder.id;
}

export function resolveBrew(recipe: Recipe, coffee: Coffee | null, logs: BrewLog[], gear: Gear, multiplier = 1): Brew {
  const { grinder, machine } = gear;
  const coffeeDialIn = coffee?.dialIn[recipe.kind];
  const dialInGrinder = coffeeDialIn && (coffeeDialIn.grinderId ?? grinderIdFor(coffeeDialIn.grinder));
  const dialIn = coffeeDialIn && sameGrinder(dialInGrinder, gear) ? coffeeDialIn : undefined;
  const target = targetWindow(recipe);
  const dialedLog = coffee
    ? logsFor(logs, coffee.id, recipe.kind).find(
        (l) => l.grind != null && sameGrinder(l.grinderId, gear) && isDialedIn(l, target),
      )
    : undefined;
  const range = grinder.settings?.[recipe.grindSize];
  const unit = dialIn?.unit ?? grinder.unit;
  const step = dialIn?.step ?? grinder.step[recipe.kind];

  let grind: number | undefined;
  let grindLabel: string;
  let grindSource: Brew["grindSource"];
  if (dialedLog?.grind != null) {
    grind = dialedLog.grind;
    grindSource = "logged";
    grindLabel = `${grind} ${unit} on ${grinder.name}`;
  } else if (dialIn) {
    grind = dialIn.grind;
    grindSource = "coffee";
    grindLabel = `${grind} ${unit} on ${dialIn.grinder}`;
  } else if (range) {
    grind = Math.round((range.min + range.max) / 2);
    grindSource = "grinder";
    grindLabel = `${range.min}-${range.max} ${unit} on ${grinder.name}`;
  } else {
    grindSource = "recipe";
    grindLabel = recipe.grindHint;
  }

  const fixedTemp = recipe.kind === "espresso" && !machine.tempAdjustable;
  // Temperature belongs to the coffee, not the grinder, so apply it either way.
  const temp = coffeeDialIn?.temp ?? recipe.temp;
  const tempLabel = fixedTemp ? "Fixed" : `${temp}°`;
  const otherGrinderDialIn = coffeeDialIn && !dialIn ? coffeeDialIn : undefined;
  const shared = { recipe, coffee, temp, tempLabel, target, dialIn, gear, unit, step, grind, grindLabel, grindSource, dialedLog, otherGrinderDialIn };

  if (recipe.kind === "espresso") {
    return { ...shared, dose: recipe.dose, yield: recipe.yield, steps: [], ratio: ratioLabel(recipe.dose, recipe.yield) };
  }

  const dose = Math.round(recipe.dose * multiplier);
  const water = Math.round(recipe.water * multiplier);
  return {
    ...shared, dose, water,
    ratio: ratioLabel(recipe.dose, recipe.water),
    steps: recipe.steps.map((s) => ({
      ...s,
      water: Math.round(s.water * multiplier),
      pour: pourSeconds(s, multiplier),
      instruction: scaleGrams(s.instruction, multiplier)!,
      technique: scaleGrams(s.technique, multiplier),
    })),
  };
}

/** What to change next time, given how a brew went. */
export function suggestNext(brew: Brew, time: number, taste: Taste, grind?: number): string {
  const espresso = brew.recipe.kind === "espresso";
  const { target } = brew;
  const fast = time < target.min;
  const slow = time > target.max;
  const { step, unit } = brew;

  const move = (direction: "finer" | "coarser") => {
    if (grind == null) return `Grind ${direction} next time.`;
    const sign = direction === "finer" ? -1 : 1;
    const a = grind + sign * step.min;
    const b = grind + sign * step.max;
    const [lo, hi] = a < b ? [a, b] : [b, a];
    return `Grind ${direction} next time: try ${lo === hi ? lo : `${lo}-${hi}`} ${unit}.`;
  };

  if (taste === "sour") return move("finer");
  if (taste === "bitter") return move("coarser");
  if (taste === "harsh") {
    if (!fast && !slow) {
      return espresso
        ? "Harsh at a normal time: try a longer ratio (a few grams more out) before changing grind."
        : "Harsh at a normal time: lower the water 2-3°C before changing grind.";
    }
    return move(fast ? "finer" : "coarser");
  }
  // Balanced taste: only the time can still be off.
  if (fast) return `Tasted good but ran fast. If it was thin, ${move("finer").toLowerCase()}`;
  if (slow) return `Tasted good but ran slow. If it starts drying out, ${move("coarser").toLowerCase()}`;
  return grind != null ? `Dialed in. Keep ${grind} ${unit}.` : "Dialed in. Keep this grind.";
}
