"use client";

import { motion } from "framer-motion";
import type { GraphNode } from "@/lib/types";

type OptionButtonsProps = {
  options: GraphNode[];
  onSelect: (node: GraphNode) => void;
  title?: string;
};

export function OptionButtons({ options, onSelect, title }: OptionButtonsProps) {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {title && (
        <p className="text-center text-sm font-medium uppercase tracking-[0.2em] text-[#8a5a3b]">
          {title}
        </p>
      )}
      <div className="grid gap-3">
        {options.map((opt, i) => (
          <motion.button
            key={opt.id}
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelect(opt)}
            className="group flex items-center gap-4 rounded-2xl border border-[#2a1810]/10 bg-white/70 px-5 py-4 text-left shadow-sm backdrop-blur transition hover:border-[#e07a3a]/50 hover:bg-white hover:shadow-md"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#ffe8d2] to-[#ffc48a] text-3xl transition group-hover:scale-105">
              {opt.emoji}
            </span>
            <span className="flex flex-col">
              <span className="font-display text-xl font-semibold text-[#2a1810]">
                {opt.label}
              </span>
              {opt.recipeHint && (
                <span className="mt-0.5 text-sm text-[#5c3d2e]/70">
                  {opt.recipeHint}
                </span>
              )}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
