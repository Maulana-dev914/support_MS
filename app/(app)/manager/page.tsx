"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, AlertTriangle, ClipboardList, UserCheck, Users } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { DashboardAnalytics } from "@/components/dashboard/dashboard-analytics";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { apiRequest } from "@/lib/api/client";

export default function ManagerDashboardPage() {
  const { user, users, isApiMode } = useAuth();
  const { tickets } = useTickets();
  const [slaAtRisk, setSlaAtRisk] = useState<number | null>(null);
  const [activeOperators, setActiveOperators] = useState<number | null>(null);

  useEffect(() => {
    if (!isApiMode || !user) return;
    let active = true;
    Promise.all([
      apiRequest<{ totals?: { slaAtRisk?: number } }>("/api/v1/reports/summary"),
      apiRequest<Array<{ role: string; accountStatus: string }>>("/api/v1/users"),
    ]).then(([summary, rows]) => {
      if (!active) return;
      setSlaAtRisk(summary.totals?.slaAtRisk ?? 0);
      setActiveOperators(rows.filter((row) => row.role === "operator" && row.accountStatus === "active").length);
    }).catch(() => {
      if (active) { setSlaAtRisk(null); setActiveOperators(null); }
    });
    return () => { active = false; };
  }, [isApiMode, user]);

  const activeTickets = tickets.filter((ticket) => !["resolvido", "fechado"].includes(ticket.status));
  const unassigned = activeTickets.filter((ticket) => !ticket.assignedToUserId).length;
  const inProgress = tickets.filter((ticket) => ticket.status === "em_progresso").length;
  const teamCount = isApiMode ? activeOperators : users.filter((item) => item.role === "operator" && (item.accountStatus ?? "active") === "active").length;

  return (
    <PageShell>
      <section className="dashboard-enter relative overflow-hidden rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-primary/[0.08] blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Centro de operações · TI</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Painel de gestão</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Acompanhe a fila de ocorrências, distribua o trabalho e antecipe situações que possam comprometer os níveis de serviço.</p>
          </div>
          <Link href="/manager/tickets" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary/90">Abrir chamados <ArrowRight className="size-4" /></Link>
        </div>
      </section>
      <div className="dashboard-enter dashboard-enter-delay space-y-5">
        <StatsCards stats={[
          { label: "Por atribuir", value: unassigned, hint: "Aguardam distribuição", icon: ClipboardList, tone: "amber" },
          { label: "Em curso", value: inProgress, hint: "Em atendimento técnico", icon: UserCheck, tone: "blue" },
          { label: "SLA em risco", value: slaAtRisk ?? (isApiMode ? "—" : 2), hint: isApiMode && slaAtRisk === null ? "Sem dados da API" : "Requerem atenção", icon: AlertTriangle, tone: "amber" },
          { label: "Equipa activa", value: teamCount ?? "—", hint: "Operadores disponíveis", icon: Users, tone: "emerald" },
        ]} />
        <DashboardAnalytics tickets={tickets} isDemo={!isApiMode} />
        <section className="grid gap-4 sm:grid-cols-2">
          <Link href="/manager/assignments" className="group flex items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
            <span><span className="block text-sm font-semibold">Gerir atribuições</span><span className="mt-1 block text-sm text-muted-foreground">Distribua chamados pela equipa técnica.</span></span>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" /></span>
          </Link>
          <Link href="/manager/reports" className="group flex items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
            <span><span className="block text-sm font-semibold">Consultar relatórios</span><span className="mt-1 block text-sm text-muted-foreground">Analise o desempenho e a evolução do suporte.</span></span>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" /></span>
          </Link>
        </section>
      </div>
    </PageShell>
  );
}
