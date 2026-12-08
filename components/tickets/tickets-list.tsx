"use client";


import { Ticket, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { getDepartment, getFaculty } from "@/lib/mock/data";
import type { Ticket as TicketType, TicketPriority } from "@/lib/types";
import { priorityBadgeClass, statusBadgeClass } from "@/lib/theme/role-colors";
import { cn } from "@/lib/utils";

const statusLabel = {
  aberto: "Aberto",
  pendente: "Pendente",
  em_progresso: "Em progresso",
  resolvido: "Resolvido",
  fechado: "Fechado",
};

const priorityLabel: Record<TicketPriority, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
  urgente: "Urgente",
};

export function TicketsList({
  filter = "mine",
  showPriorityPending,
}: {
  filter?: "mine" | "all";
  showPriorityPending?: boolean;
}) {
  const { user } = useAuth();
  const { tickets: allTickets } = useTickets();
  const tickets = filter === "mine" && user ? allTickets.filter((t) => t.createdByUserId === user.id) : allTickets;

  if (tickets.length === 0) {
    return (
      <p className="text-muted-foreground rounded-xl border border-dashed border-sky-200 p-8 text-center text-sm dark:border-sky-800">
        Nenhum chamado encontrado.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {tickets.map((t) => {
        const fac = getFaculty(t.facultyId);
        const dep = t.departmentName ?? getDepartment(t.departmentId)?.name;
        return (
          <li
            key={t.id}
            className="rounded-xl border border-sky-100 bg-white p-4 shadow-sm dark:border-sky-900 dark:bg-card"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <Ticket className="mt-0.5 size-5 shrink-0 text-sky-600" />
                <div>
                  <p className="font-medium">{t.ticketNumber ?? t.id} · {t.title}</p>
                  <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                    {t.description}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-medium",
                    statusBadgeClass[t.status]
                  )}
                >
                  {statusLabel[t.status]}
                </span>
                {t.priority ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      priorityBadgeClass[t.priority]
                    )}
                  >
                    {priorityLabel[t.priority]}
                  </span>
                ) : (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
                    {showPriorityPending
                      ? "Definir prioridade"
                      : "Aguarda prioridade (Gestor)"}
                  </span>
                )}
              </div>
            </div>
            <p className="text-muted-foreground mt-3 text-xs">
              {fac?.name ?? ""}{fac?.name && dep ? " · " : ""}{dep ?? ""}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
