"use client";

import { Users, AlertTriangle, ClipboardList, UserCheck } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";

export default function ManagerDashboardPage() {
  return (
    <PageShell>
      <StatsCards
        stats={[
          {
            label: "Por aprovar",
            value: 5,
            icon: ClipboardList,
            tone: "amber",
          },
          {
            label: "Em curso",
            value: 12,
            icon: UserCheck,
            tone: "blue",
          },
          {
            label: "SLA em risco",
            value: 2,
            icon: AlertTriangle,
            tone: "amber",
          },
          {
            label: "Equipa activa",
            value: 6,
            icon: Users,
            tone: "emerald",
          },
        ]}
      />
    </PageShell>
  );
}
