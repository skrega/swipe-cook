"use client";

import {
  createContext,
  createElement,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import { buildDishCandidates } from "./dishBuilder";
import { getAllIngredients } from "./ingredients";
import type { CookAction, CookState, Recipe, SelectionMode } from "./types";

function initialDeckIds(): string[] {
  return getAllIngredients().map((i) => i.id);
}

export const initialState: CookState = {
  selectionMode: null,
  deckIds: [],
  deckIndex: 0,
  selectedIds: [],
  skippedIds: [],
  candidates: [],
  recipes: {},
  activeCandidateId: null,
  recipeLoading: false,
  recipeError: null,
  candidatesError: null,
  missingSuggestions: [],
  phase: "mode",
};

function createFreshState(): CookState {
  return { ...initialState };
}

function clearDerived(state: CookState): Pick<
  CookState,
  | "candidates"
  | "recipes"
  | "activeCandidateId"
  | "recipeLoading"
  | "recipeError"
  | "candidatesError"
  | "missingSuggestions"
> {
  return {
    candidates: [],
    recipes: {},
    activeCandidateId: null,
    recipeLoading: false,
    recipeError: null,
    candidatesError: null,
    missingSuggestions: [],
  };
}

function enterMode(mode: SelectionMode): Partial<CookState> {
  if (mode === "cards") {
    return {
      selectionMode: mode,
      deckIds: initialDeckIds(),
      deckIndex: 0,
      selectedIds: [],
      skippedIds: [],
      phase: "selecting",
    };
  }
  return {
    selectionMode: mode,
    deckIds: [],
    deckIndex: 0,
    selectedIds: [],
    skippedIds: [],
    phase: "selecting",
  };
}

function cookReducer(state: CookState, action: CookAction): CookState {
  switch (action.type) {
    case "SET_MODE":
      return {
        ...state,
        ...clearDerived(state),
        ...enterMode(action.mode),
      };
    case "CLEAR_MODE":
      return {
        ...createFreshState(),
      };
    case "TOGGLE_INGREDIENT": {
      const selected = state.selectedIds.includes(action.id)
        ? state.selectedIds.filter((id) => id !== action.id)
        : [...state.selectedIds, action.id];
      return {
        ...state,
        ...clearDerived(state),
        selectedIds: selected,
        phase: "selecting",
      };
    }
    case "SET_CATEGORY": {
      const idSet = new Set(action.categoryIds);
      let selectedIds: string[];
      if (action.selected) {
        const next = new Set(state.selectedIds);
        for (const id of action.categoryIds) next.add(id);
        selectedIds = Array.from(next);
      } else {
        selectedIds = state.selectedIds.filter((id) => !idSet.has(id));
      }
      return {
        ...state,
        ...clearDerived(state),
        selectedIds,
        phase: "selecting",
      };
    }
    case "CLEAR_SELECTION":
      return {
        ...state,
        ...clearDerived(state),
        selectedIds: [],
        skippedIds: [],
        deckIndex: 0,
        deckIds:
          state.selectionMode === "cards" ? initialDeckIds() : state.deckIds,
        phase: "selecting",
      };
    case "PICK_INGREDIENT": {
      if (state.selectedIds.includes(action.id)) {
        return {
          ...state,
          deckIndex: Math.min(state.deckIndex + 1, state.deckIds.length),
        };
      }
      return {
        ...state,
        ...clearDerived(state),
        selectedIds: [...state.selectedIds, action.id],
        deckIndex: Math.min(state.deckIndex + 1, state.deckIds.length),
        phase: "selecting",
      };
    }
    case "SKIP_INGREDIENT": {
      const skipped = state.skippedIds.includes(action.id)
        ? state.skippedIds
        : [...state.skippedIds, action.id];
      return {
        ...state,
        skippedIds: skipped,
        deckIndex: Math.min(state.deckIndex + 1, state.deckIds.length),
      };
    }
    case "REMOVE_SELECTED": {
      const selectedIds = state.selectedIds.filter((id) => id !== action.id);
      let nextDeck = state.deckIds;
      if (
        state.selectionMode === "cards" &&
        !state.deckIds.slice(state.deckIndex).includes(action.id)
      ) {
        nextDeck = [
          ...state.deckIds.slice(0, state.deckIndex),
          action.id,
          ...state.deckIds.slice(state.deckIndex),
        ];
      }
      return {
        ...state,
        ...clearDerived(state),
        selectedIds,
        skippedIds: state.skippedIds.filter((id) => id !== action.id),
        deckIds: nextDeck,
        phase: "selecting",
      };
    }
    case "BUILD_DISHES": {
      if (state.selectedIds.length === 0) {
        return {
          ...state,
          candidatesError: "Выбери хотя бы один продукт",
          missingSuggestions: ["любой продукт из списка"],
          phase: "results",
          candidates: [],
        };
      }
      const { candidates, missingSuggestions } = buildDishCandidates(
        state.selectedIds
      );
      return {
        ...state,
        ...clearDerived(state),
        candidates,
        missingSuggestions,
        candidatesError:
          candidates.length === 0
            ? "Не удалось собрать полноценное блюдо из выбранного"
            : null,
        phase: "results",
      };
    }
    case "SET_CANDIDATES":
      return {
        ...state,
        candidates: action.candidates,
        missingSuggestions: action.missingSuggestions,
        candidatesError:
          action.candidates.length === 0
            ? "Не удалось собрать полноценное блюдо из выбранного"
            : null,
        recipes: {},
        activeCandidateId: null,
        recipeLoading: false,
        recipeError: null,
        phase: "results",
      };
    case "SET_CANDIDATES_ERROR":
      return {
        ...state,
        candidates: [],
        candidatesError: action.error,
        missingSuggestions: action.missingSuggestions ?? [],
        recipes: {},
        activeCandidateId: null,
        phase: "results",
      };
    case "SELECT_CANDIDATE":
      return {
        ...state,
        activeCandidateId: action.id,
        recipeError: null,
        phase: "recipe",
      };
    case "SET_RECIPE_LOADING":
      return {
        ...state,
        recipeLoading: true,
        recipeError: null,
      };
    case "SET_RECIPE":
      return {
        ...state,
        recipeLoading: false,
        recipeError: null,
        recipes: {
          ...state.recipes,
          [action.candidateId]: {
            ...action.recipe,
            candidateId: action.candidateId,
          },
        },
        activeCandidateId: action.candidateId,
        phase: "recipe",
      };
    case "SET_RECIPE_ERROR":
      return {
        ...state,
        recipeLoading: false,
        recipeError: action.error,
      };
    case "CLEAR_RECIPES":
      return {
        ...state,
        ...clearDerived(state),
        phase: state.phase === "recipe" ? "results" : state.phase,
      };
    case "GO_BACK_TO_SELECT":
      return {
        ...state,
        ...clearDerived(state),
        phase: state.selectionMode ? "selecting" : "mode",
      };
    case "GO_BACK_TO_RESULTS":
      return {
        ...state,
        activeCandidateId: null,
        recipeLoading: false,
        recipeError: null,
        phase: "results",
      };
    case "RESET":
      return createFreshState();
    default:
      return state;
  }
}

type CookContextValue = {
  state: CookState;
  dispatch: React.Dispatch<CookAction>;
  setRecipe: (recipe: Recipe, candidateId: string) => void;
};

const CookContext = createContext<CookContextValue | null>(null);

export function CookProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cookReducer, undefined, createFreshState);

  const value = useMemo<CookContextValue>(
    () => ({
      state,
      dispatch,
      setRecipe: (recipe: Recipe, candidateId: string) =>
        dispatch({ type: "SET_RECIPE", recipe, candidateId }),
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
