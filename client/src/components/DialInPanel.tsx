import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import type { BrewLog } from "@/lib/types";
import { type Brew, formatRange, formatTime, isDialedIn } from "@/lib/brew";
import { getRecipeById, targetWindow } from "@/lib/recipes";

interface DialInPanelProps {
  brew: Brew;
  /** This coffee's logs for this kind of brew, newest first. */
  logs: BrewLog[];
  onDeleteLog: (id: string) => void;
}

const tasteLabel: Record<BrewLog["taste"], string> = {
  sour: "Sour",
  balanced: "Balanced",
  bitter: "Bitter",
  harsh: "Harsh",
};

export default function DialInPanel({ brew, logs, onDeleteLog }: DialInPanelProps) {
  const espresso = brew.recipe.kind === "espresso";
  const coffeeAdjustments = brew.coffee?.adjustments[brew.recipe.kind] ?? [];
  const { step, unit } = brew;
  const stepText = `${step.min === step.max ? step.min : `${step.min}-${step.max}`} ${unit} at a time`;
  const machineTips = espresso ? brew.gear.machine.tips : [];
  const recipeNotes = brew.recipe.notes ?? [];
  const generic = espresso
    ? [
        `Sour or fast: grind finer, ${stepText}.`,
        "Bitter or slow: grind coarser.",
        "Keep the dose the same while dialing in; change one thing at a time.",
      ]
    : [
        `Sour, thin, or fast: grind finer, ${stepText}.`,
        "Bitter, dry, or slow: grind coarser.",
        "Change one thing at a time, and log what you changed.",
      ];

  return (
    <div className="space-y-5 text-sm">
      <section className="space-y-1">
        <h3 className="font-semibold">Target</h3>
        <p className="text-muted-foreground">
          Finish in <span className="font-mono text-foreground">{formatRange(brew.target, espresso)}</span>
          {brew.grindSource === "logged" && brew.dialedLog && (
            <>. Your last dialed-in brew used <span className="text-foreground font-medium">{brew.grindLabel}</span>.</>
          )}
        </p>
        {brew.otherGrinderDialIn && (
          <p className="text-muted-foreground">
            {brew.coffee?.name} was dialed in at {brew.otherGrinderDialIn.grind} {brew.otherGrinderDialIn.unit} on{" "}
            {brew.otherGrinderDialIn.grinder}, which doesn't carry over to the {brew.gear.grinder.name}. Log a few brews to
            find your setting.
          </p>
        )}
      </section>

      {recipeNotes.length > 0 && (
        <section className="space-y-1">
          <h3 className="font-semibold">Recipe notes</h3>
          <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
            {recipeNotes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </section>
      )}

      {machineTips.length > 0 && (
        <section className="space-y-1">
          <h3 className="font-semibold">On the {brew.gear.machine.name}</h3>
          <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
            {machineTips.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
      )}

      {brew.coffee && coffeeAdjustments.length > 0 && (
        <section className="space-y-1">
          <h3 className="font-semibold">Adjusting {brew.coffee.name}</h3>
          <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
            {coffeeAdjustments.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </section>
      )}

      <section className="space-y-1">
        <h3 className="font-semibold">General rules</h3>
        <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
          {generic.map((g) => <li key={g}>{g}</li>)}
        </ul>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold">
          Your {espresso ? "shots" : "brews"}{brew.coffee ? ` of ${brew.coffee.name}` : ""}
        </h3>
        {logs.length === 0 ? (
          <p className="text-muted-foreground">
            {espresso ? "Nothing logged yet. Tap Stop when the shot ends to log how it went." : "Nothing logged yet. Tap Done when you finish a brew to log how it went."}
          </p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {logs.slice(0, 8).map((log) => {
              const logRecipe = getRecipeById(log.recipeId);
              const target = logRecipe ? targetWindow(logRecipe) : brew.target;
              return (
                <li key={log.id} className="flex items-center gap-3 pl-3">
                  <div className="flex-1 min-w-0 py-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-mono">{espresso ? `${log.time.toFixed(1)}s` : formatTime(log.time)}</span>
                      {log.grind != null && <span className="font-mono">{log.grind} {unit}</span>}
                      {log.yield != null && <span className="font-mono">{log.yield}g out</span>}
                      <Badge variant={isDialedIn(log, target) ? "default" : "secondary"}>{tasteLabel[log.taste]}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {new Date(log.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                      {" · "}{logRecipe?.name ?? "Recipe"}
                      {log.note ? ` · ${log.note}` : ""}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label="Delete this log" onClick={() => onDeleteLog(log.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
