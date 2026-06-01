"use client";

import { useEffect, useState } from "react";
import { loadTickets, updateTicketPriority } from "@/lib/mock/tickets";
import type { Ticket, TicketPriority } from "@/lib/types";
import { TicketsList } from "@/components/tickets/tickets-list";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { priorityBadgeClass } from "@/lib/theme/role-colors";
import { cn } from "@/lib/utils";
import { DismissibleAlert } from "@/components/ui/dismissible-alert";

const priorities: { value: TicketPriority; label: string }[] = [
  { value: "baixa", label: "Baixa" },
  { value: "media", label: "Média" },
  { value: "alta", label: "Alta" },
  { value: "urgente", label: "Urgente" },
];

export function ManagerTicketsPanel() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setTickets(loadTickets());
  }, []);

  function setPriority(ticketId: string, priority: TicketPriority) {
    updateTicketPriority(ticketId, priority);
    setTickets(loadTickets());
    setMsg("Prioridade actualizada pelo gestor.");
  }

  const pending = tickets.filter((t) => t.priority === null);

  return (
    <div className="space-y-6">
      {msg && (
        <DismissibleAlert message={msg} onDismiss={() => setMsg("")} variant="info" />
      )}

      {pending.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-sky-900 dark:text-sky-100">
            Chamados sem prioridade ({pending.length})
          </h3>
          <p className="text-muted-foreground text-sm">
            Como Gestor do Sistema, defina a prioridade de cada pedido.
          </p>
          <ul className="space-y-3">
            {pending.map((t) => (
              <li
                key={t.id}
                className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900 dark:bg-amber-950/30"
              >
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-muted-foreground text-sm line-clamp-1">
                    {t.description}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="sr-only">Prioridade</Label>
                  <Select
                    onValueChange={(v) => v && setPriority(t.id, v as TicketPriority)}
                  >
                    <SelectTrigger className="w-40 border-sky-200">
                      <SelectValue placeholder="Definir…" />
                    </SelectTrigger>
                    <SelectContent>
                      {priorities.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-xs",
                              priorityBadgeClass[p.value]
                            )}
                          >
                            {p.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="mb-3 font-semibold text-sky-900 dark:text-sky-100">
          Todos os chamados
        </h3>
        <TicketsList filter="all" showPriorityPending />
      </div>
    </div>
  );
}
