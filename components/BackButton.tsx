"use client";

import { Button } from "@/components/ui/button";

type BackButtonProps = {
  onClick: () => void;
  className?: string;
};

export function BackButton({ onClick, className }: BackButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      className={className ?? "w-fit"}
    >
      ← Назад
    </Button>
  );
}
