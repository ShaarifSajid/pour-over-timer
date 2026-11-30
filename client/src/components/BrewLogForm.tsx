import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Taste } from "@/lib/types";
import { type Brew, formatTime } from "@/lib/brew";

export interface BrewLogInput {
  grind?: number;
  time: number;
  yield?: number;
  taste: Taste;
  note?: string;
}

interface BrewLogFormProps {
  brew: Brew;
  /** Measured time in seconds. */
  time: number;
  onSave: (entry: BrewLogInput) => void;
  onSkip: () => void;
}

const tastes: { value: Taste; label: string }[] = [
  { value: "sour", label: "Sour / thin" },
  { value: "balanced", label: "Balanced" },
  { value: "bitter", label: "Bitter / dry" },
  { value: "harsh", label: "Harsh" },
];

/** Accepts "2:58", "178", or "27.5". */
function parseTime(value: string): number | null {
  const v = value.trim();
  const mmss = v.match(/^(\d+):(\d{1,2})$/);
  if (mmss) return Number(mmss[1]) * 60 + Number(mmss[2]);
  const n = Number(v);
  return v !== "" && Number.isFinite(n) ? n : null;
}

export default function BrewLogForm({ brew, time, onSave, onSkip }: BrewLogFormProps) {
  const espresso = brew.recipe.kind === "espresso";
  const [grind, setGrind] = useState(brew.grind != null ? String(brew.grind) : "");
  const [timeText, setTimeText] = useState(espresso ? time.toFixed(1) : formatTime(time));
  const [yieldText, setYieldText] = useState(brew.yield != null ? String(brew.yield) : "");
  const [taste, setTaste] = useState<Taste | null>(null);
  const [note, setNote] = useState("");

  const parsedTime = parseTime(timeText);
  const canSave = taste != null && parsedTime != null;

  const save = () => {
    if (!canSave) return;
    const g = grind.trim() === "" ? undefined : Number(grind);
    const y = yieldText.trim() === "" ? undefined : Number(yieldText);
    onSave({
      grind: Number.isFinite(g) ? g : undefined,
      time: parsedTime,
      yield: espresso && Number.isFinite(y) ? y : undefined,
      taste,
      note: note.trim() || undefined,
    });
  };

  return (
    <Card className="p-4 space-y-4" data-testid="brew-log-form">
      <div>
        <h3 className="font-semibold">How did it taste?</h3>
        <p className="text-xs text-muted-foreground">Saved on this phone, so the app can suggest your next grind.</p>
      </div>

      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Taste">
        {tastes.map((t) => (
          <Button
            key={t.value}
            type="button"
            variant={taste === t.value ? "default" : "outline"}
            className="h-11"
            role="radio"
            aria-checked={taste === t.value}
            onClick={() => setTaste(t.value)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      <div className={`grid gap-3 ${espresso ? "grid-cols-3" : "grid-cols-2"}`}>
        <div className="space-y-1">
          <Label htmlFor="log-grind">Grind{brew.dialIn ? ` (${brew.dialIn.unit})` : ""}</Label>
          <Input id="log-grind" inputMode="decimal" className="h-11" value={grind} onChange={(e) => setGrind(e.target.value)} placeholder={espresso ? "e.g. 30" : "e.g. 80"} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="log-time">{espresso ? "Time (s)" : "Time"}</Label>
          <Input id="log-time" inputMode="decimal" className="h-11 font-mono" value={timeText} onChange={(e) => setTimeText(e.target.value)} />
        </div>
        {espresso && (
          <div className="space-y-1">
            <Label htmlFor="log-yield">Out (g)</Label>
            <Input id="log-yield" inputMode="decimal" className="h-11 font-mono" value={yieldText} onChange={(e) => setYieldText(e.target.value)} />
          </div>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="log-note">Note (optional)</Label>
        <Input id="log-note" className="h-11" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. a bit muted, try after more rest" />
      </div>

      <div className="flex gap-2">
        <Button className="flex-1 h-11" onClick={save} disabled={!canSave} data-testid="button-save-log">
          Save brew
        </Button>
        <Button variant="ghost" className="h-11" onClick={onSkip}>
          Skip
        </Button>
      </div>
    </Card>
  );
}
