"use client";

import { useEffect, useMemo, useState } from "react";
import { Ticket, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { useAuth } from "@/components/providers/auth-provider";
import { loadTickets } from "@/lib/mock/tickets";
import type { Ticket as TicketType } from "@/lib/types";

export default function OperatorDashboardPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<TicketType[]>([]);
  useEffect(() => { setTickets(loadTickets()); }, []);
  const assigned = useMemo(
    () => tickets.filter((ticket) => ticket.assignedToUserId === user?.id),
    [tickets, user?.id],
  );
  const today = new Date().toDateString();
  const resolvedToday = assigned.filter(
    (ticket) => (ticket.status === "resolvido" || ticket.status === "fechado") &&
      new Date(ticket.updatedAt ?? ticket.createdAt).toDateString() === today,
  ).length;

  return (
    <PageShell>
      <div className="mb-5">
        <h2 className="text-xl font-semibold">Painel do técnico</h2>
        <p className="mt-1 text-sm text-muted-foreground">Resumo das ocorrências atribuídas à sua conta.</p>
      </div>
      <StatsCards stats={[
        { label: "Atribuídos activos", value: assigned.filter(t => t.status !== "resolvido" && t.status !== "fechado").length, icon: Ticket, tone: "blue" },
        { label: "Pendentes", value: assigned.filter(t => t.status === "pendente").length, icon: Clock, tone: "amber" },
        { label: "Críticos", value: assigned.filter(t => t.priority === "urgente" && t.status !== "resolvido" && t.status !== "fechado").length, icon: AlertTriangle, tone: "amber" },
        { label: "Resolvidos hoje", value: resolvedToday, icon: CheckCircle2, tone: "emerald" },
      ]} />
    </PageShell>
  );
}
