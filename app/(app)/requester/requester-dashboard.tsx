"use client";

import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, Clock, Plus, Ticket, Timer } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { DashboardAnalytics } from "@/components/dashboard/dashboard-analytics";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { getDepartment, getFaculty } from "@/lib/mock/data";

export function RequesterDashboard() {
  const { user, isApiMode } = useAuth();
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
  const recent = [...mine].sort((a, b) => new Date(b.updatedAt ?? b.createdAt).getTime() - new Date(a.updatedAt ?? a.createdAt).getTime()).slice(0, 4);

  return (
    <PageShell>
      <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-primary/[0.08] blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Área do solicitante</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Olá, {user.name.split(" ")[0]}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Acompanhe as suas solicitações de assistência informática ou registe uma nova ocorrência.</p>
          </div>
          <Link href="/requester/new-ticket" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
            <Plus className="size-4" /> Novo chamado
          </Link>
        </div>
      </section>

      <StatsCards
        stats={[
          { label: "Chamados abertos", value: openCount, hint: "Aguardam análise ou atribuição", icon: Ticket, tone: "blue" },
          { label: "Em progresso", value: inProgressCount, hint: "A equipa está a trabalhar", icon: Clock, tone: "amber" },
          { label: "Resolvidos este mês", value: resolvedMonth, hint: "Desde o início do mês", icon: CheckCircle2, tone: "emerald" },
          { label: "Tempo médio de resposta", value: averageResponse, hint: "Com base nos tickets respondidos", icon: Timer, tone: "violet" },
        ]}
      />

      <DashboardAnalytics tickets={mine} isDemo={!isApiMode} title="As minhas ocorrências" description="Acompanhe o histórico e o estado dos seus pedidos de assistência." />

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
        <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div><h3 className="font-semibold">Chamados recentes</h3><p className="mt-1 text-sm text-muted-foreground">Últimas actualizações das suas ocorrências.</p></div>
            <Link href="/requester/tickets" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">Ver todos <ArrowRight className="size-4" /></Link>
          </div>
          {recent.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-border px-4 py-8 text-center">
              <span className="mx-auto flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground"><Ticket className="size-5" /></span>
              <p className="mt-3 text-sm font-medium">Ainda não registou chamados</p>
              <p className="mt-1 text-xs text-muted-foreground">Quando precisar de apoio, pode iniciar um pedido aqui.</p>
              <Link href="/requester/new-ticket" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Registar primeira ocorrência <ArrowRight className="size-4" /></Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-border/70">
              {recent.map((ticket) => (
                <li key={ticket.id} className="py-3 first:pt-0 last:pb-0">
                  <Link href={`/tickets/details?id=${encodeURIComponent(ticket.id)}`} className="group flex items-center justify-between gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                    <span className="min-w-0"><span className="block text-xs font-semibold text-primary">{ticket.ticketNumber ?? ticket.id}</span><span className="mt-1 block truncate text-sm font-medium text-foreground group-hover:text-primary">{ticket.title}</span><span className="mt-1 block text-xs text-muted-foreground">{new Date(ticket.updatedAt ?? ticket.createdAt).toLocaleDateString("pt-PT")}</span></span>
                    <span className="flex shrink-0 items-center gap-2"><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">{ticket.status === "em_progresso" ? "Em progresso" : ticket.status === "resolvido" ? "Resolvido" : ticket.status === "fechado" ? "Encerrado" : ticket.status === "pendente" ? "Pendente" : "Aberto"}</span><ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Building2 className="size-[18px]" /></span><h3 className="font-semibold">A sua unidade</h3></div>
          <dl className="mt-5 space-y-4">
            <div><dt className="text-xs font-medium text-muted-foreground">Departamento</dt><dd className="mt-1 text-sm font-medium text-foreground">{dept?.name ?? "Não associado"}</dd></div>
            <div><dt className="text-xs font-medium text-muted-foreground">Faculdade / unidade</dt><dd className="mt-1 text-sm font-medium text-foreground">{fac?.name ?? "Não associada"} {fac?.acronym ? `(${fac.acronym})` : ""}</dd></div>
          </dl>
          <div className="mt-5 rounded-xl bg-muted/60 p-3"><p className="text-xs leading-relaxed text-muted-foreground">Mantenha a localização e a descrição do problema actualizadas para ajudar a equipa de TI a responder com maior precisão.</p></div>
        </aside>
      </section>
    </PageShell>
  );
}
