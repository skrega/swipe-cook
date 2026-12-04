"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BackButton } from "@/components/BackButton";
import { DishCard } from "@/components/DishCard";
import { Button } from "@/components/ui/button";
import { getIngredient } from "@/lib/ingredients";
import { useCook } from "@/lib/store";
import type { DishCandidate } from "@/lib/types";

export default function ResultsPage() {
  const router = useRouter();
  const { state, dispatch } = useCook();

  useEffect(() => {
    if (
      (state.phase === "selecting" || state.phase === "mode") &&
      state.candidates.length === 0
    ) {
      if (state.selectedIds.length === 0) {
        router.replace("/");
        return;
      }
      dispatch({ type: "BUILD_DISHES" });
    }
  }, [
    state.phase,
    state.candidates.length,
    state.selectedIds.length,
    dispatch,
    router,
  ]);

  const handleOpen = (candidate: DishCandidate) => {
    dispatch({ type: "SELECT_CANDIDATE", id: candidate.id });
    router.push("/recipe");
  };

  const selectedLine = state.selectedIds
    .map((id) => getIngredient(id))
    .filter(Boolean)
    .map((i) => `${i!.emoji} ${i!.name}`)
    .join(" · ");

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex w-full max-w-lg flex-col gap-3">
        <BackButton
          onClick={() => {
            dispatch({ type: "GO_BACK_TO_SELECT" });
            router.push("/");
          }}
        />
      </div>

      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold text-foreground">
          Варианты блюд
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Подобрали по твоим продуктам · выбери рецепт
        </p>
      </div>

      {selectedLine && (
        <div className="w-full max-w-lg rounded-2xl border border-border bg-panel px-4 py-3 text-center text-sm text-muted-foreground">
          {selectedLine}
        </div>
      )}

      {state.candidatesError && (
        <div className="w-full max-w-lg space-y-3 rounded-2xl border border-warn-border bg-warn px-4 py-4 text-warn-foreground">
          <p className="font-medium">{state.candidatesError}</p>
          {state.missingSuggestions.length > 0 && (
            <p className="text-sm opacity-90">
              Попробуй добавить: {state.missingSuggestions.join(", ")}.
            </p>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              dispatch({ type: "GO_BACK_TO_SELECT" });
              router.push("/");
            }}
          >
            Вернуться к выбору
          </Button>
        </div>
      )}

      <div className="flex w-full max-w-lg flex-col gap-4">
        {state.candidates.map((c) => (
          <DishCard key={c.id} candidate={c} onOpen={handleOpen} />
        ))}
      </div>

      <div className="flex w-full max-w-lg gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => {
            dispatch({ type: "RESET" });
            router.push("/");
          }}
        >
          Начать заново
        </Button>
      </div>
    </div>
  );
}
