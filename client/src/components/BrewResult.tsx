import { Card } from "@/components/ui/card";
import { Lightbulb } from "lucide-react";
import { type Brew, formatRange, formatTime } from "@/lib/brew";

interface BrewResultProps {
  brew: Brew;
  /** Seconds. */
  time: number;
  suggestion: string | null;
}

export default function BrewResult({ brew, time, suggestion }: BrewResultProps) {
  const espresso = brew.recipe.kind === "espresso";
  const { min, max } = brew.target;
  const fmt = (s: number) => (espresso ? `${s.toFixed(1)}s` : formatTime(s));
  const status =
    time < min ? `${fmt(min - time)} faster than target` : time > max ? `${fmt(time - max)} slower than target` : "Inside the target window";
  const good = time >= min && time <= max;

  return (
    <div className="space-y-3" data-testid="brew-result">
      <Card className={`p-4 text-center ${good ? "border-emerald-500/40 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
        <p className="text-sm text-muted-foreground">Finished in</p>
        <p className="font-mono text-3xl font-bold">{fmt(time)}</p>
        <p className="text-sm mt-1">
          {status} <span className="text-muted-foreground">({formatRange(brew.target, espresso)})</span>
        </p>
      </Card>

      {suggestion && (
        <Card className="p-4 flex gap-3" data-testid="brew-suggestion">
          <Lightbulb className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Next time</p>
            <p className="text-sm text-muted-foreground">{suggestion}</p>
          </div>
        </Card>
      )}
    </div>
  );
}
