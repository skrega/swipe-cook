"use client";

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { SwipeCard } from "./SwipeCard";
import { Button } from "@/components/ui/button";
import type { GraphNode } from "@/lib/types";

type SwipeDeckProps = {
  nodes: GraphNode[];
  onPick: (node: GraphNode) => void;
  onSkip?: (node: GraphNode) => void;
  onExhausted?: () => void;
  emptyMessage?: string;
};

export function SwipeDeck({
  nodes,
  onPick,
  onSkip,
  onExhausted,
  emptyMessage = "Карточки закончились",
}: SwipeDeckProps) {
  const [queue, setQueue] = useState(nodes);
  const [exitDir, setExitDir] = useState(1);

  const removeTop = (node: GraphNode) => {
    const remaining = queue.filter((n) => n.id !== node.id);
    setQueue(remaining);
    if (remaining.length === 0) onExhausted?.();
  };

  const handlePick = (node: GraphNode) => {
    setExitDir(1);
    onPick(node);
    removeTop(node);
  };

  const handleSkip = (node: GraphNode) => {
    setExitDir(-1);
    onSkip?.(node);
    removeTop(node);
  };

  if (queue.length === 0) {
    return (
      <div className="flex h-[210px] w-full max-w-[190px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#2a1810]/20 bg-white/40 px-3 text-center">
        <p className="text-xs text-[#5c3d2e]">{emptyMessage}</p>
      </div>
    );
  }

  const visible = queue.slice(0, 2);

  return (
    <div className="flex w-full max-w-[190px] flex-col items-center gap-3">
      <div className="relative h-[210px] w-full">
        <AnimatePresence mode="popLayout">
          {visible
            .map((node, index) => (
              <SwipeCard
                key={node.id}
                node={node}
                active={index === 0}
                exitDir={exitDir}
                onPick={handlePick}
                onSkip={handleSkip}
              />
            ))
            .reverse()}
        </AnimatePresence>
      </div>

      <div className="flex w-full items-center justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-w-[72px] border-rose-300 bg-white/70 text-rose-700 hover:bg-rose-50"
          onClick={() => queue[0] && handleSkip(queue[0])}
        >
          Пропуск
        </Button>
        <Button
          type="button"
          size="sm"
          className="min-w-[72px] bg-emerald-600 hover:bg-emerald-700"
          onClick={() => queue[0] && handlePick(queue[0])}
        >
          Беру
        </Button>
      </div>
    </div>
  );
}
