import { readFileSync } from "fs";
import { resolve } from "path";

type GraphNode = {
  id: string;
  type: string;
  next: string[];
  kcal?: number;
  recipeHint?: string;
  label?: string;
  emoji?: string;
};

type Graph = {
  start: string[];
  nodes: Record<string, GraphNode>;
  sides?: { garnishes?: string[]; vegetables?: string[] };
};

function loadGraph(): Graph {
  const path = resolve(process.cwd(), "data/graph.json");
  return JSON.parse(readFileSync(path, "utf-8")) as Graph;
}

function hasCycle(nodes: Record<string, GraphNode>): string | null {
  const visiting = new Set<string>();
  const visited = new Set<string>();

  function dfs(id: string): string | null {
    if (visiting.has(id)) return id;
    if (visited.has(id)) return null;
    visiting.add(id);
    const node = nodes[id];
    if (node) {
      for (const nextId of node.next) {
        const cycle = dfs(nextId);
        if (cycle) return cycle;
      }
    }
    visiting.delete(id);
    visited.add(id);
    return null;
  }

  for (const id of Object.keys(nodes)) {
    const cycle = dfs(id);
    if (cycle) return cycle;
  }
  return null;
}

function main() {
  const graph = loadGraph();
  const errors: string[] = [];

  for (const id of graph.start) {
    const node = graph.nodes[id];
    if (!node) {
      errors.push(`start id "${id}" missing in nodes`);
      continue;
    }
    if (!node.next || node.next.length === 0) {
      errors.push(`start node "${id}" has empty next`);
    }
  }

  for (const [id, node] of Object.entries(graph.nodes)) {
    if (node.id !== id) {
      errors.push(`node key "${id}" !== node.id "${node.id}"`);
    }
    for (const nextId of node.next ?? []) {
      if (!graph.nodes[nextId]) {
        errors.push(`broken link: "${id}" → "${nextId}"`);
      }
    }
    if (
      (node.type === "ingredient" ||
        node.type === "method" ||
        node.type === "tool") &&
      (!node.next || node.next.length === 0)
    ) {
      errors.push(`dead-end ${node.type} "${id}" has no next`);
    }
    if (node.type === "topping" && (node.next?.length ?? 0) > 0) {
      errors.push(`topping "${id}" must have next: []`);
    }
    if (
      (node.type === "ingredient" || node.type === "topping") &&
      typeof node.kcal !== "number"
    ) {
      errors.push(`missing kcal on ${node.type} "${id}"`);
    }
    if (
      (node.type === "method" || node.type === "tool") &&
      !node.recipeHint
    ) {
      errors.push(`missing recipeHint on ${node.type} "${id}"`);
    }
  }

  for (const id of [
    ...(graph.sides?.garnishes ?? []),
    ...(graph.sides?.vegetables ?? []),
  ]) {
    if (!graph.nodes[id]) {
      errors.push(`sides ref missing in nodes: "${id}"`);
    }
  }

  const cycleAt = hasCycle(graph.nodes);
  if (cycleAt) {
    errors.push(`cycle detected near "${cycleAt}"`);
  }

  if (errors.length > 0) {
    console.error("Graph validation failed:");
    for (const e of errors) console.error(" -", e);
    process.exit(1);
  }

  console.log(
    `Graph OK: ${Object.keys(graph.nodes).length} nodes, ${graph.start.length} starts`
  );
}

main();
