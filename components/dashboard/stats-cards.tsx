import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatItem {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: "blue" | "amber" | "emerald" | "violet";
}

const toneStyles = {
  blue: {
    card: "border-sky-200/80 bg-gradient-to-br from-sky-50 to-white dark:from-sky-950/40 dark:to-card dark:border-sky-900",
    icon: "bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300",
    value: "text-sky-900 dark:text-sky-100",
  },
  amber: {
    card: "border-amber-200/80 bg-gradient-to-br from-amber-50 to-white dark:from-amber-950/30 dark:to-card dark:border-amber-900",
    icon: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
    value: "text-amber-900 dark:text-amber-100",
  },
  emerald: {
    card: "border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/30 dark:to-card dark:border-emerald-900",
    icon: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
    value: "text-emerald-900 dark:text-emerald-100",
  },
  violet: {
    card: "border-violet-200/80 bg-gradient-to-br from-violet-50 to-white dark:from-violet-950/30 dark:to-card dark:border-violet-900",
    icon: "bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200",
    value: "text-violet-900 dark:text-violet-100",
  },
};

export function StatsCards({ stats }: { stats: StatItem[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((s) => {
        const tone = toneStyles[s.tone ?? "blue"];
        const Icon = s.icon;
        return (
          <div
            key={s.label}
            className={cn(
              "group relative overflow-hidden rounded-xl border p-4 shadow-sm transition-shadow hover:shadow-md",
              tone.card
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                  {s.label}
                </p>
                <p className={cn("mt-2 text-3xl font-bold tabular-nums", tone.value)}>
                  {s.value}
                </p>
                {s.hint && (
                  <p className="text-muted-foreground mt-1.5 text-xs dark:text-foreground/70">
                    {s.hint}
                  </p>
                )}
              </div>
              <div
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-xl",
                  tone.icon
                )}
              >
                <Icon className="size-5" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
