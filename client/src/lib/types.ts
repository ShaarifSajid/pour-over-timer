export type BrewKind = "pourover" | "espresso";

/** Generic grind size; a grinder maps it to its own settings. */
export type GrindSize = "fine" | "medium-fine" | "medium" | "medium-coarse";

/** Inclusive time window in seconds. */
export interface TimeRange {
  min: number;
  max: number;
}

export interface PourStep {
  /** Seconds this step lasts. */
  duration: number;
  /** Grams of water added during this step; 0 for a wait or drawdown. */
  water: number;
  /**
   * Seconds spent pouring at the start of the step; the rest is waiting.
   * Defaults to about 5g per second. Equal to duration for a pour that fills the step.
   */
  pour?: number;
  instruction: string;
  technique?: string;
  /** What to do once the pour is done, e.g. "Swirl to flatten the bed". */
  after?: string;
}

interface RecipeBase {
  id: string;
  name: string;
  author: string;
  description: string;
  /** Brewer shown on the card, e.g. "V60", "Chemex", "Espresso". */
  method: string;
  /** Grams of coffee. */
  dose: number;
  /** Celsius. */
  temp: number;
  /** Generic grind guidance, used when no grinder setting applies. */
  grindHint: string;
  /** Mapped to a setting on the selected grinder. */
  grindSize: GrindSize;
  targetTime?: TimeRange;
  notes?: string[];
  /** Set when the recipe was written for one specific coffee. */
  coffeeId?: string;
}

export interface PourOverRecipe extends RecipeBase {
  kind: "pourover";
  /** Total grams of water. */
  water: number;
  steps: PourStep[];
}

export interface EspressoRecipe extends RecipeBase {
  kind: "espresso";
  /** Grams of liquid espresso out. */
  yield: number;
  targetTime: TimeRange;
}

export type Recipe = PourOverRecipe | EspressoRecipe;

/** How a coffee is dialed in for one kind of brew. */
export interface DialIn {
  /** Grinder name as shown. */
  grinder: string;
  /** Id from the equipment list; older saved coffees only have the name. */
  grinderId?: string;
  grind: number;
  unit: string;
  /** How far to move the grinder per adjustment. */
  step: { min: number; max: number };
  /** Overrides the recipe temperature when set. */
  temp?: number;
}

export interface Coffee {
  id: string;
  name: string;
  roaster: string;
  origin?: string;
  producer?: string;
  variety?: string;
  process?: string;
  roast?: string;
  tastingNotes: string[];
  notes: string[];
  /** Coffee-specific troubleshooting per brew kind, shown verbatim. */
  adjustments: Partial<Record<BrewKind, string[]>>;
  dialIn: Partial<Record<BrewKind, DialIn>>;
  /** Built-in coffees ship with the app and can't be deleted. */
  builtIn?: boolean;
}

export type Taste = "sour" | "balanced" | "bitter" | "harsh";

export interface BrewLog {
  id: string;
  /** ISO timestamp. */
  date: string;
  coffeeId: string | null;
  recipeId: string;
  kind: BrewKind;
  /** Grinder used, so settings from another grinder aren't reused. */
  grinderId?: string;
  grind?: number;
  /** Seconds. */
  time: number;
  /** Espresso only: grams out. */
  yield?: number;
  taste: Taste;
  note?: string;
}
