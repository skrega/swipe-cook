import { readFileSync } from "fs";
import { resolve } from "path";

type Ingredient = {
  id: string;
  name: string;
  emoji: string;
  category: string;
  roles: string[];
  kcalPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
  carbsPer100g: number;
  tags: string[];
  compatibleWith?: string[];
  aliases?: string[];
};

type Catalog = {
  pantry: string[];
  ingredients: Ingredient[];
};

const CATEGORIES = new Set([
  "meat_poultry",
  "fish_seafood",
  "eggs_plant_protein",
  "grains_sides",
  "pasta",
  "vegetables",
  "mushrooms",
  "dairy_cheese",
  "sauces_spices",
  "extras",
]);

const ROLES = new Set([
  "protein",
  "main",
  "vegetable",
  "starch",
  "grain",
  "dairy",
  "sauce",
  "seasoning",
  "aromatic",
  "seafood",
  "fat",
  "fruit",
]);

function main() {
  const path = resolve(process.cwd(), "data/ingredients.json");
  const catalog = JSON.parse(readFileSync(path, "utf-8")) as Catalog;
  const errors: string[] = [];
  const ids = new Set<string>();
  const aliases = new Set<string>();

  if (!Array.isArray(catalog.pantry) || catalog.pantry.length === 0) {
    errors.push("pantry must be a non-empty array");
  }

  if (!Array.isArray(catalog.ingredients) || catalog.ingredients.length === 0) {
    errors.push("ingredients must be a non-empty array");
  }

  for (const ing of catalog.ingredients ?? []) {
    if (!ing.id) errors.push("ingredient without id");
    if (ids.has(ing.id)) errors.push(`duplicate id "${ing.id}"`);
    ids.add(ing.id);

    if (!ing.name) errors.push(`"${ing.id}" missing name`);
    if (!ing.emoji) errors.push(`"${ing.id}" missing emoji`);
    if (!CATEGORIES.has(ing.category)) {
      errors.push(`"${ing.id}" invalid category "${ing.category}"`);
    }
    if (!Array.isArray(ing.roles) || ing.roles.length === 0) {
      errors.push(`"${ing.id}" must have roles`);
    } else {
      for (const role of ing.roles) {
        if (!ROLES.has(role)) errors.push(`"${ing.id}" invalid role "${role}"`);
      }
    }

    for (const key of [
      "kcalPer100g",
      "proteinPer100g",
      "fatPer100g",
      "carbsPer100g",
    ] as const) {
      if (typeof ing[key] !== "number" || Number.isNaN(ing[key])) {
        errors.push(`"${ing.id}" missing numeric ${key}`);
      }
    }

    for (const alias of ing.aliases ?? []) {
      if (aliases.has(alias) || ids.has(alias)) {
        errors.push(`alias collision "${alias}" on "${ing.id}"`);
      }
      aliases.add(alias);
    }
  }

  for (const ing of catalog.ingredients ?? []) {
    for (const ref of ing.compatibleWith ?? []) {
      if (!ids.has(ref) && !ref.endsWith("_hint")) {
        errors.push(`"${ing.id}" compatibleWith unknown "${ref}"`);
      }
    }
  }

  // graph coverage: все edible nodes должны мапиться
  const graphPath = resolve(process.cwd(), "data/graph.json");
  const graph = JSON.parse(readFileSync(graphPath, "utf-8")) as {
    nodes: Record<string, { type: string; id: string }>;
  };
  const aliasOrId = new Set(Array.from(ids).concat(Array.from(aliases)));
  for (const node of Object.values(graph.nodes)) {
    if (node.type !== "ingredient" && node.type !== "topping") continue;
    if (!aliasOrId.has(node.id)) {
      errors.push(`graph node "${node.id}" not covered by ingredients catalog`);
    }
  }

  if (errors.length > 0) {
    console.error("Ingredients validation failed:");
    for (const e of errors) console.error(" -", e);
    process.exit(1);
  }

  console.log(
    `Ingredients OK: ${catalog.ingredients.length} items, ${aliases.size} aliases, pantry=${catalog.pantry.length}`
  );
}

main();
