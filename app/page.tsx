"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { IngredientPicker } from "@/components/IngredientPicker";
import { ModePicker } from "@/components/ModePicker";
import { ProgressBar } from "@/components/ProgressBar";
import { SwipeDeck } from "@/components/SwipeDeck";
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
    return state.selectedIds.map((id) => getIngredient(id)).filter(Boolean);
  }, [state.selectedIds]);

  const count = state.selectedIds.length;

  const handleBuild = () => {
    dispatch({ type: "BUILD_DISHES" });
    router.push("/results");
  };

  if (!state.selectionMode || state.phase === "mode") {
    return (
      <ModePicker
        onSelect={(mode) => dispatch({ type: "SET_MODE", mode })}
      />
    );
  }

  if (state.selectionMode === "list") {
    return (
      <div className="flex w-full flex-col gap-5 pb-24">
        <div className="flex items-start justify-between gap-3">
          <div className="text-center sm:text-left">
            <h1 className="font-display text-2xl font-semibold text-[#2a1810]">
              Что есть на кухне?
            </h1>
            <p className="mt-1 text-sm text-[#5c3d2e]/75">
              Отметь продукты по категориям
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="shrink-0 text-[#8a4b12]"
            onClick={() => dispatch({ type: "CLEAR_MODE" })}
          >
            Сменить
          </Button>
        </div>

        <IngredientPicker
          selectedIds={state.selectedIds}
          onToggle={(id) => dispatch({ type: "TOGGLE_INGREDIENT", id })}
          onSetCategory={(categoryIds, selected) =>
            dispatch({ type: "SET_CATEGORY", categoryIds, selected })
          }
        />

        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#2a1810]/10 bg-[#fff6eb]/95 px-4 py-3 backdrop-blur-sm">
          <div className="mx-auto flex w-full max-w-lg items-center gap-2">
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={count === 0}
              onClick={handleBuild}
            >
              Собрать блюда{count > 0 ? ` · ${count}` : ""}
            </Button>
            {count > 0 && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => dispatch({ type: "CLEAR_SELECTION" })}
              >
                Сбросить
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // cards mode
  const total = state.deckIds.length || 1;
  const done = Math.min(state.deckIndex, total);
  const deckExhausted = state.deckIndex >= state.deckIds.length;
  const deckKey = state.deckIds.join("|");

  const handlePick = (node: SwipeableItem) => {
    dispatch({ type: "PICK_INGREDIENT", id: node.id });
  };

  const handleSkip = (node: SwipeableItem) => {
    dispatch({ type: "SKIP_INGREDIENT", id: node.id });
  };

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex w-full max-w-md items-center justify-between gap-2">
        <ProgressBar
          step={done}
          total={total}
          label={`Продукты · выбрано ${count}`}
        />
      </div>

      <div className="relative w-full text-center">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="absolute right-0 top-0 text-[#8a4b12]"
          onClick={() => dispatch({ type: "CLEAR_MODE" })}
        >
          Сменить
        </Button>
        <h1 className="font-display text-2xl font-semibold text-[#2a1810]">
          Что есть на кухне?
        </h1>
        <p className="mt-1 text-sm text-[#5c3d2e]/75">
          Свайпай · вправо — беру · влево — пропуск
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
            Выбрано продуктов: {count}
          </p>
        </div>
      )}

      <div className="flex w-full max-w-sm flex-col gap-2">
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={count === 0}
          onClick={handleBuild}
        >
          {deckExhausted
            ? `Собрать блюда · ${count}`
            : `К блюдам с выбранным · ${count}`}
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
            onClick={() => dispatch({ type: "CLEAR_SELECTION" })}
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
                    onClick={() =>
                      dispatch({ type: "REMOVE_SELECTED", id: ing!.id })
                    }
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
