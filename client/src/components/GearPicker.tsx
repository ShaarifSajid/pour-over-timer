import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { grinders, machines, type Gear, type GearIds } from "@/lib/equipment";

interface GearPickerProps {
  gear: Gear;
  onChange: (change: Partial<GearIds>) => void;
}

function Option({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-sm whitespace-nowrap transition-colors ${
        active ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted"
      }`}
    >
      {children}
    </button>
  );
}

export default function GearPicker({ gear, onChange }: GearPickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Card className="p-4 space-y-3" data-testid="gear-picker">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Your gear</p>
          <p className="text-sm font-medium leading-snug" data-testid="text-gear">
            {gear.grinder.name}
            <br />
            {gear.machine.name}
          </p>
        </div>
        <Button variant="ghost" className="h-11 shrink-0" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "Done" : "Change"}
          <ChevronDown className={`w-4 h-4 ml-1 transition-transform ${open ? "rotate-180" : ""}`} />
        </Button>
      </div>

      {open && (
        <div className="space-y-3 pt-3 border-t">
          <div className="space-y-2">
            <p className="text-sm font-medium" id="gear-grinder">Grinder</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="gear-grinder">
              {grinders.map((g) => (
                <Option key={g.id} active={gear.grinder.id === g.id} onClick={() => onChange({ grinderId: g.id })}>
                  {g.name}
                </Option>
              ))}
            </div>
            {!gear.grinder.settings && (
              <p className="text-xs text-muted-foreground">
                No preset settings for this grinder. Log your brews and the app will remember what works.
              </p>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium" id="gear-machine">Espresso machine</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="gear-machine">
              {machines.map((m) => (
                <Option key={m.id} active={gear.machine.id === m.id} onClick={() => onChange({ machineId: m.id })}>
                  {m.name}
                </Option>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
