"use client";

import { motion, type PanInfo, useMotionValue, useTransform } from "framer-motion";
import type { GraphNode } from "@/lib/types";

const SWIPE_THRESHOLD = 70;

type SwipeCardProps = {
  node: GraphNode;
  active: boolean;
  exitDir?: number;
  onPick: (node: GraphNode) => void;
  onSkip: (node: GraphNode) => void;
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
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/40 bg-gradient-to-br from-[#fff8f0] via-[#ffe8d2] to-[#ffd4a8] shadow-[0_12px_30px_-12px_rgba(120,50,20,0.45)]">
        <motion.div
          className="pointer-events-none absolute left-2.5 top-2.5 rounded-md border border-emerald-500 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-600"
          style={{ opacity: likeOpacity }}
        >
          Беру
        </motion.div>
        <motion.div
          className="pointer-events-none absolute right-2.5 top-2.5 rounded-md border border-rose-500 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-600"
          style={{ opacity: skipOpacity }}
        >
          Пропуск
        </motion.div>

        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-3 pb-5 pt-7">
          <span className="text-4xl drop-shadow-sm" aria-hidden>
            {node.emoji}
          </span>
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#2a1810]">
            {node.label}
          </h2>
          {node.kcal != null && (
            <p className="rounded-full bg-[#2a1810]/8 px-2 py-0.5 text-[10px] text-[#5c3d2e]/75">
              ~{node.kcal} ккал / 100 г
            </p>
          )}
          {node.recipeHint && (
            <p className="max-w-[10rem] text-center text-[10px] leading-snug text-[#5c3d2e]/80">
              {node.recipeHint}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#2a1810]/10 bg-white/40 px-3 py-1.5 text-[9px] font-medium uppercase tracking-wider text-[#5c3d2e]/70">
          <span>← пропуск</span>
          <span>взять →</span>
        </div>
      </div>
    </motion.div>
  );
}
