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
  blue: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
};

export function StatsCards({ stats }: { stats: StatItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <section
            key={stat.label}
            className="group relative min-w-0 overflow-hidden rounded-xl border border-border/80 bg-card p-3 shadow-[0_2px_12px_rgba(15,23,42,0.035)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)] sm:rounded-2xl sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium leading-snug tracking-wide text-muted-foreground sm:text-xs">
                  {stat.label}
                </p>
                <p className="mt-2 break-words text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:mt-3 sm:text-3xl">
                  {stat.value}
                </p>
                {stat.hint && (
                  <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground sm:text-xs sm:leading-relaxed">
                    {stat.hint}
                  </p>
                )}
              </div>
              <div className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ring-current/10 sm:size-10 sm:rounded-xl", toneStyles[stat.tone ?? "blue"])}>
                <Icon className="size-4 sm:size-[18px]" strokeWidth={2} />
              </div>
            </div>
            <div className="pointer-events-none absolute -bottom-8 -right-6 size-20 rounded-full bg-primary/[0.035] blur-2xl transition-all group-hover:bg-primary/[0.08]" />
          </section>
        );
      })}
    </div>
  );
}
