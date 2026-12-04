"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SwipeDeck } from "@/components/SwipeDeck";
import { ProgressBar } from "@/components/ProgressBar";
import { Button } from "@/components/ui/button";
import { getIngredient, toSwipeable } from "@/lib/ingredients";
import { useCook } from "@/lib/store";
import type { SwipeableItem } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const { state, dispatch } = useCook();
  const [showSelected, setShowSelected] = useState(false);

  const remainingNodes = useMemo(() => {
    return state.deckIds
      .slice(state.deckIndex)
      .map((id) => getIngredient(id))
      .filter(Boolean)
      .map((ing) => toSwipeable(ing!));
  }, [state.deckIds, state.deckIndex]);

  const selectedItems = useMemo(() => {
    return state.selectedIds
      .map((id) => getIngredient(id))
      .filter(Boolean);
  }, [state.selectedIds]);

  const total = state.deckIds.length || 1;
  const done = Math.min(state.deckIndex, total);
  const deckExhausted = state.deckIndex >= state.deckIds.length;

  const handlePick = (node: SwipeableItem) => {
    dispatch({ type: "PICK_INGREDIENT", id: node.id });
  };

  const handleSkip = (node: SwipeableItem) => {
    dispatch({ type: "SKIP_INGREDIENT", id: node.id });
  };

  const handleFinish = () => {
    dispatch({ type: "FINISH_SWIPING" });
    router.push("/results");
  };

  const handleRemove = (id: string) => {
    dispatch({ type: "REMOVE_SELECTED", id });
  };

  // remount только при изменении состава колоды (reset / возврат удалённого)
  const deckKey = state.deckIds.join("|");

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <ProgressBar
        step={done}
        total={total}
        label={`Продукты · выбрано ${state.selectedIds.length}`}
      />

      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold text-[#2a1810]">
          Что есть на кухне?
        </h1>
        <p className="mt-1 text-sm text-[#5c3d2e]/75">
          Свайпай все продукты · вправо — беру · влево — пропуск
        </p>
      </div>

      {!deckExhausted ? (
        <SwipeDeck
          key={deckKey}
          deckKey={deckKey}
          nodes={remainingNodes}
          onPick={handlePick}
          onSkip={handleSkip}
          emptyMessage="Колода закончилась"
        />
      ) : (
        <div className="flex h-[315px] w-full max-w-[285px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#2a1810]/20 bg-white/50 px-4 text-center">
          <p className="font-display text-xl text-[#2a1810]">Колода пройдена</p>
          <p className="text-sm text-[#5c3d2e]">
            Выбрано продуктов: {state.selectedIds.length}
          </p>
        </div>
      )}

      <div className="flex w-full max-w-sm flex-col gap-2">
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={state.selectedIds.length === 0}
          onClick={handleFinish}
        >
          {deckExhausted
            ? `Собрать блюда · ${state.selectedIds.length}`
            : `К блюдам с выбранным · ${state.selectedIds.length}`}
        </Button>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => setShowSelected((v) => !v)}
          >
            {showSelected ? "Скрыть выбранное" : "Выбранные"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => dispatch({ type: "RESET" })}
          >
            Начать заново
          </Button>
        </div>
      </div>

      {showSelected && (
        <div className="w-full max-w-sm rounded-2xl border border-[#2a1810]/10 bg-white/70 p-4 shadow-sm">
          <h2 className="mb-3 font-display text-lg text-[#2a1810]">
            Выбранные продукты
          </h2>
          {selectedItems.length === 0 ? (
            <p className="text-sm text-[#5c3d2e]/75">Пока ничего не выбрано</p>
          ) : (
            <ul className="space-y-2">
              {selectedItems.map((ing) => (
                <li
                  key={ing!.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#fff6ee] px-3 py-2"
                >
                  <span className="text-sm text-[#2a1810]">
                    {ing!.emoji} {ing!.name}
                  </span>
                  <button
                    type="button"
                    className="text-xs font-medium text-rose-700"
                    onClick={() => handleRemove(ing!.id)}
                  >
                    Удалить
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
