"use client";

import { useMemo } from "react";
import type { Ticket, TicketStatus } from "@/lib/types";
import { Activity, BarChart3, CircleDot } from "lucide-react";

const statusMeta: { key: TicketStatus; label: string; color: string }[] = [
  { key: "aberto", label: "Abertos", color: "bg-sky-500" },
  { key: "pendente", label: "Pendentes", color: "bg-amber-500" },
  { key: "em_progresso", label: "Em atendimento", color: "bg-violet-500" },
  { key: "resolvido", label: "Resolvidos", color: "bg-emerald-500" },
  { key: "fechado", label: "Encerrados", color: "bg-slate-400" },
];

const priorityMeta = [
  { key: "urgente", label: "Urgente", color: "bg-rose-500" },
  { key: "alta", label: "Alta", color: "bg-orange-500" },
  { key: "media", label: "Média", color: "bg-amber-500" },
  { key: "baixa", label: "Baixa", color: "bg-emerald-500" },
] as const;

function Panel({ title, subtitle, icon, children }: { title: string; subtitle: string; icon: React.ReactNode; children: React.ReactNode }) {
  return <section className="dashboard-panel rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
    <div className="flex items-start gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</span><div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-xs text-muted-foreground">{subtitle}</p></div></div>
    {children}
  </section>;
}

export function DashboardAnalytics({ tickets, isDemo }: { tickets: Ticket[]; isDemo: boolean }) {
  const statuses = useMemo(() => statusMeta.map((item) => ({ ...item, count: tickets.filter((ticket) => ticket.status === item.key).length })), [tickets]);
  const priorities = useMemo(() => priorityMeta.map((item) => ({ ...item, count: tickets.filter((ticket) => ticket.priority === item.key && !["resolvido", "fechado"].includes(ticket.status)).length })), [tickets]);
  const monthly = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
      return {
        label: new Intl.DateTimeFormat("pt-PT", { month: "short" }).format(date).replace(".", ""),
        total: tickets.filter((ticket) => { const created = new Date(ticket.createdAt); return created >= date && created < next; }).length,
      };
    });
  }, [tickets]);
  const maxMonthly = Math.max(1, ...monthly.map((item) => item.total));
  const maxStatus = Math.max(1, ...statuses.map((item) => item.count));
  const maxPriority = Math.max(1, ...priorities.map((item) => item.count));
  const points = monthly.map((item, index) => {
    const x = 18 + index * 64;
    const y = 104 - (item.total / maxMonthly) * 78;
    return `${x},${y}`;
  }).join(" ");
  const totalOpen = tickets.filter((ticket) => !["resolvido", "fechado"].includes(ticket.status)).length;

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="text-base font-semibold tracking-tight">Indicadores operacionais</h3><p className="mt-1 text-sm text-muted-foreground">Leitura rápida do volume e estado das ocorrências.</p></div>
      <span className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-[11px] font-medium text-muted-foreground"><span className={`size-1.5 rounded-full ${isDemo ? "bg-amber-500" : "bg-emerald-500"}`} />{isDemo ? "Dados de demonstração" : "Dados da API"}</span>
    </div>
    <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
      <Panel title="Evolução de ocorrências" subtitle="Tickets criados nos últimos seis meses" icon={<Activity className="size-4" />}>
        {tickets.length === 0 ? <EmptyChart /> : <div className="mt-5">
          <div className="mb-2 flex items-end justify-between"><p className="text-3xl font-semibold tabular-nums">{tickets.length}</p><p className="text-xs text-muted-foreground">Total no conjunto carregado</p></div>
          <svg viewBox="0 0 360 126" role="img" aria-label="Gráfico de evolução mensal de tickets" className="h-36 w-full overflow-visible">
            {[26, 65, 104].map((y) => <line key={y} x1="12" x2="348" y1={y} y2={y} stroke="currentColor" opacity=".10" strokeDasharray="4 5" />)}
            <polygon points={`18,104 ${points} 338,104`} fill="currentColor" opacity=".07" />
            <polyline points={points} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {monthly.map((item, index) => <g key={item.label}><circle cx={18 + index * 64} cy={104 - (item.total / maxMonthly) * 78} r="4" fill="var(--primary)" stroke="var(--card)" strokeWidth="2" /><text x={18 + index * 64} y="122" textAnchor="middle" fill="currentColor" opacity=".6" fontSize="9">{item.label}</text></g>)}
          </svg>
        </div>}
      </Panel>
      <Panel title="Distribuição por estado" subtitle="Onde estão as solicitações" icon={<CircleDot className="size-4" />}>
        {tickets.length === 0 ? <EmptyChart /> : <div className="mt-5 space-y-4">{statuses.map((item) => <div key={item.key}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="text-muted-foreground">{item.label}</span><span className="font-semibold tabular-nums">{item.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-[width] duration-700 ease-out ${item.color}`} style={{ width: `${(item.count / maxStatus) * 100}%` }} /></div></div>)}</div>}
        <div className="mt-5 rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Ocorrências activas</p><p className="mt-1 text-2xl font-semibold tabular-nums">{totalOpen}</p></div>
      </Panel>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Prioridades em aberto" subtitle="Foco para a equipa de suporte" icon={<BarChart3 className="size-4" />}>
        {tickets.length === 0 ? <EmptyChart /> : <div className="mt-5 space-y-4">{priorities.map((item) => <div key={item.key}><div className="mb-1.5 flex items-center justify-between text-xs"><span className="text-muted-foreground">{item.label}</span><span className="font-semibold tabular-nums">{item.count}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-[width] duration-700 ease-out ${item.color}`} style={{ width: `${(item.count / maxPriority) * 100}%` }} /></div></div>)}</div>}
      </Panel>
      <Panel title="Resumo da operação" subtitle="Leitura do estado actual" icon={<Activity className="size-4" />}>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Total de tickets</p><p className="mt-1 text-2xl font-semibold tabular-nums">{tickets.length}</p></div>
          <div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Activos</p><p className="mt-1 text-2xl font-semibold tabular-nums">{totalOpen}</p></div>
          <div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Resolvidos</p><p className="mt-1 text-2xl font-semibold tabular-nums">{statuses.find((item) => item.key === "resolvido")?.count ?? 0}</p></div>
          <div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Encerrados</p><p className="mt-1 text-2xl font-semibold tabular-nums">{statuses.find((item) => item.key === "fechado")?.count ?? 0}</p></div>
        </div>
      </Panel>
    </div>
  </div>;
}

function EmptyChart() {
  return <div className="mt-5 flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 text-center"><BarChart3 className="size-6 text-muted-foreground/60" /><p className="mt-2 text-sm font-medium">Ainda sem dados suficientes</p><p className="mt-1 text-xs text-muted-foreground">Os gráficos serão preenchidos quando existirem ocorrências.</p></div>;
}
