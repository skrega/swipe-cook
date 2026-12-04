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

export type ChainStep = {
  id: string;
  type: NodeType;
  label: string;
  emoji: string;
  recipeHint?: string;
  kcal?: number;
};

export type RecipeIngredient = {
  name: string;
  grams: number;
};

export type Recipe = {
  title: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  timeMin: number;
  kcalPerPortion: number;
  fallback?: boolean;
  kcalSource?: "llm" | "computed";
};

export type BuildPhase = "method" | "tool" | "side" | "toppings" | "done";

export type CookState = {
  chain: ChainStep[];
  currentNodeId: string | null;
  /** узел, с которого берём топпинги (специи) после фазы side */
  toppingsFromId: string | null;
  phase: BuildPhase | "ingredient";
  sideIds: string[];
  toppingIds: string[];
  recipe: Recipe | null;
  recipeLoading: boolean;
  recipeError: string | null;
  history: CookSnapshot[];
};

export type CookSnapshot = Omit<CookState, "history">;

export type CookAction =
  | { type: "PICK_INGREDIENT"; node: GraphNode }
  | { type: "PICK_METHOD"; node: GraphNode }
  | { type: "PICK_TOOL"; node: GraphNode }
  | { type: "PICK_SIDE"; node: GraphNode }
  | { type: "FINISH_SIDES" }
  | { type: "PICK_TOPPING"; node: GraphNode }
  | { type: "SKIP_TOPPING"; nodeId: string }
  | { type: "FINISH_TOPPINGS" }
  | { type: "SET_RECIPE_LOADING" }
  | { type: "SET_RECIPE"; recipe: Recipe }
  | { type: "SET_RECIPE_ERROR"; error: string }
  | { type: "GO_BACK" }
  | { type: "RESET" };
