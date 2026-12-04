import { getAllIngredients, getIngredient } from "./ingredients";
import { graph } from "./graph";

/** kcal / 100 г — из каталога ингредиентов + legacy graph nodes */
export const KCAL_PER_100G: Record<string, number> = {
  ...Object.fromEntries(
    getAllIngredients().map((i) => [i.id, i.kcalPer100g])
  ),
  ...Object.fromEntries(
    Object.values(graph.nodes)
      .filter(
        (n) =>
          (n.type === "ingredient" || n.type === "topping") &&
          typeof n.kcal === "number"
      )
      .map((n) => [n.id, n.kcal as number])
  ),
};

export function getKcal(id: string, fallback = 100): number {
  const fromCatalog = getIngredient(id);
  if (fromCatalog) return fromCatalog.kcalPer100g;
  return KCAL_PER_100G[id] ?? fallback;
}
