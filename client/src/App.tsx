import { useEffect, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/Home";
import PourOverTimer from "@/pages/PourOverTimer";
import EspressoTimer from "@/pages/EspressoTimer";
import { getRecipeById } from "@/lib/recipes";
import { loadSelection, saveSelection, useCoffees, type Selection } from "@/lib/storage";

function App() {
  const { coffees, saveCoffee, deleteCoffee } = useCoffees();
  const [selection, setSelection] = useState<Selection>(loadSelection);
  const [recipeId, setRecipeId] = useState<string | null>(null);

  useEffect(() => saveSelection(selection), [selection]);

  // Fall back to "no coffee" if the selected one was deleted.
  const coffee = coffees.find((c) => c.id === selection.coffeeId) ?? null;
  const recipe = recipeId ? getRecipeById(recipeId) : undefined;

  const back = () => {
    setRecipeId(null);
    window.scrollTo(0, 0);
  };
  const brew = (id: string) => {
    setRecipeId(id);
    window.scrollTo(0, 0);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {recipe?.kind === "pourover" ? (
          <PourOverTimer key={recipe.id} recipe={recipe} coffee={coffee} onBack={back} />
        ) : recipe?.kind === "espresso" ? (
          <EspressoTimer key={recipe.id} recipe={recipe} coffee={coffee} onBack={back} />
        ) : (
          <Home
            coffees={coffees}
            coffeeId={coffee?.id ?? null}
            kind={selection.kind}
            onSelectCoffee={(coffeeId) => setSelection((s) => ({ ...s, coffeeId }))}
            onSelectKind={(kind) => setSelection((s) => ({ ...s, kind }))}
            onSaveCoffee={saveCoffee}
            onDeleteCoffee={deleteCoffee}
            onBrew={brew}
          />
        )}
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
