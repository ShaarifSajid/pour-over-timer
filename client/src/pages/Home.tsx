import { useMemo, useState } from "react";
import { Coffee as CoffeeIcon } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import RecipeCard from "@/components/RecipeCard";
import CoffeePicker from "@/components/CoffeePicker";
import CoffeeDetails from "@/components/CoffeeDetails";
import CoffeeForm from "@/components/CoffeeForm";
import GearPicker from "@/components/GearPicker";
import { recipes } from "@/lib/recipes";
import { resolveBrew } from "@/lib/brew";
import type { BrewKind, Coffee } from "@/lib/types";
import { useBrewLogs, useGear } from "@/lib/storage";

interface HomeProps {
  coffees: Coffee[];
  coffeeId: string | null;
  kind: BrewKind;
  onSelectCoffee: (id: string | null) => void;
  onSelectKind: (kind: BrewKind) => void;
  onSaveCoffee: (coffee: Coffee) => void;
  onDeleteCoffee: (id: string) => void;
  onBrew: (recipeId: string) => void;
}

const kinds: { value: BrewKind; label: string }[] = [
  { value: "pourover", label: "Pour over" },
  { value: "espresso", label: "Espresso" },
];

export default function Home({
  coffees, coffeeId, kind, onSelectCoffee, onSelectKind, onSaveCoffee, onDeleteCoffee, onBrew,
}: HomeProps) {
  const { logs } = useBrewLogs();
  const { gear, setGear } = useGear();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Coffee | undefined>();

  const coffee = coffees.find((c) => c.id === coffeeId) ?? null;

  const { forCoffee, general } = useMemo(() => {
    const ofKind = recipes.filter((r) => r.kind === kind);
    return {
      forCoffee: coffee ? ofKind.filter((r) => r.coffeeId === coffee.id) : [],
      general: ofKind.filter((r) => !r.coffeeId),
    };
  }, [kind, coffee]);

  const openAdd = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const deleteCoffee = (c: Coffee) => {
    if (window.confirm(`Delete ${c.name}? Its brew log stays on this phone.`)) {
      onDeleteCoffee(c.id);
      onSelectCoffee(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
              <CoffeeIcon className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold leading-tight" data-testid="text-app-title">Pour Over Timer</h1>
              <p className="text-xs text-muted-foreground">V60 and espresso</p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-5 max-w-2xl space-y-6">
        <GearPicker gear={gear} onChange={setGear} />

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">Coffee</h2>
          <CoffeePicker coffees={coffees} selectedId={coffeeId} onSelect={onSelectCoffee} onAdd={openAdd} />
          {coffee && (
            <CoffeeDetails
              key={coffee.id}
              coffee={coffee}
              onEdit={coffee.builtIn ? undefined : () => { setEditing(coffee); setFormOpen(true); }}
              onDelete={coffee.builtIn ? undefined : () => deleteCoffee(coffee)}
            />
          )}
        </section>

        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Brew type">
            {kinds.map((k) => (
              <button
                key={k.value}
                role="tab"
                aria-selected={kind === k.value}
                onClick={() => onSelectKind(k.value)}
                className={`min-h-11 rounded-md text-sm font-medium transition-colors ${
                  kind === k.value ? "bg-background shadow-sm" : "text-muted-foreground"
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          {coffee && !coffee.dialIn[kind] && forCoffee.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No {kind === "espresso" ? "espresso" : "pour over"} dial-in for {coffee.name} yet. Pick a recipe
              below and log how it goes; the app remembers the grind that works.
            </p>
          )}

          {forCoffee.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">Dialed for {coffee?.name}</h2>
              {forCoffee.map((r) => (
                <RecipeCard key={r.id} brew={resolveBrew(r, coffee, logs, gear)} onClick={() => onBrew(r.id)} />
              ))}
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground">
              {forCoffee.length > 0 ? "Other recipes" : "Recipes"}
            </h2>
            {general.map((r) => (
              <RecipeCard key={r.id} brew={resolveBrew(r, coffee, logs, gear)} onClick={() => onBrew(r.id)} />
            ))}
          </div>
        </section>
      </main>

      <CoffeeForm
        open={formOpen}
        onOpenChange={setFormOpen}
        coffee={editing}
        defaultGrinderId={gear.grinder.id}
        onSave={(c) => {
          onSaveCoffee(c);
          onSelectCoffee(c.id);
        }}
      />
    </div>
  );
}
