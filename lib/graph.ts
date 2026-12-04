import graphData from "@/data/graph.json";
import type { BuildPhase, Graph, GraphNode, NodeType } from "./types";

export const graph = graphData as Graph;

export function getNode(id: string): GraphNode | undefined {
  return graph.nodes[id];
}

export function getStartNodes(): GraphNode[] {
  return graph.start
    .map((id) => graph.nodes[id])
    .filter((n): n is GraphNode => Boolean(n));
}

/** Возвращает доступные следующие узлы; опционально фильтрует по типу. */
export function getAvailable(
  nodeId: string | null,
  type?: NodeType
): GraphNode[] {
  if (!nodeId) {
    const starts = getStartNodes();
    return type ? starts.filter((n) => n.type === type) : starts;
  }

  const node = getNode(nodeId);
  if (!node) return [];

  const next = node.next
    .map((id) => graph.nodes[id])
    .filter((n): n is GraphNode => Boolean(n));

  return type ? next.filter((n) => n.type === type) : next;
}

export function nodeToChainStep(node: GraphNode) {
  return {
    id: node.id,
    type: node.type,
    label: node.label,
    emoji: node.emoji,
    recipeHint: node.recipeHint,
    kcal: node.kcal,
  };
}

/**
 * Следующая фаза после выбора узла.
 * Перед топпингами (специями) всегда идёт выбор гарнира/овощей.
 */
export function inferNextPhase(node: GraphNode): BuildPhase {
  const next = getAvailable(node.id);
  if (next.length === 0) return "side";
  const types = new Set(next.map((n) => n.type));
  if (types.has("method")) return "method";
  if (types.has("tool")) return "tool";
  if (types.has("topping")) return "side";
  return "side";
}
