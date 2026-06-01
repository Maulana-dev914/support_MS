"use client";

import { Users, Building2, Ticket, Wrench } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";

export default function AdminDashboardPage() {
  return (
    <PageShell>
      <StatsCards
        stats={[
          { label: "Utilizadores", value: 128, icon: Users, tone: "blue" },
          { label: "Faculdades", value: 10, icon: Building2, tone: "violet" },
          { label: "Chamados (mês)", value: 342, icon: Ticket, tone: "amber" },
          { label: "Operadores", value: 18, icon: Wrench, tone: "emerald" },
        ]}
      />
    </PageShell>
  );
}
