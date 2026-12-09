"use client";

import { useEffect, useState } from "react";
import { Users, Building2, Ticket, Wrench } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { DashboardAnalytics } from "@/components/dashboard/dashboard-analytics";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { faculties } from "@/lib/mock/data";
import { apiRequest } from "@/lib/api/client";

type AdminUserSummary = {
  id: string;
  role: string;
  accountStatus: string;
  department?: { id: string; organizationalUnit?: { id: string } | null } | null;
};

export default function AdminDashboardPage() {
  const { users, isApiMode, user } = useAuth();
  const { tickets } = useTickets();
  const [apiUsers, setApiUsers] = useState<AdminUserSummary[] | null>(null);

  useEffect(() => {
    if (!isApiMode || !user) return;
    let active = true;
    apiRequest<AdminUserSummary[]>("/api/v1/users")
      .then((rows) => { if (active) setApiUsers(rows); })
      .catch(() => { if (active) setApiUsers(null); });
    return () => { active = false; };
  }, [isApiMode, user]);

  const demoOperators = users.filter((item) => item.role === "operator" && (item.accountStatus ?? "active") === "active").length;
  const operatorCount = isApiMode ? apiUsers?.filter((item) => item.role === "operator" && item.accountStatus === "active").length ?? "—" : demoOperators;
  const userCount = isApiMode ? apiUsers?.length ?? "—" : users.length;
  const unitCount = isApiMode
    ? apiUsers ? new Set(apiUsers.map((item) => item.department?.organizationalUnit?.id).filter(Boolean)).size : "—"
    : faculties.length;

  return (
    <PageShell>
      <section className="dashboard-enter rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Administração da plataforma</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Visão geral do sistema</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Acompanhe a utilização do Support_MS, a estrutura organizacional e a actividade do serviço de TI.</p>
      </section>
      <div className="dashboard-enter dashboard-enter-delay space-y-5">
        <StatsCards stats={[
          { label: "Utilizadores", value: userCount, hint: isApiMode ? "Contas devolvidas pela API" : "Contas da demonstração", icon: Users, tone: "blue" },
          { label: "Unidades", value: unitCount, hint: isApiMode ? "Unidades com utilizadores associados" : "Unidades de demonstração", icon: Building2, tone: "violet" },
          { label: "Chamados", value: tickets.length, hint: "Ocorrências carregadas", icon: Ticket, tone: "amber" },
          { label: "Operadores activos", value: operatorCount, hint: "Contas técnicas activas", icon: Wrench, tone: "emerald" },
        ]} />
        <DashboardAnalytics tickets={tickets} isDemo={!isApiMode} />
      </div>
    </PageShell>
  );
}
