import catalogData from "@/data/ingredients.json";
import type {
  Ingredient,
  IngredientCategory,
  IngredientRole,
  IngredientsCatalog,
  SwipeableItem,
} from "./types";

export const catalog = catalogData as IngredientsCatalog;

const byId = new Map<string, Ingredient>();
const aliasToId = new Map<string, string>();

for (const ing of catalog.ingredients) {
  byId.set(ing.id, ing);
  aliasToId.set(ing.id, ing.id);
  for (const alias of ing.aliases ?? []) {
    aliasToId.set(alias, ing.id);
  }
}

export const CATEGORY_ORDER: IngredientCategory[] = [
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
];

export const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  meat_poultry: "Мясо и птица",
  fish_seafood: "Рыба и морепродукты",
  eggs_plant_protein: "Яйца и растительные белки",
  grains_sides: "Крупы и гарниры",
  pasta: "Макаронные изделия",
  vegetables: "Овощи",
  mushrooms: "Грибы",
  dairy_cheese: "Молочные продукты и сыры",
  sauces_spices: "Соусы и специи",
  extras: "Дополнительные ингредиенты",
};

export const PANTRY_IDS = new Set(catalog.pantry);

export function getIngredient(id: string): Ingredient | undefined {
  const canonical = aliasToId.get(id) ?? id;
  return byId.get(canonical);
}

export function resolveIngredientId(id: string): string | null {
  return aliasToId.get(id) ?? (byId.has(id) ? id : null);
}

export function getAllIngredients(): Ingredient[] {
  return CATEGORY_ORDER.flatMap((cat) => getIngredientsByCategory(cat));
}

export function getIngredientsByCategory(
  category: IngredientCategory
): Ingredient[] {
  return catalog.ingredients.filter((i) => i.category === category);
}

export function hasRole(ing: Ingredient, role: IngredientRole): boolean {
  return ing.roles.includes(role);
}

export function toSwipeable(ing: Ingredient): SwipeableItem {
  return {
    id: ing.id,
    label: ing.name,
    emoji: ing.emoji,
    kcal: ing.kcalPer100g,
  };
}

export function getDeckItems(): SwipeableItem[] {
  return getAllIngredients().map(toSwipeable);
}

export function getIngredientsByIds(ids: string[]): Ingredient[] {
  const seen = new Set<string>();
  const out: Ingredient[] = [];
  for (const id of ids) {
    const canonical = resolveIngredientId(id);
    if (!canonical || seen.has(canonical)) continue;
    const ing = byId.get(canonical);
    if (!ing) continue;
    seen.add(canonical);
    out.push(ing);
  }
  return out;
}
