"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DismissibleAlertProps {
  message: string;
  onDismiss: () => void;
  variant?: "info" | "error";
  className?: string;
}

export function DismissibleAlert({
  message,
  onDismiss,
  variant = "info",
  className,
}: DismissibleAlertProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm",
        variant === "error"
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-700 dark:bg-sky-950/80 dark:text-sky-100",
        className
      )}
    >
      <p className="flex-1 pt-0.5">{message}</p>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="shrink-0 opacity-70 hover:opacity-100"
        onClick={onDismiss}
        aria-label="Fechar"
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
