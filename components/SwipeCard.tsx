"use client";

import { motion, type PanInfo, useMotionValue, useTransform } from "framer-motion";
import type { SwipeableItem } from "@/lib/types";

const SWIPE_THRESHOLD = 90;

type SwipeCardProps = {
  node: SwipeableItem;
  active: boolean;
  exitDir?: number;
  onPick: (node: SwipeableItem) => void;
  onSkip: (node: SwipeableItem) => void;
};

export function SwipeCard({
  node,
  active,
  exitDir = 0,
  onPick,
  onSkip,
}: SwipeCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-120, 120], [-14, 14]);
  const likeOpacity = useTransform(x, [24, 70], [0, 1]);
  const skipOpacity = useTransform(x, [-70, -24], [1, 0]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (!active) return;
    if (info.offset.x > SWIPE_THRESHOLD) {
      onPick(node);
    } else if (info.offset.x < -SWIPE_THRESHOLD) {
      onSkip(node);
    }
  };

  return (
    <motion.div
      className="absolute inset-0 touch-none select-none"
      style={{ x, rotate, zIndex: active ? 20 : 10 }}
      drag={active ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
      initial={{ scale: active ? 1 : 0.94, opacity: active ? 1 : 0.7 }}
      animate={{
        scale: active ? 1 : 0.94,
        opacity: active ? 1 : 0.7,
        y: active ? 0 : 8,
      }}
      exit={{
        x: exitDir >= 0 ? 260 : -260,
        opacity: 0,
        rotate: exitDir >= 0 ? 18 : -18,
        transition: { duration: 0.28 },
      }}
      whileDrag={{ cursor: "grabbing" }}
    >
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border bg-swipe shadow-swipe">
        <motion.div
          className="pointer-events-none absolute left-3 top-3 rounded-md border border-emerald-500 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400"
          style={{ opacity: likeOpacity }}
        >
          Беру
        </motion.div>
        <motion.div
          className="pointer-events-none absolute right-3 top-3 rounded-md border border-rose-500 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-rose-600 dark:text-rose-400"
          style={{ opacity: skipOpacity }}
        >
          Пропуск
        </motion.div>

        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 pb-7 pt-10">
          <span className="text-6xl drop-shadow-sm" aria-hidden>
            {node.emoji}
          </span>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {node.label}
          </h2>
          {node.kcal != null && (
            <p className="rounded-full bg-foreground/8 px-2.5 py-0.5 text-xs text-muted-foreground">
              ~{node.kcal} ккал / 100 г
            </p>
          )}
          {node.recipeHint && (
            <p className="max-w-[14rem] text-center text-xs leading-snug text-muted-foreground">
              {node.recipeHint}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-panel px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <span>← пропуск</span>
          <span>взять →</span>
        </div>
      </div>
    </motion.div>
  );
}
