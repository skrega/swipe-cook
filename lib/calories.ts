import { graph } from "./graph";

/** kcal / 100 г — собирается из graph.json автоматически */
export const KCAL_PER_100G: Record<string, number> = Object.fromEntries(
  Object.values(graph.nodes)
    .filter(
      (n) =>
        (n.type === "ingredient" || n.type === "topping") &&
        typeof n.kcal === "number"
    )
    .map((n) => [n.id, n.kcal as number])
);

export function getKcal(id: string, fallback = 100): number {
  return KCAL_PER_100G[id] ?? fallback;
}
