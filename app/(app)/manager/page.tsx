"use client";

import { useEffect, useState } from "react";
import { Users, AlertTriangle, ClipboardList, UserCheck } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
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
      <StatsCards
        stats={[
          { label: "Por atribuir", value: unassigned, icon: ClipboardList, tone: "amber" },
          { label: "Em curso", value: inProgress, icon: UserCheck, tone: "blue" },
          { label: "SLA em risco", value: slaAtRisk ?? (isApiMode ? "—" : 2), icon: AlertTriangle, tone: "amber" },
          { label: "Equipa activa", value: teamCount ?? "—", icon: Users, tone: "emerald" },
        ]}
      />
    </PageShell>
  );
}
