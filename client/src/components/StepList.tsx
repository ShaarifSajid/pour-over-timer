import { Check, Droplet, Hourglass } from "lucide-react";
import type { PourStep } from "@/lib/types";
import { formatTime } from "@/lib/brew";

interface StepListProps {
  steps: PourStep[];
  /** Start time of each step, in seconds. */
  starts: number[];
  currentIndex: number;
  started: boolean;
}

export default function StepList({ steps, starts, currentIndex, started }: StepListProps) {
  let total = 0;

  return (
    <ol className="space-y-2" data-testid="step-list">
      {steps.map((step, i) => {
        total += step.water;
        const active = started && i === currentIndex;
        const done = started && i < currentIndex;
        const pour = step.water > 0;

        return (
          <li
            key={i}
            className={`rounded-lg border p-3 flex items-start gap-3 transition-all ${
              active ? "border-primary bg-primary/5" : ""
            } ${started && i > currentIndex ? "opacity-60" : ""}`}
          >
            <div
              className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                done ? "bg-primary text-primary-foreground" : active ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
              }`}
            >
              {done ? <Check className="w-4 h-4" /> : i + 1}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-sm leading-snug">{step.instruction}</p>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{formatTime(starts[i])}</span>
              </div>
              {step.technique && <p className="text-xs text-muted-foreground mt-0.5">{step.technique}</p>}
              {step.after && <p className="text-xs text-muted-foreground mt-0.5">After the pour: {step.after.charAt(0).toLowerCase() + step.after.slice(1)}</p>}
              <p className="text-xs mt-1 flex items-center gap-1.5 text-muted-foreground">
                {pour ? (
                  <>
                    <Droplet className="w-3.5 h-3.5 text-primary" />
                    <span>
                      <span className="font-mono">+{step.water}g to {total}g</span>
                      {" · "}
                      {step.pour != null && step.pour < step.duration
                        ? `pour ${step.pour}s, wait ${step.duration - step.pour}s`
                        : `pour over ${step.duration}s`}
                    </span>
                  </>
                ) : (
                  <>
                    <Hourglass className="w-3.5 h-3.5" />
                    <span>Wait {step.duration}s</span>
                  </>
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
