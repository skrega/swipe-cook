"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RecipeView } from "@/components/RecipeView";
import { ProgressBar } from "@/components/ProgressBar";
import { Button } from "@/components/ui/button";
import { useCook } from "@/lib/store";

export default function RecipePage() {
  const router = useRouter();
  const { state, dispatch } = useCook();
  const fetched = useRef(false);

  useEffect(() => {
    if (state.chain.length === 0) {
      router.replace("/");
    }
  }, [state.chain.length, router]);

  useEffect(() => {
    if (state.chain.length === 0 || fetched.current) return;
    if (state.recipe || state.recipeLoading) return;

    fetched.current = true;
    dispatch({ type: "SET_RECIPE_LOADING" });

    fetch("/api/recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chain: state.chain }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Ошибка генерации");
        dispatch({ type: "SET_RECIPE", recipe: data });
      })
      .catch((err: Error) => {
        dispatch({
          type: "SET_RECIPE_ERROR",
          error: err.message || "Не удалось получить рецепт",
        });
      });
  }, [state.chain, state.recipe, state.recipeLoading, dispatch]);

  if (state.chain.length === 0) return null;

  const chainLine = state.chain.map((c) => `${c.emoji} ${c.label}`).join(" → ");

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="flex w-full max-w-lg flex-col gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => {
            fetched.current = false;
            dispatch({ type: "GO_BACK" });
            router.push("/build");
          }}
        >
          ← Назад
        </Button>
        <ProgressBar step={5} total={5} label="Рецепт" />
      </div>

      <div className="w-full max-w-lg rounded-2xl border border-[#2a1810]/8 bg-white/50 px-4 py-3 text-center text-sm text-[#5c3d2e]">
        {chainLine}
      </div>

      {state.recipeLoading && (
        <div className="flex flex-col items-center gap-3 py-16 text-[#5c3d2e]">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#e07a3a] border-t-transparent" />
          <p className="font-display text-xl">Шеф собирает рецепт…</p>
        </div>
      )}

      {state.recipeError && !state.recipe && (
        <div className="space-y-4 text-center">
          <p className="text-rose-700">{state.recipeError}</p>
          <Button
            type="button"
            onClick={() => {
              fetched.current = false;
              dispatch({ type: "SET_RECIPE_LOADING" });
              fetch("/api/recipe", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ chain: state.chain }),
              })
                .then(async (res) => {
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Ошибка");
                  dispatch({ type: "SET_RECIPE", recipe: data });
                })
                .catch((err: Error) => {
                  dispatch({ type: "SET_RECIPE_ERROR", error: err.message });
                });
            }}
          >
            Повторить
          </Button>
        </div>
      )}

      {state.recipe && <RecipeView recipe={state.recipe} />}

      <div className="flex w-full max-w-lg gap-3 pt-2">
        <Link
          href="/"
          onClick={() => dispatch({ type: "RESET" })}
          className="flex-1"
        >
          <Button variant="outline" className="w-full" type="button">
            Заново
          </Button>
        </Link>
      </div>
    </div>
  );
}
