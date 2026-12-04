"use client";

import { LayoutGrid, ListChecks } from "lucide-react";
import type { SelectionMode } from "@/lib/types";

type ModePickerProps = {
  onSelect: (mode: SelectionMode) => void;
};

const MODES: {
  mode: SelectionMode;
  title: string;
  description: string;
  Icon: typeof ListChecks;
}[] = [
  {
    mode: "list",
    title: "Список",
    description: "Отметь чекбоксами, что есть на кухне — по категориям",
    Icon: ListChecks,
  },
  {
    mode: "cards",
    title: "Карточки",
    description: "Свайпай продукты: вправо — беру, влево — пропуск",
    Icon: LayoutGrid,
  },
];

export function ModePicker({ onSelect }: ModePickerProps) {
  return (
    <div className="flex w-full flex-col gap-5">
      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold text-[#2a1810]">
          Как удобнее выбрать?
        </h1>
        <p className="mt-1 text-sm text-[#5c3d2e]/75">
          Список чекбоксами или свайп-карточки — как тебе привычнее
        </p>
      </div>

      <div className="flex w-full flex-col gap-3">
        {MODES.map(({ mode, title, description, Icon }) => (
          <button
            key={mode}
            type="button"
            onClick={() => onSelect(mode)}
            className="group flex w-full items-start gap-4 rounded-2xl border border-[#2a1810]/12 bg-white/70 px-5 py-5 text-left transition-all hover:border-[#c06a1a]/45 hover:bg-[#fff6ee] hover:shadow-md active:scale-[0.99]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#fff0e0] text-[#c06a1a] transition-transform group-hover:scale-105">
              <Icon className="h-6 w-6" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display text-xl font-semibold text-[#2a1810]">
                {title}
              </span>
              <span className="mt-1 block text-sm leading-snug text-[#5c3d2e]/80">
                {description}
              </span>
            </span>
            <span
              className="mt-1 text-lg text-[#c06a1a]/60 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            >
              →
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
