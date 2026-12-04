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
import type { CookAction, CookState, Recipe } from "./types";

function initialDeckIds(): string[] {
  return getAllIngredients().map((i) => i.id);
}

export const initialState: CookState = {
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
  phase: "swiping",
};

function createFreshState(): CookState {
  return {
    ...initialState,
    deckIds: initialDeckIds(),
  };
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

function cookReducer(state: CookState, action: CookAction): CookState {
  switch (action.type) {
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
        phase: "swiping",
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
      // вернуть карточку в оставшуюся колоду (сразу после текущего индекса)
      let nextDeck = state.deckIds;
      if (!state.deckIds.slice(state.deckIndex).includes(action.id)) {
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
        phase: "swiping",
      };
    }
    case "FINISH_SWIPING": {
      if (state.selectedIds.length === 0) {
        return {
          ...state,
          candidatesError: "Выбери хотя бы один продукт",
          missingSuggestions: ["любой продукт из колоды"],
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
    case "GO_BACK_TO_SWIPES":
      return {
        ...state,
        ...clearDerived(state),
        phase: "swiping",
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
