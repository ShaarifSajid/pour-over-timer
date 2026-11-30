import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChevronDown, Pencil, Trash2 } from "lucide-react";
import type { BrewKind, Coffee } from "@/lib/types";

interface CoffeeDetailsProps {
  coffee: Coffee;
  onEdit?: () => void;
  onDelete?: () => void;
  /** Start expanded (used inside the timer). */
  defaultOpen?: boolean;
}

const kindLabel: Record<BrewKind, string> = { pourover: "Pour over", espresso: "Espresso" };

export default function CoffeeDetails({ coffee, onEdit, onDelete, defaultOpen = false }: CoffeeDetailsProps) {
  const [open, setOpen] = useState(defaultOpen);
  const facts = [
    ["Origin", coffee.origin],
    ["Producer", coffee.producer],
    ["Variety", coffee.variety],
    ["Process", coffee.process],
    ["Roast", coffee.roast],
  ].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <Card className="p-4 space-y-3" data-testid={`coffee-details-${coffee.id}`}>
      <div>
        <h3 className="font-semibold leading-tight">{coffee.name}</h3>
        <p className="text-sm text-muted-foreground">
          {[coffee.roaster, coffee.origin, coffee.process].filter(Boolean).join(" · ")}
        </p>
      </div>

      {coffee.tastingNotes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {coffee.tastingNotes.map((n) => (
            <Badge key={n} variant="secondary">{n}</Badge>
          ))}
        </div>
      )}

      {open && (
        <div className="space-y-3 text-sm">
          {facts.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              {facts.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}

          <div>
            <p className="font-medium mb-1">Starting dial-in</p>
            <ul className="space-y-0.5 text-muted-foreground">
              {(["pourover", "espresso"] as BrewKind[]).map((kind) => {
                const d = coffee.dialIn[kind];
                return (
                  <li key={kind}>
                    {kindLabel[kind]}:{" "}
                    {d ? `${d.grind} ${d.unit} on ${d.grinder}${d.temp ? `, ${d.temp}°C` : ""}` : "not set yet"}
                  </li>
                );
              })}
            </ul>
          </div>

          {coffee.notes.length > 0 && (
            <div>
              <p className="font-medium mb-1">Notes</p>
              <ul className="list-disc pl-5 space-y-0.5 text-muted-foreground">
                {coffee.notes.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          )}

          {(onEdit || onDelete) && (
            <div className="flex gap-2">
              {onEdit && (
                <Button variant="outline" className="h-11" onClick={onEdit}>
                  <Pencil className="w-4 h-4 mr-2" /> Edit
                </Button>
              )}
              {onDelete && (
                <Button variant="outline" className="h-11" onClick={onDelete}>
                  <Trash2 className="w-4 h-4 mr-2" /> Delete
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      <Button variant="ghost" className="h-11 w-full -mb-1" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? "Hide details" : "Details and notes"}
        <ChevronDown className={`w-4 h-4 ml-1 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>
    </Card>
  );
}
