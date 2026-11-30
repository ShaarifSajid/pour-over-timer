import type { BrewLog, Coffee, DialIn, PourStep, Recipe, Taste, TimeRange } from "./types";
import { targetWindow } from "./recipes";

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
  ratio: string;
  target: TimeRange;
  dialIn?: DialIn;
  /** Grinder setting to use, when the coffee has a dial-in. */
  grind?: number;
  grindLabel: string;
  /** Where the grind came from, so the UI can explain it. */
  grindSource: "logged" | "coffee" | "recipe";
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

export function resolveBrew(recipe: Recipe, coffee: Coffee | null, logs: BrewLog[], multiplier = 1): Brew {
  const dialIn = coffee?.dialIn[recipe.kind];
  const target = targetWindow(recipe);
  const dialedLog = coffee
    ? logsFor(logs, coffee.id, recipe.kind).find((l) => l.grind != null && isDialedIn(l, target))
    : undefined;
  const grind = dialedLog?.grind ?? dialIn?.grind;
  const unit = dialIn?.unit ?? "clicks";
  const grinder = dialIn?.grinder;

  const grindLabel =
    grind != null ? `${grind} ${unit}${grinder ? ` on ${grinder}` : ""}` : recipe.grindHint;
  const grindSource = dialedLog ? "logged" : dialIn ? "coffee" : "recipe";
  const temp = dialIn?.temp ?? recipe.temp;

  if (recipe.kind === "espresso") {
    return {
      recipe, coffee, dose: recipe.dose, yield: recipe.yield, steps: [], temp,
      ratio: ratioLabel(recipe.dose, recipe.yield), target, dialIn, grind, grindLabel, grindSource, dialedLog,
    };
  }

  const dose = Math.round(recipe.dose * multiplier);
  const water = Math.round(recipe.water * multiplier);
  return {
    recipe, coffee, dose, water, temp, target, dialIn, grind, grindLabel, grindSource, dialedLog,
    ratio: ratioLabel(recipe.dose, recipe.water),
    steps: recipe.steps.map((s) => ({ ...s, water: Math.round(s.water * multiplier) })),
  };
}

/** What to change next time, given how a brew went. */
export function suggestNext(brew: Brew, time: number, taste: Taste, grind?: number): string {
  const espresso = brew.recipe.kind === "espresso";
  const { target } = brew;
  const fast = time < target.min;
  const slow = time > target.max;
  const step = brew.dialIn?.step ?? (espresso ? { min: 1, max: 2 } : { min: 3, max: 4 });
  const unit = brew.dialIn?.unit ?? "clicks";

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
