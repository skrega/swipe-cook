"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { BackButton } from "@/components/BackButton";
import { RecipeView } from "@/components/RecipeView";
import { Button } from "@/components/ui/button";
import { useCook } from "@/lib/store";

export default function RecipePage() {
  const router = useRouter();
  const { state, dispatch } = useCook();
  const fetchedFor = useRef<string | null>(null);

  const candidate =
    state.candidates.find((c) => c.id === state.activeCandidateId) ?? null;
  const recipe = state.activeCandidateId
    ? state.recipes[state.activeCandidateId] ?? null
    : null;

  useEffect(() => {
    if (!state.activeCandidateId || !candidate) {
      if (state.candidates.length > 0) {
        router.replace("/results");
      } else {
        router.replace("/");
      }
    }
  }, [
    state.activeCandidateId,
    state.candidates.length,
    candidate,
    router,
  ]);

  useEffect(() => {
    if (!candidate) return;
    if (recipe || state.recipeLoading) return;
    if (fetchedFor.current === candidate.id) return;

    fetchedFor.current = candidate.id;
    dispatch({ type: "SET_RECIPE_LOADING" });

    fetch("/api/recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidate }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Ошибка генерации");
        dispatch({
          type: "SET_RECIPE",
          recipe: data,
          candidateId: candidate.id,
        });
      })
      .catch((err: Error) => {
        dispatch({
          type: "SET_RECIPE_ERROR",
          error: err.message || "Не удалось получить рецепт",
        });
      });
  }, [candidate, recipe, state.recipeLoading, dispatch]);

  if (!candidate) return null;

  const retry = () => {
    fetchedFor.current = null;
    dispatch({ type: "SET_RECIPE_LOADING" });
    fetch("/api/recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidate }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Ошибка");
        dispatch({
          type: "SET_RECIPE",
          recipe: data,
          candidateId: candidate.id,
        });
      })
      .catch((err: Error) => {
        dispatch({ type: "SET_RECIPE_ERROR", error: err.message });
      });
  };

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="flex w-full max-w-lg flex-col gap-3">
        <BackButton
          onClick={() => {
            dispatch({ type: "GO_BACK_TO_RESULTS" });
            router.push("/results");
          }}
        />
      </div>

      {state.recipeLoading && !recipe && (
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="font-display text-xl text-foreground">Шеф собирает рецепт…</p>
          <p className="text-sm text-muted-foreground">{candidate.title}</p>
        </div>
      )}

      {state.recipeError && !recipe && (
        <div className="space-y-4 text-center">
          <p className="text-rose-700 dark:text-rose-400">{state.recipeError}</p>
          <Button type="button" onClick={retry}>
            Повторить
          </Button>
        </div>
      )}

      {recipe && <RecipeView recipe={recipe} />}

      <div className="flex w-full max-w-lg gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={() => {
            dispatch({ type: "GO_BACK_TO_RESULTS" });
            router.push("/results");
          }}
        >
          К вариантам
        </Button>
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={() => {
            dispatch({ type: "RESET" });
            router.push("/");
          }}
        >
          Заново
        </Button>
      </div>
    </div>
  );
}
