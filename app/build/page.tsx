"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { OptionButtons } from "@/components/OptionButtons";
import { ProgressBar } from "@/components/ProgressBar";
import { SwipeDeck } from "@/components/SwipeDeck";
import { Button } from "@/components/ui/button";
import { getAvailable } from "@/lib/graph";
import { getSideOptions } from "@/lib/sides";
import { useCook } from "@/lib/store";
import type { GraphNode } from "@/lib/types";

const PHASE_META = {
  method: { step: 2, label: "Способ готовки", title: "Как готовим?" },
  tool: { step: 3, label: "Инструмент", title: "На чём готовим?" },
  side: {
    step: 4,
    label: "Гарнир / овощи",
    title: "Гарнир или овощи?",
  },
  toppings: {
    step: 5,
    label: "Добавки",
    title: "Специи и добавки",
  },
  done: { step: 5, label: "Готово", title: "Цепочка собрана" },
} as const;

export default function BuildPage() {
  const router = useRouter();
  const { state, dispatch } = useCook();

  useEffect(() => {
    if (state.phase === "ingredient" || state.chain.length === 0) {
      router.replace("/");
    }
  }, [state.phase, state.chain.length, router]);

  useEffect(() => {
    if (state.phase === "done") {
      router.push("/recipe");
    }
  }, [state.phase, router]);

  const options = useMemo(() => {
    if (state.phase === "method" && state.currentNodeId) {
      return getAvailable(state.currentNodeId, "method");
    }
    if (state.phase === "tool" && state.currentNodeId) {
      return getAvailable(state.currentNodeId, "tool");
    }
    if (state.phase === "side") {
      return getSideOptions().filter((n) => !state.sideIds.includes(n.id));
    }
    if (state.phase === "toppings") {
      const fromId = state.toppingsFromId ?? state.currentNodeId;
      if (!fromId) return [];
      return getAvailable(fromId, "topping").filter(
        (n) =>
          !state.toppingIds.includes(n.id) && !state.sideIds.includes(n.id)
      );
    }
    return [];
  }, [
    state.currentNodeId,
    state.phase,
    state.sideIds,
    state.toppingIds,
    state.toppingsFromId,
  ]);

  if (state.phase === "ingredient" || state.chain.length === 0) {
    return null;
  }

  const meta =
    state.phase === "done"
      ? PHASE_META.done
      : PHASE_META[state.phase as keyof typeof PHASE_META];

  const handleBack = () => {
    if (state.history.length === 0) {
      dispatch({ type: "RESET" });
      router.push("/");
      return;
    }
    dispatch({ type: "GO_BACK" });
  };

  const handleMethod = (node: GraphNode) => {
    dispatch({ type: "PICK_METHOD", node });
  };

  const handleTool = (node: GraphNode) => {
    dispatch({ type: "PICK_TOOL", node });
  };

  const handleSidePick = (node: GraphNode) => {
    dispatch({ type: "PICK_SIDE", node });
  };

  const handleFinishSides = () => {
    dispatch({ type: "FINISH_SIDES" });
  };

  const handleToppingPick = (node: GraphNode) => {
    dispatch({ type: "PICK_TOPPING", node });
  };

  const handleFinishToppings = () => {
    dispatch({ type: "FINISH_TOPPINGS" });
  };

  const chainLine = state.chain.map((c) => `${c.emoji} ${c.label}`).join(" → ");
  const canGoBack = state.history.length > 0 || state.chain.length > 0;

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="flex w-full max-w-md flex-col gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleBack}
          disabled={!canGoBack}
          className="w-fit"
        >
          ← Назад
        </Button>
        <ProgressBar step={meta.step} total={5} label={meta.label} />
      </div>

      <div className="w-full max-w-md rounded-2xl border border-[#2a1810]/8 bg-white/50 px-4 py-3 text-center text-sm text-[#5c3d2e]">
        {chainLine}
      </div>

      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold text-[#2a1810]">
          {meta.title}
        </h1>
        {state.phase === "side" && (
          <p className="mt-1 text-sm text-[#5c3d2e]/75">
            Гарнир к мясу или овощной акцент · можно несколько или пропустить
          </p>
        )}
        {state.phase === "toppings" && (
          <p className="mt-1 text-sm text-[#5c3d2e]/75">
            Свайпай добавки · можно взять несколько
          </p>
        )}
      </div>

      {state.phase === "method" && (
        <OptionButtons
          options={options}
          onSelect={handleMethod}
          title="способ"
        />
      )}

      {state.phase === "tool" && (
        <OptionButtons
          options={options}
          onSelect={handleTool}
          title="инструмент"
        />
      )}

      {state.phase === "side" && (
        <>
          <SwipeDeck
            key={`side-${state.sideIds.join("-") || "start"}`}
            nodes={options}
            onPick={handleSidePick}
            onSkip={() => undefined}
            onExhausted={handleFinishSides}
            emptyMessage="Варианты закончились"
          />
          <Button
            type="button"
            size="lg"
            className="w-full max-w-sm"
            onClick={handleFinishSides}
          >
            {state.sideIds.length === 0
              ? "Без гарнира → к добавкам"
              : `Дальше · ${state.sideIds.length} выбрано`}
          </Button>
        </>
      )}

      {state.phase === "toppings" && (
        <>
          <SwipeDeck
            key={`top-${state.toppingsFromId}-${state.toppingIds.join("-")}`}
            nodes={options}
            onPick={handleToppingPick}
            onSkip={() => undefined}
            onExhausted={handleFinishToppings}
            emptyMessage="Добавки закончились"
          />
          <Button
            type="button"
            size="lg"
            className="w-full max-w-sm"
            onClick={handleFinishToppings}
          >
            {state.toppingIds.length === 0
              ? "К рецепту без добавок →"
              : `Готово · ${state.toppingIds.length} выбрано → рецепт`}
          </Button>
        </>
      )}
    </div>
  );
}
