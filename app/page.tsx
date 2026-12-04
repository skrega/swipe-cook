"use client";

import { useRouter } from "next/navigation";
import { SwipeDeck } from "@/components/SwipeDeck";
import { ProgressBar } from "@/components/ProgressBar";
import { getStartNodes } from "@/lib/graph";
import { useCook } from "@/lib/store";
import type { GraphNode } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const { dispatch } = useCook();
  const ingredients = getStartNodes();

  const handlePick = (node: GraphNode) => {
    dispatch({ type: "PICK_INGREDIENT", node });
    router.push("/build");
  };

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <ProgressBar step={1} total={5} label="Основа" />
      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold text-[#2a1810]">
          Что берём за основу?
        </h1>
        <p className="mt-1 text-sm text-[#5c3d2e]/75">
          Мясо, рыба, тофу или овощи · свайп вправо — взять
        </p>
      </div>
      <SwipeDeck
        key="start-ingredients"
        nodes={ingredients}
        onPick={handlePick}
        emptyMessage="Ингредиенты закончились — обнови страницу"
      />
    </div>
  );
}
