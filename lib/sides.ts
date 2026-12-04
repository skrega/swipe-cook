import { graph, getNode } from "./graph";
import type { GraphNode } from "./types";

type SidesConfig = {
  garnishes: string[];
  vegetables: string[];
};

function getSidesConfig(): SidesConfig {
  const raw = (graph as { sides?: SidesConfig }).sides;
  return {
    garnishes: raw?.garnishes ?? [],
    vegetables: raw?.vegetables ?? [],
  };
}

export function getGarnishNodes(): GraphNode[] {
  return getSidesConfig()
    .garnishes.map((id) => getNode(id))
    .filter((n): n is GraphNode => Boolean(n));
}

export function getVegetableSideNodes(): GraphNode[] {
  return getSidesConfig()
    .vegetables.map((id) => getNode(id))
    .filter((n): n is GraphNode => Boolean(n));
}

/** Гарниры + овощи для фазы выбора */
export function getSideOptions(): GraphNode[] {
  const seen = new Set<string>();
  const out: GraphNode[] = [];
  for (const n of [...getGarnishNodes(), ...getVegetableSideNodes()]) {
    if (seen.has(n.id)) continue;
    seen.add(n.id);
    out.push(n);
  }
  return out;
}
