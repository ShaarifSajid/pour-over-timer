import { Plus } from "lucide-react";
import type { Coffee } from "@/lib/types";

interface CoffeePickerProps {
  coffees: Coffee[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onAdd: () => void;
}

function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 min-h-11 rounded-full border px-4 text-sm whitespace-nowrap transition-colors ${
        active ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted"
      }`}
    >
      {children}
    </button>
  );
}

export default function CoffeePicker({ coffees, selectedId, onSelect, onAdd }: CoffeePickerProps) {
  return (
    <div className="-mx-4 px-4 flex gap-2 overflow-x-auto pb-1" data-testid="coffee-picker">
      {coffees.map((c) => (
        <Chip key={c.id} active={selectedId === c.id} onClick={() => onSelect(c.id)}>
          <span className="font-medium">{c.name}</span>
          <span className={selectedId === c.id ? "opacity-80" : "text-muted-foreground"}> · {c.roaster}</span>
        </Chip>
      ))}
      <Chip active={selectedId === null} onClick={() => onSelect(null)}>
        No specific coffee
      </Chip>
      <Chip onClick={onAdd}>
        <span className="inline-flex items-center gap-1">
          <Plus className="w-4 h-4" /> Add coffee
        </span>
      </Chip>
    </div>
  );
}
