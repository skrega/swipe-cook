"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { estimateNutrition } from "@/lib/dishBuilder";
import { getIngredient } from "@/lib/ingredients";
import type { DishCandidate } from "@/lib/types";

type DishCardProps = {
  candidate: DishCandidate;
  onOpen: (candidate: DishCandidate) => void;
};

export function DishCard({ candidate, onOpen }: DishCardProps) {
  const nutrition = estimateNutrition(candidate.ingredients, 2);
  const mains = candidate.ingredients
    .map((id) => getIngredient(id))
    .filter(Boolean)
    .slice(0, 6);

  const composition = [
    candidate.roles.main.length
      ? `основа: ${candidate.roles.main.map((id) => getIngredient(id)?.name).filter(Boolean).join(", ")}`
      : null,
    candidate.roles.garnish.length
      ? `гарнир: ${candidate.roles.garnish.map((id) => getIngredient(id)?.name).filter(Boolean).join(", ")}`
      : null,
    candidate.roles.vegetables.length
      ? `овощи: ${candidate.roles.vegetables.map((id) => getIngredient(id)?.name).filter(Boolean).join(", ")}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full"
    >
      <Card className="overflow-hidden border-0 bg-panel shadow-lg backdrop-blur">
        <CardHeader className="space-y-2 bg-hero-card pb-4 text-hero-foreground">
          <CardTitle className="font-display text-xl leading-tight">
            {candidate.title}
          </CardTitle>
          <p className="text-sm text-hero-foreground/80">
            {candidate.description}
          </p>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="flex flex-wrap gap-2">
            {mains.map((ing) => (
              <span
                key={ing!.id}
                className="rounded-full bg-chip px-2.5 py-1 text-xs text-muted-foreground"
              >
                {ing!.emoji} {ing!.name}
              </span>
            ))}
          </div>

          {composition && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {composition}
            </p>
          )}

          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-full bg-foreground/8 px-2.5 py-1">
              ⏱ ~
              {candidate.method === "bake"
                ? 45
                : candidate.method === "stew"
                  ? 40
                  : 25}{" "}
              мин
            </span>
            <span className="rounded-full bg-foreground/8 px-2.5 py-1">
              🔥 ~{nutrition.kcalPerPortion} ккал
            </span>
            <span className="rounded-full bg-foreground/8 px-2.5 py-1">
              Б {nutrition.proteinPerPortion} · Ж {nutrition.fatPerPortion} · У{" "}
              {nutrition.carbsPerPortion}
            </span>
          </div>

          <Button
            type="button"
            className="w-full"
            onClick={() => onOpen(candidate)}
          >
            Посмотреть рецепт
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}
