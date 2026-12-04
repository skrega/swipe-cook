"use client";

import {
  createContext,
  createElement,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import { getAvailable, inferNextPhase, nodeToChainStep } from "./graph";
import type {
  CookAction,
  CookSnapshot,
  CookState,
  Recipe,
} from "./types";

const initialState: CookState = {
  chain: [],
  currentNodeId: null,
  toppingsFromId: null,
  phase: "ingredient",
  sideIds: [],
  toppingIds: [],
  recipe: null,
  recipeLoading: false,
  recipeError: null,
  history: [],
};

function snapshot(state: CookState): CookSnapshot {
  const { history: _h, ...rest } = state;
  return rest;
}

function pushHistory(state: CookState, next: CookSnapshot): CookState {
  return { ...next, history: [...state.history, snapshot(state)] };
}

function cookReducer(state: CookState, action: CookAction): CookState {
  switch (action.type) {
    case "PICK_INGREDIENT": {
      const step = nodeToChainStep(action.node);
      const { history: _h, ...base } = initialState;
      return pushHistory(state, {
        ...base,
        chain: [step],
        currentNodeId: action.node.id,
        phase: inferNextPhase(action.node),
      });
    }
    case "PICK_METHOD": {
      const step = nodeToChainStep(action.node);
      const phase = inferNextPhase(action.node);
      return pushHistory(state, {
        ...snapshot(state),
        chain: [...state.chain, step],
        currentNodeId: action.node.id,
        toppingsFromId:
          phase === "side" ? action.node.id : state.toppingsFromId,
        phase,
        sideIds: phase === "side" ? [] : state.sideIds,
        toppingIds: [],
        recipe: null,
        recipeLoading: false,
        recipeError: null,
      });
    }
    case "PICK_TOOL": {
      const step = nodeToChainStep(action.node);
      const phase = inferNextPhase(action.node);
      return pushHistory(state, {
        ...snapshot(state),
        chain: [...state.chain, step],
        currentNodeId: action.node.id,
        toppingsFromId: action.node.id,
        phase,
        sideIds: [],
        toppingIds: [],
        recipe: null,
        recipeLoading: false,
        recipeError: null,
      });
    }
    case "PICK_SIDE": {
      if (state.sideIds.includes(action.node.id)) return state;
      const step = nodeToChainStep(action.node);
      return pushHistory(state, {
        ...snapshot(state),
        chain: [...state.chain, step],
        sideIds: [...state.sideIds, action.node.id],
      });
    }
    case "FINISH_SIDES": {
      const fromId = state.toppingsFromId ?? state.currentNodeId;
      const seasoning = fromId
        ? getAvailable(fromId, "topping").filter(
            (n) => !state.sideIds.includes(n.id)
          )
        : [];
      // если специй нет — сразу к рецепту
      if (seasoning.length === 0) {
        return pushHistory(state, {
          ...snapshot(state),
          phase: "done",
        });
      }
      return pushHistory(state, {
        ...snapshot(state),
        phase: "toppings",
        toppingIds: [],
      });
    }
    case "PICK_TOPPING": {
      if (state.toppingIds.includes(action.node.id)) return state;
      const step = nodeToChainStep(action.node);
      return pushHistory(state, {
        ...snapshot(state),
        chain: [...state.chain, step],
        toppingIds: [...state.toppingIds, action.node.id],
      });
    }
    case "SKIP_TOPPING":
      return state;
    case "FINISH_TOPPINGS":
      return pushHistory(state, {
        ...snapshot(state),
        phase: "done",
      });
    case "SET_RECIPE_LOADING":
      return { ...state, recipeLoading: true, recipeError: null, recipe: null };
    case "SET_RECIPE":
      return {
        ...state,
        recipeLoading: false,
        recipe: action.recipe,
        recipeError: null,
      };
    case "SET_RECIPE_ERROR":
      return {
        ...state,
        recipeLoading: false,
        recipeError: action.error,
      };
    case "GO_BACK": {
      if (state.history.length === 0) return state;
      const prev = state.history[state.history.length - 1];
      return {
        ...prev,
        history: state.history.slice(0, -1),
        recipe: null,
        recipeLoading: false,
        recipeError: null,
      };
    }
    case "RESET":
      return initialState;
    default:
      return state;
  }
}

type CookContextValue = {
  state: CookState;
  dispatch: React.Dispatch<CookAction>;
  setRecipe: (recipe: Recipe) => void;
};

const CookContext = createContext<CookContextValue | null>(null);

export function CookProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cookReducer, initialState);

  const value = useMemo<CookContextValue>(
    () => ({
      state,
      dispatch,
      setRecipe: (recipe: Recipe) => dispatch({ type: "SET_RECIPE", recipe }),
    }),
    [state]
  );

  return createElement(CookContext.Provider, { value }, children);
}

export function useCook() {
  const ctx = useContext(CookContext);
  if (!ctx) {
    throw new Error("useCook must be used within CookProvider");
  }
  return ctx;
}

export { initialState };
