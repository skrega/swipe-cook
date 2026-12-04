"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { SwipeCard } from "./SwipeCard";
import { Button } from "@/components/ui/button";
import type { SwipeableItem } from "@/lib/types";

type SwipeDeckProps = {
  nodes: SwipeableItem[];
  onPick: (node: SwipeableItem) => void;
  onSkip?: (node: SwipeableItem) => void;
  onExhausted?: () => void;
  emptyMessage?: string;
  deckKey?: string;
};

export function SwipeDeck({
  nodes,
  onPick,
  onSkip,
  onExhausted,
  emptyMessage = "Карточки закончились",
  deckKey,
}: SwipeDeckProps) {
  const [queue, setQueue] = useState(nodes);
  const [exitDir, setExitDir] = useState(1);

  useEffect(() => {
    setQueue(nodes);
    // синхронизация только при смене колоды (reset / возврат карточки)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckKey]);

  const removeTop = (node: SwipeableItem) => {
    const remaining = queue.filter((n) => n.id !== node.id);
    setQueue(remaining);
    if (remaining.length === 0) onExhausted?.();
  };

  const handlePick = (node: SwipeableItem) => {
    setExitDir(1);
    onPick(node);
    removeTop(node);
  };

  const handleSkip = (node: SwipeableItem) => {
    setExitDir(-1);
    onSkip?.(node);
    removeTop(node);
  };

  if (queue.length === 0) {
    return (
      <div className="flex h-[315px] w-full max-w-[285px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-panel px-4 text-center">
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  const visible = queue.slice(0, 2);

  return (
    <div className="flex w-full max-w-[285px] flex-col items-center gap-4">
      <div className="relative h-[315px] w-full">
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

      <div className="flex w-full items-center justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="default"
          className="min-w-[96px] border-rose-300/70 bg-panel text-rose-700 hover:bg-rose-50 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-950/40"
          onClick={() => queue[0] && handleSkip(queue[0])}
        >
          Пропуск
        </Button>
        <Button
          type="button"
          size="default"
          className="min-w-[96px] bg-emerald-600 hover:bg-emerald-700"
          onClick={() => queue[0] && handlePick(queue[0])}
        >
          Беру
        </Button>
      </div>
    </div>
  );
}
