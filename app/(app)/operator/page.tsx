"use client";

import { Ticket, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";

export default function OperatorDashboardPage() {
  return (
    <PageShell>
      <StatsCards
        stats={[
          { label: "Atribuídos", value: 7, icon: Ticket, tone: "blue" },
          { label: "Pendentes", value: 3, icon: Clock, tone: "amber" },
          { label: "Urgentes", value: 1, icon: AlertTriangle, tone: "amber" },
          { label: "Hoje resolvidos", value: 4, icon: CheckCircle2, tone: "emerald" },
        ]}
      />
    </PageShell>
  );
}
