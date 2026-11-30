import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Coffee, DialIn } from "@/lib/types";
import { newId } from "@/lib/storage";

interface CoffeeFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this coffee; omit to add a new one. */
  coffee?: Coffee;
  onSave: (coffee: Coffee) => void;
}

const empty = {
  name: "", roaster: "", origin: "", producer: "", variety: "", process: "", roast: "",
  tastingNotes: "", notes: "", pourAdjustments: "", espressoAdjustments: "",
  grinder: "Kingrinder K6", pourGrind: "", pourTemp: "", espressoGrind: "",
};

type Fields = typeof empty;

function toFields(c?: Coffee): Fields {
  if (!c) return empty;
  return {
    name: c.name, roaster: c.roaster, origin: c.origin ?? "", producer: c.producer ?? "",
    variety: c.variety ?? "", process: c.process ?? "", roast: c.roast ?? "",
    tastingNotes: c.tastingNotes.join(", "), notes: c.notes.join("\n"),
    pourAdjustments: (c.adjustments.pourover ?? []).join("\n"),
    espressoAdjustments: (c.adjustments.espresso ?? []).join("\n"),
    grinder: c.dialIn.pourover?.grinder ?? c.dialIn.espresso?.grinder ?? "Kingrinder K6",
    pourGrind: c.dialIn.pourover ? String(c.dialIn.pourover.grind) : "",
    pourTemp: c.dialIn.pourover?.temp ? String(c.dialIn.pourover.temp) : "",
    espressoGrind: c.dialIn.espresso ? String(c.dialIn.espresso.grind) : "",
  };
}

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const num = (s: string) => (s.trim() === "" || !Number.isFinite(Number(s)) ? undefined : Number(s));

export default function CoffeeForm({ open, onOpenChange, coffee, onSave }: CoffeeFormProps) {
  const [f, setF] = useState<Fields>(toFields(coffee));
  useEffect(() => {
    if (open) setF(toFields(coffee));
  }, [open, coffee]);

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((prev) => ({ ...prev, [key]: e.target.value }));

  const canSave = f.name.trim() !== "" && f.roaster.trim() !== "";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    const grinder = f.grinder.trim() || "Grinder";
    const pourGrind = num(f.pourGrind);
    const espressoGrind = num(f.espressoGrind);
    const dialIn: Coffee["dialIn"] = {};
    if (pourGrind != null) {
      dialIn.pourover = { grinder, grind: pourGrind, unit: "clicks", step: { min: 3, max: 4 }, temp: num(f.pourTemp) } satisfies DialIn;
    }
    if (espressoGrind != null) {
      dialIn.espresso = { grinder, grind: espressoGrind, unit: "clicks", step: { min: 1, max: 2 } } satisfies DialIn;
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
            {field("grinder", "Grinder")}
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
