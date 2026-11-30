import type { BrewKind, GrindSize, TimeRange } from "./types";

export interface Grinder {
  id: string;
  name: string;
  /** What one adjustment is called, e.g. "clicks". */
  unit: string;
  /** How far to move per adjustment while dialing in. */
  step: Record<BrewKind, { min: number; max: number }>;
  /** Starting range for each grind size. Missing for grinders we don't know. */
  settings?: Record<GrindSize, TimeRange>;
}

export interface Machine {
  id: string;
  name: string;
  /** False when the machine has no temperature control. */
  tempAdjustable: boolean;
  /** Shown in the espresso Dial-in tab. */
  tips: string[];
}

export const grinders: Grinder[] = [
  {
    id: "k6",
    name: "Kingrinder K6",
    unit: "clicks",
    step: { pourover: { min: 3, max: 4 }, espresso: { min: 1, max: 2 } },
    // Starting points from Kingrinder's manual (about 40 clicks for espresso,
    // 80-100 for pour over), counted from the burrs touching.
    settings: {
      fine: { min: 35, max: 45 },
      "medium-fine": { min: 80, max: 90 },
      medium: { min: 90, max: 100 },
      "medium-coarse": { min: 100, max: 110 },
    },
  },
  {
    id: "other",
    name: "Other grinder",
    unit: "clicks",
    step: { pourover: { min: 2, max: 3 }, espresso: { min: 1, max: 1 } },
  },
];

export const machines: Machine[] = [
  {
    id: "bambino",
    name: "Breville Bambino",
    tempAdjustable: false,
    tips: [
      "The 2-cup single-wall basket holds about 16-19g; 18g is Breville's suggested dose.",
      "Dial in with the single-wall baskets. The dual-wall (pressurized) ones mask grind changes, so the timer and suggestions won't mean much with them.",
      "Start the timer when you press the button. The Bambino's low-pressure pre-infusion counts toward shot time.",
      "Brew temperature isn't adjustable. For light roasts, pull a blank shot first to heat the portafilter, and reach for a longer ratio instead of hotter water.",
    ],
  },
  {
    id: "other",
    name: "Other machine",
    tempAdjustable: true,
    tips: [],
  },
];

export interface Gear {
  grinder: Grinder;
  machine: Machine;
}

export interface GearIds {
  grinderId: string;
  machineId: string;
}

export const defaultGearIds: GearIds = { grinderId: "k6", machineId: "bambino" };

export function resolveGear(ids: GearIds): Gear {
  return {
    grinder: grinders.find((g) => g.id === ids.grinderId) ?? grinders[grinders.length - 1],
    machine: machines.find((m) => m.id === ids.machineId) ?? machines[machines.length - 1],
  };
}

/** Matches a saved grinder name or id to the equipment list. */
export function grinderIdFor(nameOrId: string | undefined): string | undefined {
  if (!nameOrId) return undefined;
  const key = nameOrId.trim().toLowerCase();
  return grinders.find((g) => g.id === key || g.name.toLowerCase() === key)?.id ?? "other";
}
