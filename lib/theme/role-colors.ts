import type { UserRole } from "@/lib/types";

export const roleBadgeClass: Record<UserRole, string> = {
  requester:
    "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:border-sky-800",
  manager:
    "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950 dark:text-violet-200 dark:border-violet-800",
  operator:
    "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800",
  admin:
    "bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950 dark:text-blue-100 dark:border-blue-800",
};

export const priorityBadgeClass = {
  baixa: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  media: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200",
  alta: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200",
  urgente: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
};

export const statusBadgeClass = {
  aberto: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  pendente: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  em_progresso: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200",
  resolvido: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  fechado: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};
