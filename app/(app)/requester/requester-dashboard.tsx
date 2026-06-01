"use client";

import { Clock, CheckCircle2, Ticket, Timer, Building2 } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { useAuth } from "@/components/providers/auth-provider";
import { getDepartment, getFaculty } from "@/lib/mock/data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RequesterDashboard() {
  const { user } = useAuth();
  if (!user) return null;

  const dept = getDepartment(user.departmentId);
  const fac = getFaculty(user.facultyId);

  return (
    <PageShell>
      <StatsCards
        stats={[
          {
            label: "Chamados abertos",
            value: 2,
            hint: "Aguardam resposta",
            icon: Ticket,
            tone: "blue",
          },
          {
            label: "Em progresso",
            value: 1,
            icon: Clock,
            tone: "amber",
          },
          {
            label: "Resolvidos (mês)",
            value: 8,
            icon: CheckCircle2,
            tone: "emerald",
          },
          {
            label: "Tempo médio",
            value: "4h",
            hint: "Últimos 30 dias",
            icon: Timer,
            tone: "violet",
          },
        ]}
      />
      <Card className="mt-4 border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="text-primary size-5" />
            A sua unidade
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">Departamento: </span>
            <span className="text-foreground font-medium">{dept?.name}</span>
          </p>
          <p>
            <span className="text-muted-foreground">Faculdade: </span>
            <span className="text-foreground font-medium">
              {fac?.name} ({fac?.acronym})
            </span>
          </p>
        </CardContent>
      </Card>
    </PageShell>
  );
}
