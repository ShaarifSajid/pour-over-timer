import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Coffee, Thermometer } from "lucide-react";
import { type Brew, formatRange } from "@/lib/brew";

interface RecipeCardProps {
  brew: Brew;
  onClick: () => void;
}

const sourceLabel: Record<Brew["grindSource"], string> = {
  logged: "your dialed-in grind",
  coffee: "this coffee's starting grind",
  grinder: "starting range for your grinder",
  recipe: "recipe guidance",
};

export default function RecipeCard({ brew, onClick }: RecipeCardProps) {
  const { recipe } = brew;
  const espresso = recipe.kind === "espresso";

  return (
    <Card
      role="button"
      tabIndex={0}
      className="p-5 hover-elevate active-elevate-2 cursor-pointer transition-all"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      data-testid={`card-recipe-${recipe.id}`}
    >
      <div className="space-y-3">
        <div>
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="text-lg font-semibold leading-tight">{recipe.name}</h3>
            <Badge variant="secondary" className="shrink-0 text-xs">{recipe.method}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{recipe.author}</p>
        </div>

        <p className="text-sm text-foreground/80 line-clamp-2">{recipe.description}</p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Coffee className="w-4 h-4" />
            <span className="font-mono">
              {espresso ? `${brew.dose}g → ${brew.yield}g` : `${brew.dose}g / ${brew.water}g`}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span className="font-mono">{formatRange(brew.target, espresso)}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Thermometer className="w-4 h-4" />
            <span className="font-mono">{brew.tempLabel === "Fixed" ? "Machine temp" : `${brew.temp}°C`}</span>
          </span>
        </div>

        <div className="pt-2 border-t text-xs flex items-start justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Grind</span>
          <span className="text-right">
            <span className="font-medium text-foreground/90">{brew.grindLabel}</span>
            {brew.grindSource !== "recipe" && (
              <span className="block text-muted-foreground">{sourceLabel[brew.grindSource]}</span>
            )}
          </span>
        </div>
      </div>
    </Card>
  );
}
