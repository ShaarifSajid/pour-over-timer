import { Button } from "@/components/ui/button";
import { Check, Pause, Play, RotateCcw } from "lucide-react";

interface TimerControlsProps {
  running: boolean;
  started: boolean;
  finished: boolean;
  /** Espresso shots can't be paused, only stopped. */
  canPause?: boolean;
  doneLabel: string;
  onStart: () => void;
  onPause: () => void;
  onDone: () => void;
  onReset: () => void;
}

export default function TimerControls({
  running, started, finished, canPause = true, doneLabel, onStart, onPause, onDone, onReset,
}: TimerControlsProps) {
  if (finished) {
    return (
      <Button size="lg" className="w-full h-14 text-lg font-semibold" onClick={onReset} data-testid="button-brew-again">
        <RotateCcw className="w-5 h-5 mr-2" />
        Brew again
      </Button>
    );
  }

  return (
    <div className="flex gap-2 w-full" data-testid="timer-controls">
      {!running ? (
        <Button size="lg" className="flex-1 min-w-0 h-14 px-3 text-lg font-semibold" onClick={onStart} data-testid="button-start">
          <Play className="w-5 h-5 mr-2" />
          {started ? "Resume" : "Start"}
        </Button>
      ) : canPause ? (
        <Button size="lg" variant="secondary" className="flex-1 min-w-0 h-14 px-3 text-lg font-semibold" onClick={onPause} data-testid="button-pause">
          <Pause className="w-5 h-5 mr-2" />
          Pause
        </Button>
      ) : null}

      {started && (
        <Button
          size="lg"
          variant={running && !canPause ? "default" : "outline"}
          className="flex-1 min-w-0 h-14 px-3 text-lg font-semibold"
          onClick={onDone}
          data-testid="button-done"
        >
          <Check className="w-5 h-5 mr-2" />
          {doneLabel}
        </Button>
      )}

      <Button size="lg" variant="outline" onClick={onReset} className="h-14 w-14 p-0 shrink-0" aria-label="Reset" data-testid="button-reset">
        <RotateCcw className="w-5 h-5" />
      </Button>
    </div>
  );
}
