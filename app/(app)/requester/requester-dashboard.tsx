"use client";

import { Clock, CheckCircle2, Ticket, Timer, Building2 } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { getDepartment, getFaculty } from "@/lib/mock/data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RequesterDashboard() {
  const { user } = useAuth();
  const { tickets } = useTickets();
  if (!user) return null;

  const mine = tickets.filter((ticket) => ticket.createdByUserId === user.id);
  const openCount = mine.filter((ticket) => ticket.status === "aberto" || ticket.status === "pendente").length;
  const inProgressCount = mine.filter((ticket) => ticket.status === "em_progresso").length;
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const resolvedMonth = mine.filter((ticket) => ticket.resolvedAt && new Date(ticket.resolvedAt) >= monthStart).length;
  const responseTimes = mine.filter((ticket) => ticket.firstResponseAt).map((ticket) => (new Date(ticket.firstResponseAt!).getTime() - new Date(ticket.createdAt).getTime()) / 3600000).filter((hours) => hours >= 0);
  const averageResponse = responseTimes.length ? (responseTimes.reduce((sum, hours) => sum + hours, 0) / responseTimes.length).toFixed(1) + "h" : "—";
  const dept = user.departmentName ? { name: user.departmentName } : getDepartment(user.departmentId);
  const fac = user.facultyName ? { name: user.facultyName, acronym: user.facultyAcronym } : getFaculty(user.facultyId);

  return (
    <PageShell>
      <StatsCards
        stats={[
          {
            label: "Chamados abertos",
            value: openCount,
            hint: "Aguardam resposta",
            icon: Ticket,
            tone: "blue",
          },
          {
            label: "Em progresso",
            value: inProgressCount,
            icon: Clock,
            tone: "amber",
          },
          {
            label: "Resolvidos (mês)",
            value: resolvedMonth,
            icon: CheckCircle2,
            tone: "emerald",
          },
          {
            label: "Tempo médio",
            value: averageResponse,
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
            <span className="text-foreground font-medium">{dept?.name ?? "Não associado"}</span>
          </p>
          <p>
            <span className="text-muted-foreground">Faculdade: </span>
            <span className="text-foreground font-medium">
              {fac?.name ?? "Não associada"} {fac?.acronym ? "("+fac.acronym+")" : ""}
            </span>
          </p>
        </CardContent>
      </Card>
    </PageShell>
  );
}
