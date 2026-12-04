"use client";

import { useMemo, useState } from "react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  getIngredientsByCategory,
} from "@/lib/ingredients";
import type { IngredientCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

type IngredientPickerProps = {
  selectedIds: string[];
  onToggle: (id: string) => void;
  onSetCategory: (categoryIds: string[], selected: boolean) => void;
};

export function IngredientPicker({
  selectedIds,
  onToggle,
  onSetCategory,
}: IngredientPickerProps) {
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const [openCategories, setOpenCategories] = useState<Set<IngredientCategory>>(
    () => new Set(CATEGORY_ORDER.slice(0, 3))
  );

  const toggleCategoryOpen = (cat: IngredientCategory) => {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  return (
    <div className="flex w-full flex-col gap-3">
      {CATEGORY_ORDER.map((cat) => {
        const items = getIngredientsByCategory(cat);
        if (items.length === 0) return null;

        const selectedInCat = items.filter((i) => selectedSet.has(i.id)).length;
        const allSelected = selectedInCat === items.length;
        const isOpen = openCategories.has(cat);

        return (
          <section
            key={cat}
            className="overflow-hidden rounded-2xl border border-[#2a1810]/10 bg-white/60"
          >
            <button
              type="button"
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#fff6ee]/80"
              onClick={() => toggleCategoryOpen(cat)}
              aria-expanded={isOpen}
            >
              <span className="font-display text-base font-semibold text-[#2a1810]">
                {CATEGORY_LABELS[cat]}
              </span>
              <span className="flex items-center gap-2 text-xs text-[#5c3d2e]/70">
                {selectedInCat > 0 && (
                  <span className="rounded-md bg-[#e8a05c]/25 px-2 py-0.5 font-medium text-[#8a4b12]">
                    {selectedInCat}
                  </span>
                )}
                <span
                  className={cn(
                    "inline-block transition-transform",
                    isOpen && "rotate-180"
                  )}
                  aria-hidden
                >
                  ▾
                </span>
              </span>
            </button>

            {isOpen && (
              <div className="border-t border-[#2a1810]/08 px-3 pb-3 pt-2">
                <div className="mb-2 flex justify-end">
                  <button
                    type="button"
                    className="text-xs font-medium text-[#8a4b12] underline-offset-2 hover:underline"
                    onClick={() =>
                      onSetCategory(
                        items.map((i) => i.id),
                        !allSelected
                      )
                    }
                  >
                    {allSelected ? "Снять все" : "Выбрать все"}
                  </button>
                </div>

                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {items.map((ing) => {
                    const checked = selectedSet.has(ing.id);
                    return (
                      <li key={ing.id}>
                        <label
                          className={cn(
                            "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                            checked
                              ? "bg-[#fff0e0] ring-1 ring-[#e8a05c]/50"
                              : "hover:bg-[#fff6ee]"
                          )}
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 shrink-0 rounded border-[#2a1810]/30 text-[#c06a1a] accent-[#c06a1a] focus:ring-[#c06a1a]/40"
                            checked={checked}
                            onChange={() => onToggle(ing.id)}
                          />
                          <span className="text-sm text-[#2a1810]">
                            <span className="mr-1.5" aria-hidden>
                              {ing.emoji}
                            </span>
                            {ing.name}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
