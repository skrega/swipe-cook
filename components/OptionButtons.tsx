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
        <p className="text-center text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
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
            className="group flex items-center gap-4 rounded-2xl border border-border bg-panel px-5 py-4 text-left shadow-sm backdrop-blur transition hover:border-primary/50 hover:bg-soft hover:shadow-md"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-chip text-3xl transition group-hover:scale-105">
              {opt.emoji}
            </span>
            <span className="flex flex-col">
              <span className="font-display text-xl font-semibold text-foreground">
                {opt.label}
              </span>
              {opt.recipeHint && (
                <span className="mt-0.5 text-sm text-muted-foreground">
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
