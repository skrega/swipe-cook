"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Recipe } from "@/lib/types";

type RecipeViewProps = {
  recipe: Recipe;
};

export function RecipeView({ recipe }: RecipeViewProps) {
  const servings = recipe.servings || 2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-lg space-y-4"
    >
      {(recipe.fallback || recipe.kcalSource === "computed") && (
        <p className="rounded-xl border border-warn-border bg-warn px-4 py-2 text-sm text-warn-foreground">
          Рецепт собран локально (fallback). Проверьте GEMINI_API_KEY, если нужна
          генерация через модель.
        </p>
      )}

      <Card className="overflow-hidden border-0 bg-panel shadow-xl backdrop-blur">
        <CardHeader className="space-y-3 bg-hero-card text-hero-foreground">
          <CardTitle className="font-display text-3xl leading-tight">
            {recipe.title}
          </CardTitle>
          {recipe.description && (
            <p className="text-sm text-hero-foreground/85">
              {recipe.description}
            </p>
          )}
          <div className="flex flex-wrap gap-3 text-sm text-hero-foreground/85">
            <span className="rounded-full bg-white/15 px-3 py-1">
              ⏱ {recipe.timeMin} мин
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1">
              🔥 ~{recipe.kcalPerPortion} ккал / порция
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1">
              {servings} порции
            </span>
            {recipe.method && (
              <span className="rounded-full bg-white/15 px-3 py-1">
                {recipe.method}
              </span>
            )}
          </div>
          {(recipe.proteinPerPortion != null ||
            recipe.fatPerPortion != null ||
            recipe.carbsPerPortion != null) && (
            <p className="text-sm text-hero-foreground/80">
              Б {recipe.proteinPerPortion ?? "—"} г · Ж{" "}
              {recipe.fatPerPortion ?? "—"} г · У {recipe.carbsPerPortion ?? "—"}{" "}
              г на порцию
            </p>
          )}
        </CardHeader>

        <CardContent className="space-y-8 pt-6">
          <section>
            <h3 className="mb-3 font-display text-lg font-semibold text-foreground">
              Ингредиенты
            </h3>
            <ul className="space-y-2">
              {recipe.ingredients.map((ing) => (
                <li
                  key={`${ing.name}-${ing.grams}`}
                  className="flex items-center justify-between border-b border-border py-2 text-foreground"
                >
                  <span>{ing.name}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {ing.grams} г
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="mb-3 font-display text-lg font-semibold text-foreground">
              Шаги
            </h3>
            <ol className="space-y-3">
              {recipe.steps.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <p className="pt-0.5 leading-relaxed text-foreground">{step}</p>
                </li>
              ))}
            </ol>
          </section>
        </CardContent>
      </Card>
    </motion.div>
  );
}
