export type NodeType = "ingredient" | "method" | "tool" | "topping";

export type GraphNode = {
  id: string;
  type: NodeType;
  label: string;
  emoji: string;
  next: string[];
  kcal?: number;
  recipeHint?: string;
};

export type Graph = {
  start: string[];
  nodes: Record<string, GraphNode>;
  sides?: {
    garnishes: string[];
    vegetables: string[];
  };
};

/** Карточка для свайп-колоды. */
export type SwipeableItem = {
  id: string;
  label: string;
  emoji: string;
  kcal?: number;
  recipeHint?: string;
  type?: string;
};

export type SelectionMode = "list" | "cards";

export type IngredientRole =
  | "protein"
  | "main"
  | "vegetable"
  | "starch"
  | "grain"
  | "dairy"
  | "sauce"
  | "seasoning"
  | "aromatic"
  | "seafood"
  | "fat"
  | "fruit";

export type IngredientCategory =
  | "meat_poultry"
  | "fish_seafood"
  | "eggs_plant_protein"
  | "grains_sides"
  | "pasta"
  | "vegetables"
  | "mushrooms"
  | "dairy_cheese"
  | "sauces_spices"
  | "extras";

export type Ingredient = {
  id: string;
  name: string;
  emoji: string;
  category: IngredientCategory;
  roles: IngredientRole[];
  kcalPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
  carbsPer100g: number;
  tags: string[];
  compatibleWith?: string[];
  /** Старые id из graph.json (top_*, garnish_*), сведённые к этому ингредиенту */
  aliases?: string[];
};

export type IngredientsCatalog = {
  pantry: string[];
  ingredients: Ingredient[];
};

export type DishType =
  | "main_with_garnish_veg"
  | "main_with_veg"
  | "main_with_garnish"
  | "vegetable_bake"
  | "plant_protein"
  | "egg_dish";

export type DishRoles = {
  main: string[];
  garnish: string[];
  vegetables: string[];
  dairy: string[];
  sauce: string[];
  seasoning: string[];
  extras: string[];
};

export type DishCandidate = {
  id: string;
  title: string;
  type: DishType;
  description: string;
  ingredients: string[];
  roles: DishRoles;
  method: string;
  methodLabel: string;
  score: number;
};

export type RecipeIngredient = {
  name: string;
  grams: number;
};

export type Recipe = {
  title: string;
  description?: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  timeMin: number;
  servings: number;
  kcalPerPortion: number;
  proteinPerPortion?: number;
  fatPerPortion?: number;
  carbsPerPortion?: number;
  method?: string;
  fallback?: boolean;
  kcalSource?: "llm" | "computed";
  candidateId?: string;
};

/** @deprecated legacy chain step — retained for graph helpers */
export type ChainStep = {
  id: string;
  type: NodeType;
  label: string;
  emoji: string;
  recipeHint?: string;
  kcal?: number;
};

/** @deprecated legacy build wizard phase */
export type BuildPhase = "method" | "tool" | "side" | "toppings" | "done";

export type AppPhase = "mode" | "selecting" | "results" | "recipe";

export type CookState = {
  selectionMode: SelectionMode | null;
  deckIds: string[];
  deckIndex: number;
  selectedIds: string[];
  skippedIds: string[];
  candidates: DishCandidate[];
  recipes: Record<string, Recipe>;
  activeCandidateId: string | null;
  recipeLoading: boolean;
  recipeError: string | null;
  candidatesError: string | null;
  missingSuggestions: string[];
  phase: AppPhase;
};

export type CookAction =
  | { type: "SET_MODE"; mode: SelectionMode }
  | { type: "CLEAR_MODE" }
  | { type: "TOGGLE_INGREDIENT"; id: string }
  | { type: "SET_CATEGORY"; categoryIds: string[]; selected: boolean }
  | { type: "CLEAR_SELECTION" }
  | { type: "PICK_INGREDIENT"; id: string }
  | { type: "SKIP_INGREDIENT"; id: string }
  | { type: "REMOVE_SELECTED"; id: string }
  | { type: "BUILD_DISHES" }
  | { type: "SET_CANDIDATES"; candidates: DishCandidate[]; missingSuggestions: string[] }
  | { type: "SET_CANDIDATES_ERROR"; error: string; missingSuggestions?: string[] }
  | { type: "SELECT_CANDIDATE"; id: string }
  | { type: "SET_RECIPE_LOADING" }
  | { type: "SET_RECIPE"; recipe: Recipe; candidateId: string }
  | { type: "SET_RECIPE_ERROR"; error: string }
  | { type: "CLEAR_RECIPES" }
  | { type: "GO_BACK_TO_SELECT" }
  | { type: "GO_BACK_TO_RESULTS" }
  | { type: "RESET" };
