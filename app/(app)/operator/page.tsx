"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, AlertTriangle, CheckCircle2, Clock, Ticket } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { DashboardAnalytics } from "@/components/dashboard/dashboard-analytics";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";

export default function OperatorDashboardPage() {
  const { user, isApiMode } = useAuth();
  const { tickets } = useTickets();
  const assigned = useMemo(
    () => tickets.filter((ticket) => ticket.assignedToUserId === user?.id),
    [tickets, user?.id],
  );
  const activeAssigned = assigned.filter((ticket) => ticket.status !== "resolvido" && ticket.status !== "fechado");
  const today = new Date().toDateString();
  const resolvedToday = assigned.filter(
    (ticket) => (ticket.status === "resolvido" || ticket.status === "fechado") &&
      new Date(ticket.updatedAt ?? ticket.createdAt).toDateString() === today,
  ).length;
  const urgent = activeAssigned.filter((ticket) => ticket.priority === "urgente");
  const recent = [...activeAssigned].sort((a, b) => {
    const priority = (value: string | null) => value === "urgente" ? 0 : value === "alta" ? 1 : 2;
    return priority(a.priority) - priority(b.priority) || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  }).slice(0, 5);

  return (
    <PageShell>
      <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-primary/[0.08] blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Área técnica</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Olá, {user?.name.split(" ")[0] ?? "técnico"}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Organize as intervenções atribuídas, dê prioridade às ocorrências críticas e mantenha o histórico técnico actualizado.</p>
          </div>
          <Link href="/operator/tickets" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">Ver os meus tickets <ArrowRight className="size-4" /></Link>
        </div>
      </section>
      <StatsCards stats={[
        { label: "Atribuídos activos", value: activeAssigned.length, hint: "Na sua fila de trabalho", icon: Ticket, tone: "blue" },
        { label: "Pendentes", value: assigned.filter((ticket) => ticket.status === "pendente").length, hint: "Aguardam intervenção", icon: Clock, tone: "amber" },
        { label: "Críticos", value: urgent.length, hint: "Prioridade urgente", icon: AlertTriangle, tone: "amber" },
        { label: "Resolvidos hoje", value: resolvedToday, hint: "Trabalho concluído", icon: CheckCircle2, tone: "emerald" },
      ]} />
      <DashboardAnalytics tickets={assigned} isDemo={!isApiMode} title="A minha actividade técnica" description="Distribuição das ocorrências atribuídas e evolução do trabalho." />
      <section className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold">Próximas intervenções</h3><p className="mt-1 text-sm text-muted-foreground">Ocorrências activas ordenadas por prioridade.</p></div><Link href="/operator/tickets" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">Ver fila <ArrowRight className="size-4" /></Link></div>
        {recent.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-border px-4 py-8 text-center"><span className="mx-auto flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground"><CheckCircle2 className="size-5" /></span><p className="mt-3 text-sm font-medium">Sem intervenções pendentes</p><p className="mt-1 text-xs text-muted-foreground">Quando lhe forem atribuídos novos tickets, aparecerão aqui.</p></div>
        ) : (
          <ul className="mt-4 divide-y divide-border/70">{recent.map((ticket) => <li key={ticket.id} className="py-3 first:pt-0 last:pb-0"><Link href={`/tickets/details?id=${encodeURIComponent(ticket.id)}`} className="group flex items-center justify-between gap-3"><span className="min-w-0"><span className="block text-xs font-semibold text-primary">{ticket.ticketNumber ?? ticket.id} · {ticket.priority === "urgente" ? "Urgente" : ticket.priority === "alta" ? "Alta" : ticket.priority === "media" ? "Média" : "Baixa"}</span><span className="mt-1 block truncate text-sm font-medium group-hover:text-primary">{ticket.title}</span></span><ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" /></Link></li>)}</ul>
        )}
      </section>
    </PageShell>
  );
}
