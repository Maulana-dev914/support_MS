"use client";

import { useMemo } from "react";
import { Activity, Building2, CheckCircle2, Clock3, Headset, Ticket as TicketIcon, Users } from "lucide-react";
import type { Ticket, TicketStatus } from "@/lib/types";

const statusItems: { key: TicketStatus; label: string; color: string; stroke: string }[] = [
  { key: "aberto", label: "Abertos", color: "bg-sky-500", stroke: "#0ea5e9" },
  { key: "pendente", label: "Pendentes", color: "bg-amber-500", stroke: "#f59e0b" },
  { key: "em_progresso", label: "Em atendimento", color: "bg-violet-500", stroke: "#8b5cf6" },
  { key: "resolvido", label: "Resolvidos", color: "bg-emerald-500", stroke: "#10b981" },
  { key: "fechado", label: "Encerrados", color: "bg-slate-400", stroke: "#94a3b8" },
];

function Metric({ label, value, note, icon: Icon, tone }: { label: string; value: number | string; note: string; icon: typeof TicketIcon; tone: string }) {
  return <article className="min-w-0 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_2px_12px_rgba(22,42,60,0.035)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_10px_28px_rgba(22,42,60,0.08)] sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{note}</p></div>
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="size-[18px]" /></span>
    </div>
  </article>;
}

function Panel({ title, subtitle, children, className = "" }: { title: string; subtitle: string; children: React.ReactNode; className?: string }) {
  return <section className={`dashboard-panel min-w-0 rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5 ${className}`}>
    <div className="mb-4"><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-xs text-muted-foreground">{subtitle}</p></div>
    {children}
  </section>;
}

export function AdminDashboardOverview({ tickets, isDemo, userCount, operatorCount, unitCount }: { tickets: Ticket[]; isDemo: boolean; userCount: number | string; operatorCount: number | string; unitCount: number | string }) {
  const totals = useMemo(() => statusItems.map((item) => ({ ...item, count: tickets.filter((ticket) => ticket.status === item.key).length })), [tickets]);
  const total = tickets.length;
  const waiting = tickets.filter((ticket) => ticket.status === "aberto" || ticket.status === "pendente").length;
  const working = tickets.filter((ticket) => ticket.status === "em_progresso").length;
  const resolved = tickets.filter((ticket) => ticket.status === "resolvido" || ticket.status === "fechado").length;
  const departments = useMemo(() => {
    const counts = new Map<string, number>();
    tickets.forEach((ticket) => {
      const name = ticket.departmentName?.trim() || ticket.departmentId || "Não identificado";
      counts.set(name, (counts.get(name) ?? 0) + 1);
    });
    return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 6);
  }, [tickets]);
  const monthly = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (5 - index));
    const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return { label: new Intl.DateTimeFormat("pt-PT", { month: "short" }).format(date).replace(".", ""), count: tickets.filter((ticket) => { const created = new Date(ticket.createdAt); return created >= date && created < next; }).length };
  }), [tickets]);
  const maxMonth = Math.max(1, ...monthly.map((item) => item.count));
  const maxDept = Math.max(1, ...departments.map((item) => item.count));
  const circumference = 2 * Math.PI * 42;
  let offset = 0;

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Painel de controlo</h2><p className="mt-1 text-sm text-muted-foreground">Resumo operacional do serviço de suporte informático.</p></div>
      <span className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-[11px] font-medium text-muted-foreground"><span className={`size-1.5 rounded-full ${isDemo ? "bg-amber-500" : "bg-emerald-500"}`} />{isDemo ? "Dados de demonstração" : "Dados da API"}</span>
    </div>

    <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:gap-3 2xl:grid-cols-4">
      <Metric label="Total de chamados" value={total} note="Ocorrências registadas" icon={TicketIcon} tone="bg-sky-500/10 text-sky-600 dark:text-sky-300" />
      <Metric label="Por atender" value={waiting} note="Abertos e pendentes" icon={Clock3} tone="bg-amber-500/10 text-amber-600 dark:text-amber-300" />
      <Metric label="Em atendimento" value={working} note="Com a equipa técnica" icon={Headset} tone="bg-violet-500/10 text-violet-600 dark:text-violet-300" />
      <Metric label="Resolvidos/encerrados" value={resolved} note="Concluídos" icon={CheckCircle2} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" />
    </div>

    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)]">
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <Panel title="Distribuição dos chamados" subtitle="Estado actual das ocorrências">
          {total === 0 ? <EmptyState /> : <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
            <div className="relative size-36 shrink-0 sm:size-40">
              <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label="Gráfico circular de chamados por estado">
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" opacity=".08" strokeWidth="12" />
                {totals.map((item) => { const length = total ? (item.count / total) * circumference : 0; const current = offset; offset += length; return <circle key={item.key} cx="50" cy="50" r="42" fill="none" stroke={item.stroke} strokeWidth="12" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-current} />; })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-semibold tabular-nums">{total}</span><span className="text-[10px] text-muted-foreground">chamados</span></div>
            </div>
            <div className="w-full space-y-3">{totals.map((item) => <div key={item.key} className="flex items-center justify-between gap-3 text-xs"><span className="flex min-w-0 items-center gap-2 text-muted-foreground"><span className={`size-2.5 shrink-0 rounded-full ${item.color}`} />{item.label}</span><span className="font-semibold tabular-nums">{item.count}</span></div>)}</div>
          </div>}
        </Panel>
        <Panel title="Estrutura organizacional" subtitle="Dimensão da organização e da equipa">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <div className="rounded-xl bg-muted/60 p-3"><Users className="size-4 text-primary" /><p className="mt-3 text-2xl font-semibold tabular-nums">{userCount}</p><p className="mt-1 text-xs text-muted-foreground">Utilizadores</p></div>
            <div className="rounded-xl bg-muted/60 p-3"><Headset className="size-4 text-primary" /><p className="mt-3 text-2xl font-semibold tabular-nums">{operatorCount}</p><p className="mt-1 text-xs text-muted-foreground">Operadores activos</p></div>
            <div className="col-span-2 flex items-center justify-between rounded-xl border border-border/70 p-3"><span className="flex items-center gap-2 text-xs text-muted-foreground"><Building2 className="size-4" />Unidades organizacionais</span><strong className="text-lg tabular-nums">{unitCount}</strong></div>
          </div>
        </Panel>
      </div>
      <Panel title="Departamentos com mais chamados" subtitle="Volume de ocorrências por departamento">
        {departments.length === 0 ? <EmptyState /> : <div className="space-y-4">{departments.map((item) => <div key={item.name}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate text-muted-foreground" title={item.name}>{item.name}</span><strong className="tabular-nums">{item.count}</strong></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary/80 transition-[width] duration-500" style={{ width: `${(item.count / maxDept) * 100}%` }} /></div></div>)}</div>}
      </Panel>
    </div>

    <Panel title="Evolução de chamados" subtitle="Quantidade de ocorrências registadas nos últimos seis meses">
      {total === 0 ? <EmptyState /> : <div className="mt-2">
        <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"><Activity className="size-4 text-primary" />Tendência mensal de registos</div>
        <div className="grid grid-cols-3 items-end gap-3 sm:grid-cols-6 sm:gap-4">{monthly.map((item) => <div key={item.label} className="flex min-w-0 flex-col items-center gap-2"><span className="text-xs font-semibold tabular-nums">{item.count}</span><div className="flex h-28 w-full items-end overflow-hidden rounded-t-lg bg-muted/60"><div className="w-full rounded-t-lg bg-primary/75 transition-[height] duration-500" style={{ height: `${Math.max(item.count ? 8 : 2, (item.count / maxMonth) * 100)}%` }} /></div><span className="text-[10px] capitalize text-muted-foreground">{item.label}</span></div>)}</div>
      </div>}
    </Panel>
  </div>;
}

function EmptyState() {
  return <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 text-center"><Activity className="size-6 text-muted-foreground/60" /><p className="mt-2 text-sm font-medium">Ainda sem dados suficientes</p><p className="mt-1 text-xs text-muted-foreground">Os indicadores serão preenchidos quando existirem ocorrências.</p></div>;
}
