"use client";

import { Users, Building2, Ticket, Wrench } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { DashboardAnalytics } from "@/components/dashboard/dashboard-analytics";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { faculties } from "@/lib/mock/data";

export default function AdminDashboardPage() {
  const { users, isApiMode } = useAuth();
  const { tickets } = useTickets();
  const activeOperators = users.filter((user) => user.role === "operator" && (user.accountStatus ?? "active") === "active").length;
  const departments = new Set(users.map((user) => user.departmentId).filter(Boolean)).size;

  return (
    <PageShell>
      <section className="dashboard-enter rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Administração da plataforma</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Visão geral do sistema</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Acompanhe a utilização do Support_MS, a estrutura organizacional e a actividade do serviço de TI.</p>
      </section>
      <div className="dashboard-enter dashboard-enter-delay space-y-5">
        <StatsCards stats={[
          { label: "Utilizadores", value: isApiMode ? "—" : users.length, hint: isApiMode ? "Indicador indisponível na API" : "Contas registadas na demonstração", icon: Users, tone: "blue" },
          { label: "Unidades", value: isApiMode ? "—" : faculties.length, hint: "Estrutura institucional", icon: Building2, tone: "violet" },
          { label: "Chamados", value: tickets.length, hint: "Ocorrências carregadas", icon: Ticket, tone: "amber" },
          { label: "Operadores", value: isApiMode ? "—" : activeOperators, hint: "Contas técnicas activas", icon: Wrench, tone: "emerald" },
        ]} />
        <DashboardAnalytics tickets={tickets} isDemo={!isApiMode} />
        {!isApiMode && <p className="text-xs text-muted-foreground">Departamentos com utilizadores associados: {departments}. Os indicadores apresentados pertencem à demonstração local.</p>}
      </div>
    </PageShell>
  );
}
