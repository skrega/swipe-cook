"use client";

import { Progress } from "@/components/ui/progress";

type ProgressBarProps = {
  step: number;
  total: number;
  label?: string;
};

export function ProgressBar({ step, total, label }: ProgressBarProps) {
  const value = total > 0 ? (step / total) * 100 : 0;

  return (
    <div className="w-full max-w-md space-y-2">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{label ?? "Прогресс"}</span>
        <span className="font-medium text-foreground">
          шаг {Math.min(step, total)} из {total}
        </span>
      </div>
      <Progress value={value} className="h-2.5 bg-foreground/10" />
    </div>
  );
}
