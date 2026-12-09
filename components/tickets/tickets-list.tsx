"use client";

import Link from "next/link";
import { ArrowUpRight, CalendarClock, MapPin, Ticket } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { getDepartment, getFaculty } from "@/lib/mock/data";
import type { TicketPriority } from "@/lib/types";
import { priorityBadgeClass, statusBadgeClass } from "@/lib/theme/role-colors";
import { cn } from "@/lib/utils";

const statusLabel = {
  aberto: "Aberto",
  pendente: "Pendente",
  em_progresso: "Em progresso",
  resolvido: "Resolvido",
  fechado: "Encerrado",
};

const priorityLabel: Record<TicketPriority, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
  urgente: "Urgente",
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function TicketsList({
  filter = "mine",
  showPriorityPending,
}: {
  filter?: "mine" | "all";
  showPriorityPending?: boolean;
}) {
  const { user } = useAuth();
  const { tickets: allTickets, isLoading, error } = useTickets();
  const tickets = filter === "mine" && user
    ? allTickets.filter((ticket) => ticket.createdByUserId === user.id)
    : allTickets;

  if (isLoading && allTickets.length === 0) {
    return (
      <div className="space-y-3" aria-label="A carregar ocorrências">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-36 animate-pulse rounded-2xl border bg-card" />
        ))}
      </div>
    );
  }

  if (error && allTickets.length === 0) {
    return (
      <div role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5">
        <p className="font-semibold text-foreground">Não foi possível carregar os chamados.</p>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/70 px-5 py-12 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Ticket className="size-6" />
        </span>
        <h2 className="mt-4 font-semibold text-foreground">Ainda não existem chamados</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          {filter === "mine"
            ? "Quando registar uma ocorrência, poderá acompanhar aqui o estado e as actualizações."
            : "Não há ocorrências que correspondam a esta lista."}
        </p>
        {filter === "mine" && (
          <Link
            href="/requester/new-ticket"
            className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            Registar ocorrência
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p role="status" className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-muted-foreground">
          A apresentar os últimos dados disponíveis. {error}
        </p>
      )}
      {tickets.map((ticket) => {
        const faculty = getFaculty(ticket.facultyId);
        const department = ticket.departmentName ?? getDepartment(ticket.departmentId)?.name;
        const updatedAt = ticket.updatedAt ?? ticket.createdAt;
        return (
          <article
            key={ticket.id}
            className="group min-w-0 rounded-2xl border border-border/80 bg-card p-3.5 shadow-[0_2px_12px_rgba(22,42,60,0.035)] transition-all duration-200 hover:border-primary/30 hover:shadow-[0_10px_26px_rgba(22,42,60,0.07)] sm:p-5"
          >
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="flex min-w-0 gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Ticket className="size-[18px]" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-xs font-semibold tracking-wide text-primary">
                      {ticket.ticketNumber ?? ticket.id}
                    </span>
                    <span className="text-xs text-muted-foreground">·</span>
                    <span className="text-xs text-muted-foreground">{ticket.category ?? "Sem categoria"}</span>
                  </div>
                  <h2 className="mt-1 break-words text-base font-semibold leading-snug text-foreground">
                    {ticket.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {ticket.description}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-1.5 pl-[52px] sm:max-w-48 sm:justify-end sm:pl-0">
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", statusBadgeClass[ticket.status])}>
                  {statusLabel[ticket.status]}
                </span>
                {ticket.priority ? (
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", priorityBadgeClass[ticket.priority])}>
                    {priorityLabel[ticket.priority]}
                  </span>
                ) : (
                  <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                    {showPriorityPending ? "Definir prioridade" : "Por classificar"}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 flex min-w-0 flex-col gap-3 border-t border-border/70 pt-3 sm:mt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                {(faculty?.name || department) && (
                  <span className="max-w-full truncate">{faculty?.acronym ?? faculty?.name}{faculty?.name && department ? " · " : ""}{department}</span>
                )}
                {ticket.location && (
                  <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{ticket.location}</span>
                )}
                <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" />Actualizado {formatDate(updatedAt)}</span>
              </div>
              <Link
                href={`/tickets/details?id=${encodeURIComponent(ticket.id)}`}
                className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-primary/5 hover:text-primary sm:w-auto"
                aria-label={`Ver detalhes do chamado ${ticket.ticketNumber ?? ticket.id}`}
              >
                Ver detalhes <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
