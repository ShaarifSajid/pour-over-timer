import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Droplet, Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ThemeToggle from "@/components/ThemeToggle";
import BrewSummary from "@/components/BrewSummary";
import StepList from "@/components/StepList";
import TimerRing from "@/components/TimerRing";
import TimerControls from "@/components/TimerControls";
import BrewLogForm, { type BrewLogInput } from "@/components/BrewLogForm";
import BrewResult from "@/components/BrewResult";
import DialInPanel from "@/components/DialInPanel";
import CoffeeDetails from "@/components/CoffeeDetails";
import { useStopwatch } from "@/hooks/use-stopwatch";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { formatRange, formatTime, logsFor, resolveBrew, suggestNext } from "@/lib/brew";
import { cue, unlockAudio } from "@/lib/sound";
import { newId, useBrewLogs, useGear } from "@/lib/storage";
import type { Coffee, PourOverRecipe } from "@/lib/types";

interface PourOverTimerProps {
  recipe: PourOverRecipe;
  coffee: Coffee | null;
  onBack: () => void;
}

type Phase = "brewing" | "logging" | "done";

export default function PourOverTimer({ recipe, coffee, onBack }: PourOverTimerProps) {
  const { logs, addLog, deleteLog } = useBrewLogs();
  const [multiplier, setMultiplier] = useState(1);
  const { gear } = useGear();
  const brew = useMemo(() => resolveBrew(recipe, coffee, logs, gear, multiplier), [recipe, coffee, logs, gear, multiplier]);
  const { running, elapsedMs, start, pause, reset } = useStopwatch(200);
  const [phase, setPhase] = useState<Phase>("brewing");
  const [finalTime, setFinalTime] = useState(0);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  useWakeLock(running);

  const { steps } = brew;
  const starts = useMemo(() => steps.reduce<number[]>((acc, s, i) => [...acc, i === 0 ? 0 : acc[i - 1] + steps[i - 1].duration], []), [steps]);
  const planned = starts[starts.length - 1] + steps[steps.length - 1].duration;

  const elapsed = phase === "brewing" ? elapsedMs / 1000 : finalTime;
  const started = elapsedMs > 0;
  const stepIndex = Math.max(0, starts.findLastIndex((s) => elapsed >= s));
  const step = steps[stepIndex];
  const stepEnd = starts[stepIndex] + step.duration;
  const isLast = stepIndex === steps.length - 1;
  const scaleTarget = steps.slice(0, stepIndex + 1).reduce((t, s) => t + s.water, 0);
  const next = steps[stepIndex + 1];
  const nextTarget = scaleTarget + (next?.water ?? 0);
  // Each step is a pour (its first `pour` seconds) and then a wait.
  const pourEnd = starts[stepIndex] + (step.pour ?? 0);
  const pouring = step.water > 0 && elapsed < pourEnd;
  const waitAfterPour = step.water > 0 && !pouring;

  // Sound and vibration when a pour starts and when it's time to stop pouring,
  // and once when the planned schedule ends.
  const segment = stepIndex * 2 + (pouring ? 0 : 1);
  const lastCued = useRef(0);
  const endCued = useRef(false);
  useEffect(() => {
    if (!running) return;
    if (segment !== lastCued.current) {
      lastCued.current = segment;
      cue(pouring ? "pour" : "rest");
    }
    if (!endCued.current && elapsed >= planned) {
      endCued.current = true;
      cue("done");
    }
  }, [running, segment, pouring, elapsed, planned]);

  const handleStart = () => {
    unlockAudio();
    start();
  };

  const handleDone = () => {
    const ms = pause();
    setFinalTime(Math.round(ms / 1000));
    setPhase("logging");
  };

  const handleReset = () => {
    reset();
    lastCued.current = steps[0].water > 0 ? 0 : 1;
    endCued.current = false;
    setPhase("brewing");
    setSuggestion(null);
  };

  const saveLog = (entry: BrewLogInput) => {
    addLog({ id: newId("log"), date: new Date().toISOString(), coffeeId: coffee?.id ?? null, recipeId: recipe.id, kind: "pourover", grinderId: gear.grinder.id, ...entry });
    setFinalTime(entry.time);
    setSuggestion(suggestNext(brew, entry.time, entry.taste, entry.grind));
    setPhase("done");
  };

  const overtime = isLast && elapsed > stepEnd;
  const ringProgress =
    phase !== "brewing"
      ? 1
      : pouring
        ? (elapsed - starts[stepIndex]) / (step.pour || 1)
        : waitAfterPour
          ? (elapsed - pourEnd) / Math.max(1, stepEnd - pourEnd)
          : step.duration ? (elapsed - starts[stepIndex]) / step.duration : 0;
  const nextLabel = next ? (next.water > 0 ? `pour to ${nextTarget}g` : next.instruction.toLowerCase()) : null;
  const inWindow = elapsed >= brew.target.min && elapsed <= brew.target.max;

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-2 h-14 flex items-center gap-1 max-w-2xl">
          <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to recipes" data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold leading-tight truncate" data-testid="text-recipe-title">{recipe.name}</h1>
            <p className="text-xs text-muted-foreground truncate">{coffee ? `${coffee.name} · ${coffee.roaster}` : recipe.author}</p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-4 max-w-2xl space-y-4">
        <BrewSummary brew={brew} multiplier={multiplier} onMultiplierChange={setMultiplier} disabled={started} />

        {phase === "brewing" ? (
          <>
            <Card className={`p-4 flex items-start gap-3 ${pouring && started ? "border-primary bg-primary/5" : ""}`} data-testid="call-to-action">
              <div className={`rounded-full p-2 shrink-0 ${pouring ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                {pouring ? <Droplet className="h-5 w-5" /> : <Hourglass className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  Step {stepIndex + 1} of {steps.length} · {pouring ? "Pour" : "Wait"}
                </p>
                {pouring ? (
                  <>
                    <p className="font-semibold leading-snug" data-testid="text-current-step">{step.instruction}</p>
                    <p className="text-sm text-muted-foreground">
                      {step.pour === step.duration
                        ? `Pour steadily so the scale reads ${scaleTarget}g at ${formatTime(pourEnd)}`
                        : `Reach ${scaleTarget}g by ${formatTime(pourEnd)}, then stop and wait`}
                    </p>
                  </>
                ) : waitAfterPour ? (
                  <>
                    <p className="font-semibold leading-snug" data-testid="text-current-step">
                      Stop at {scaleTarget}g{step.after ? "" : " and wait"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {step.after ?? (nextLabel ? `Next: ${nextLabel} at ${formatTime(stepEnd)}` : "Let it draw down")}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold leading-snug" data-testid="text-current-step">{step.instruction}</p>
                    <p className="text-sm text-muted-foreground">{step.technique}</p>
                  </>
                )}
              </div>
            </Card>

            <TimerRing progress={overtime ? 1 : ringProgress} tone={overtime ? (inWindow ? "good" : "warn") : pouring || !started ? "default" : "wait"}>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Elapsed</span>
              <span className="font-mono text-6xl font-bold tabular-nums leading-none my-1" data-testid="text-elapsed">
                {formatTime(elapsed)}
              </span>
              <span className="text-sm text-muted-foreground">
                {!started
                  ? "Ready"
                  : overtime
                    ? inWindow ? "In the window. Tap Done" : `Target ${formatRange(brew.target)}`
                    : pouring
                      ? `Pour: ${Math.ceil(pourEnd - elapsed)}s left`
                      : `Wait: ${formatTime(stepEnd - elapsed)}`}
              </span>
            </TimerRing>

            {next && (
              <p className="text-center text-sm text-muted-foreground" data-testid="text-next-step">
                Next at {formatTime(starts[stepIndex + 1])}: {nextLabel}
              </p>
            )}
            {!next && started && (
              <p className="text-center text-sm text-muted-foreground">
                Tap Done when the bed is dry. Target {formatRange(brew.target)}.
              </p>
            )}
          </>
        ) : (
          <BrewResult brew={brew} time={finalTime} suggestion={suggestion} />
        )}

        {phase === "logging" && (
          <BrewLogForm brew={brew} time={finalTime} onSave={saveLog} onSkip={() => setPhase("done")} />
        )}

        <Tabs defaultValue="steps" className="w-full">
          <TabsList className={`grid w-full h-11 ${coffee ? "grid-cols-3" : "grid-cols-2"}`}>
            <TabsTrigger value="steps" className="h-9">Steps</TabsTrigger>
            <TabsTrigger value="dial" className="h-9">Dial-in</TabsTrigger>
            {coffee && <TabsTrigger value="coffee" className="h-9">Coffee</TabsTrigger>}
          </TabsList>
          <TabsContent value="steps" className="mt-4">
            <StepList steps={steps} starts={starts} currentIndex={stepIndex} started={started} />
          </TabsContent>
          <TabsContent value="dial" className="mt-4">
            <DialInPanel brew={brew} logs={logsFor(logs, coffee?.id ?? null, "pourover")} onDeleteLog={deleteLog} />
          </TabsContent>
          {coffee && (
            <TabsContent value="coffee" className="mt-4">
              <CoffeeDetails coffee={coffee} defaultOpen />
            </TabsContent>
          )}
        </Tabs>
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-t">
        <div className="container mx-auto max-w-2xl">
          <TimerControls
            running={running}
            started={started}
            finished={phase !== "brewing"}
            doneLabel="Done"
            onStart={handleStart}
            onPause={pause}
            onDone={handleDone}
            onReset={handleReset}
          />
        </div>
      </div>
    </div>
  );
}
