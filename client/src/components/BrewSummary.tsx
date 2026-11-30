import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { type Brew, formatRange } from "@/lib/brew";

interface BrewSummaryProps {
  brew: Brew;
  multiplier?: number;
  onMultiplierChange?: (multiplier: number) => void;
  disabled?: boolean;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-mono text-lg font-semibold leading-tight truncate">{value}</p>
    </div>
  );
}

export default function BrewSummary({ brew, multiplier, onMultiplierChange, disabled }: BrewSummaryProps) {
  const espresso = brew.recipe.kind === "espresso";

  return (
    <Card className="p-4 space-y-3">
      <div className="grid grid-cols-4 gap-3">
        <Stat label="Coffee" value={`${brew.dose}g`} />
        <Stat label={espresso ? "Out" : "Water"} value={`${espresso ? brew.yield : brew.water}g`} />
        <Stat label="Ratio" value={brew.ratio} />
        <Stat label="Temp" value={`${brew.temp}°`} />
      </div>

      <div className="pt-3 border-t flex items-end justify-between gap-3">
        <div className="min-w-0 text-sm space-y-0.5">
          <p>
            <span className="text-muted-foreground">Grind </span>
            <span className="font-medium">{brew.grindLabel}</span>
          </p>
          <p>
            <span className="text-muted-foreground">Target </span>
            <span className="font-mono font-medium">{formatRange(brew.target, espresso)}</span>
          </p>
        </div>

        {!espresso && onMultiplierChange && (
          <div className="flex gap-1.5 shrink-0" aria-label="Servings">
            {[1, 2, 3].map((m) => (
              <Button
                key={m}
                variant={multiplier === m ? "default" : "outline"}
                className="h-11 w-11 p-0"
                disabled={disabled}
                onClick={() => onMultiplierChange(m)}
                aria-pressed={multiplier === m}
                data-testid={`button-multiplier-${m}`}
              >
                {m}x
              </Button>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
