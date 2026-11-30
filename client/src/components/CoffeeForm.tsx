import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Coffee, DialIn } from "@/lib/types";
import { newId } from "@/lib/storage";
import { grinderIdFor, grinders } from "@/lib/equipment";

interface CoffeeFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this coffee; omit to add a new one. */
  coffee?: Coffee;
  /** Grinder preselected for a new coffee. */
  defaultGrinderId: string;
  onSave: (coffee: Coffee) => void;
}

const empty = {
  name: "", roaster: "", origin: "", producer: "", variety: "", process: "", roast: "",
  tastingNotes: "", notes: "", pourAdjustments: "", espressoAdjustments: "",
  grinderId: "k6", grinder: "", pourGrind: "", pourTemp: "", espressoGrind: "",
};

type Fields = typeof empty;

function toFields(c: Coffee | undefined, defaultGrinderId: string): Fields {
  if (!c) return { ...empty, grinderId: defaultGrinderId };
  const d = c.dialIn.pourover ?? c.dialIn.espresso;
  const grinderId = d ? d.grinderId ?? grinderIdFor(d.grinder) ?? defaultGrinderId : defaultGrinderId;
  return {
    name: c.name, roaster: c.roaster, origin: c.origin ?? "", producer: c.producer ?? "",
    variety: c.variety ?? "", process: c.process ?? "", roast: c.roast ?? "",
    tastingNotes: c.tastingNotes.join(", "), notes: c.notes.join("\n"),
    pourAdjustments: (c.adjustments.pourover ?? []).join("\n"),
    espressoAdjustments: (c.adjustments.espresso ?? []).join("\n"),
    grinderId,
    grinder: grinderId === "other" ? d?.grinder ?? "" : "",
    pourGrind: c.dialIn.pourover ? String(c.dialIn.pourover.grind) : "",
    pourTemp: c.dialIn.pourover?.temp ? String(c.dialIn.pourover.temp) : "",
    espressoGrind: c.dialIn.espresso ? String(c.dialIn.espresso.grind) : "",
  };
}

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const num = (s: string) => (s.trim() === "" || !Number.isFinite(Number(s)) ? undefined : Number(s));

export default function CoffeeForm({ open, onOpenChange, coffee, defaultGrinderId, onSave }: CoffeeFormProps) {
  const [f, setF] = useState<Fields>(toFields(coffee, defaultGrinderId));
  useEffect(() => {
    if (open) setF(toFields(coffee, defaultGrinderId));
  }, [open, coffee, defaultGrinderId]);

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [key]: e.target.value }));

  const canSave = f.name.trim() !== "" && f.roaster.trim() !== "";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    const known = grinders.find((g) => g.id === f.grinderId) ?? grinders[grinders.length - 1];
    const grinderId = known.id;
    const grinder = grinderId === "other" ? f.grinder.trim() || known.name : known.name;
    const pourGrind = num(f.pourGrind);
    const espressoGrind = num(f.espressoGrind);
    const dialIn: Coffee["dialIn"] = {};
    if (pourGrind != null) {
      dialIn.pourover = { grinder, grinderId, grind: pourGrind, unit: known.unit, step: known.step.pourover, temp: num(f.pourTemp) } satisfies DialIn;
    }
    if (espressoGrind != null) {
      dialIn.espresso = { grinder, grinderId, grind: espressoGrind, unit: known.unit, step: known.step.espresso } satisfies DialIn;
    }
    onSave({
      id: coffee?.id ?? newId("coffee"),
      name: f.name.trim(),
      roaster: f.roaster.trim(),
      origin: f.origin.trim() || undefined,
      producer: f.producer.trim() || undefined,
      variety: f.variety.trim() || undefined,
      process: f.process.trim() || undefined,
      roast: f.roast.trim() || undefined,
      tastingNotes: f.tastingNotes.split(",").map((t) => t.trim()).filter(Boolean),
      notes: lines(f.notes),
      adjustments: { pourover: lines(f.pourAdjustments), espresso: lines(f.espressoAdjustments) },
      dialIn,
    });
    onOpenChange(false);
  };

  const field = (key: keyof Fields, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1">
      <Label htmlFor={`coffee-${key}`}>{label}</Label>
      <Input id={`coffee-${key}`} className="h-11" value={f[key]} onChange={set(key)} {...props} />
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{coffee ? "Edit coffee" : "Add a coffee"}</DialogTitle>
          <DialogDescription>Saved on this phone. Logging brews refines the grind automatically.</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {field("name", "Name *", { placeholder: "e.g. Golden Hour", required: true })}
            {field("roaster", "Roaster *", { placeholder: "e.g. Native", required: true })}
            {field("origin", "Origin")}
            {field("producer", "Producer")}
            {field("variety", "Variety")}
            {field("roast", "Roast", { placeholder: "e.g. Light" })}
          </div>
          {field("process", "Process")}
          {field("tastingNotes", "Tasting notes", { placeholder: "Comma separated" })}

          <fieldset className="space-y-3 rounded-lg border p-3">
            <legend className="px-1 text-sm font-medium">Starting dial-in</legend>
            <div className="space-y-1">
              <Label htmlFor="coffee-grinderId">Grinder</Label>
              <select
                id="coffee-grinderId"
                className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={f.grinderId}
                onChange={set("grinderId")}
              >
                {grinders.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            {f.grinderId === "other" && field("grinder", "Grinder name", { placeholder: "e.g. Comandante C40" })}
            <div className="grid grid-cols-3 gap-3">
              {field("pourGrind", "Pour over", { inputMode: "decimal", placeholder: "clicks" })}
              {field("pourTemp", "Temp °C", { inputMode: "decimal", placeholder: "93" })}
              {field("espressoGrind", "Espresso", { inputMode: "decimal", placeholder: "clicks" })}
            </div>
          </fieldset>

          <div className="space-y-1">
            <Label htmlFor="coffee-pourAdjustments">Pour over adjustments</Label>
            <Textarea id="coffee-pourAdjustments" value={f.pourAdjustments} onChange={set("pourAdjustments")} placeholder="One per line, e.g. Sour: grind finer (74-76 clicks)" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="coffee-espressoAdjustments">Espresso adjustments</Label>
            <Textarea id="coffee-espressoAdjustments" value={f.espressoAdjustments} onChange={set("espressoAdjustments")} placeholder="One per line" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="coffee-notes">Notes</Label>
            <Textarea id="coffee-notes" value={f.notes} onChange={set("notes")} placeholder="One per line" />
          </div>

          <DialogFooter>
            <Button type="submit" className="h-11" disabled={!canSave}>
              {coffee ? "Save changes" : "Add coffee"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
