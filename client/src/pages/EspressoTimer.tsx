import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ThemeToggle from "@/components/ThemeToggle";
import BrewSummary from "@/components/BrewSummary";
import TimerRing from "@/components/TimerRing";
import TimerControls from "@/components/TimerControls";
import BrewLogForm, { type BrewLogInput } from "@/components/BrewLogForm";
import BrewResult from "@/components/BrewResult";
import DialInPanel from "@/components/DialInPanel";
import CoffeeDetails from "@/components/CoffeeDetails";
import { useStopwatch } from "@/hooks/use-stopwatch";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { formatRange, logsFor, resolveBrew, suggestNext } from "@/lib/brew";
import { cue, unlockAudio } from "@/lib/sound";
import { newId, useBrewLogs, useGear } from "@/lib/storage";
import type { Coffee, EspressoRecipe } from "@/lib/types";

interface EspressoTimerProps {
  recipe: EspressoRecipe;
  coffee: Coffee | null;
  onBack: () => void;
}

type Phase = "pulling" | "logging" | "done";

export default function EspressoTimer({ recipe, coffee, onBack }: EspressoTimerProps) {
  const { logs, addLog, deleteLog } = useBrewLogs();
  const { gear } = useGear();
  const brew = useMemo(() => resolveBrew(recipe, coffee, logs, gear), [recipe, coffee, logs, gear]);
  const { running, elapsedMs, start, pause, reset } = useStopwatch(100);
  const [phase, setPhase] = useState<Phase>("pulling");
  const [finalTime, setFinalTime] = useState(0);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  useWakeLock(true);

  const t = phase === "pulling" ? elapsedMs / 1000 : finalTime;
  const { min, max } = brew.target;
  const started = elapsedMs > 0;
  const tone = t > max ? "warn" : t >= min ? "good" : "default";

  // Beep entering the window and again at its end.
  const cued = useRef({ min: false, max: false });
  useEffect(() => {
    if (!running) return;
    if (!cued.current.min && t >= min) {
      cued.current.min = true;
      cue("pour");
    }
    if (!cued.current.max && t >= max) {
      cued.current.max = true;
      cue("done");
    }
  }, [running, t, min, max]);

  const handleStart = () => {
    unlockAudio();
    start();
  };

  const handleStop = () => {
    const ms = pause();
    setFinalTime(Math.round(ms / 100) / 10);
    setPhase("logging");
  };

  const handleReset = () => {
    reset();
    cued.current = { min: false, max: false };
    setPhase("pulling");
    setSuggestion(null);
  };

  const saveLog = (entry: BrewLogInput) => {
    addLog({ id: newId("log"), date: new Date().toISOString(), coffeeId: coffee?.id ?? null, recipeId: recipe.id, kind: "espresso", grinderId: gear.grinder.id, ...entry });
    setFinalTime(entry.time);
    setSuggestion(suggestNext(brew, entry.time, entry.taste, entry.grind));
    setPhase("done");
  };

  const status = !started
    ? "Start as you start the shot"
    : t < min
      ? `Window opens at ${min}s`
      : t <= max
        ? `Stop at ${brew.yield}g out`
        : "Past the target window";

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-2 h-14 flex items-center gap-1 max-w-2xl">
          <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to recipes" data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold leading-tight truncate">{recipe.name}</h1>
            <p className="text-xs text-muted-foreground truncate">{coffee ? `${coffee.name} · ${coffee.roaster}` : recipe.author}</p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-4 max-w-2xl space-y-4">
        <BrewSummary brew={brew} />

        {phase === "pulling" ? (
          <>
            <TimerRing progress={t / max} tone={tone}>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Shot time</span>
              <span className="font-mono text-6xl font-bold tabular-nums leading-none my-1" data-testid="text-shot-time">
                {t.toFixed(1)}
                <span className="text-3xl">s</span>
              </span>
              <span className="text-sm text-muted-foreground">{status}</span>
            </TimerRing>
            <p className="text-center text-sm text-muted-foreground">
              {brew.dose}g in, {brew.yield}g out in {formatRange(brew.target, true)}
            </p>
          </>
        ) : (
          <BrewResult brew={brew} time={finalTime} suggestion={suggestion} />
        )}

        {phase === "logging" && (
          <BrewLogForm brew={brew} time={finalTime} onSave={saveLog} onSkip={() => setPhase("done")} />
        )}

        <Tabs defaultValue="dial" className="w-full">
          <TabsList className={`grid w-full h-11 ${coffee ? "grid-cols-2" : "grid-cols-1"}`}>
            <TabsTrigger value="dial" className="h-9">Dial-in</TabsTrigger>
            {coffee && <TabsTrigger value="coffee" className="h-9">Coffee</TabsTrigger>}
          </TabsList>
          <TabsContent value="dial" className="mt-4">
            <DialInPanel brew={brew} logs={logsFor(logs, coffee?.id ?? null, "espresso")} onDeleteLog={deleteLog} />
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
            finished={phase !== "pulling"}
            canPause={false}
            doneLabel="Stop"
            onStart={handleStart}
            onPause={pause}
            onDone={handleStop}
            onReset={handleReset}
          />
        </div>
      </div>
    </div>
  );
}
