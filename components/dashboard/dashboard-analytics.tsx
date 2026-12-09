"use client";

import { useMemo, useState } from "react";
import type { Ticket, TicketStatus } from "@/lib/types";
import { Activity, BarChart3, Building2, CircleDot } from "lucide-react";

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
  return <section className="dashboard-panel min-w-0 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_2px_12px_rgba(22,42,60,0.035)] sm:p-5">
    <div className="flex items-start gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</span><div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-xs text-muted-foreground">{subtitle}</p></div></div>
    {children}
  </section>;
}

export function DashboardAnalytics({ tickets, isDemo, title = "Indicadores operacionais", description = "Leitura rápida do volume e estado das ocorrências." }: { tickets: Ticket[]; isDemo: boolean; title?: string; description?: string }) {
  const [period, setPeriod] = useState<3 | 6 | 12>(6);
  const statuses = useMemo(() => statusMeta.map((item) => ({ ...item, count: tickets.filter((ticket) => ticket.status === item.key).length })), [tickets]);
  const priorities = useMemo(() => priorityMeta.map((item) => ({ ...item, count: tickets.filter((ticket) => ticket.priority === item.key && !["resolvido", "fechado"].includes(ticket.status)).length })), [tickets]);
  const monthly = useMemo(() => {
    const now = new Date();
    return Array.from({ length: period }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (period - 1 - index), 1);
      const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: new Intl.DateTimeFormat("pt-PT", { month: "short", ...(period === 12 ? { year: "2-digit" as const } : {}) }).format(date).replace(".", ""),
        total: tickets.filter((ticket) => { const created = new Date(ticket.createdAt); return created >= date && created < next; }).length,
      };
    });
  }, [tickets, period]);
  const departments = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ticket of tickets) {
      const name = ticket.departmentName?.trim() || ticket.departmentId || "Não identificado";
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [tickets]);
  const periodTotal = monthly.reduce((sum, item) => sum + item.total, 0);
  const maxMonthly = Math.max(1, ...monthly.map((item) => item.total));
  const maxStatus = Math.max(1, ...statuses.map((item) => item.count));
  const maxPriority = Math.max(1, ...priorities.map((item) => item.count));
  const maxDepartment = Math.max(1, ...departments.map((item) => item.count));
  const points = monthly.map((item, index) => {
    const x = 18 + index * (324 / Math.max(1, period - 1));
    const y = 104 - (item.total / maxMonthly) * 78;
    return `${x},${y}`;
  }).join(" ");
  const totalOpen = tickets.filter((ticket) => !["resolvido", "fechado"].includes(ticket.status)).length;

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0"><h3 className="text-base font-semibold tracking-tight sm:text-lg">{title}</h3><p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p></div>
      <span className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-[11px] font-medium text-muted-foreground"><span className={`size-1.5 rounded-full ${isDemo ? "bg-amber-500" : "bg-emerald-500"}`} />{isDemo ? "Dados de demonstração" : "Dados da API"}</span>
    </div>
    <div className="grid min-w-0 gap-3 sm:gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,1fr)]">
      <Panel title="Evolução de ocorrências" subtitle={`Tickets criados nos últimos ${period} meses`} icon={<Activity className="size-4" />}>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{periodTotal}</p><p className="text-xs text-muted-foreground">Criados no período seleccionado</p></div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">Período
            <select value={period} onChange={(event) => setPeriod(Number(event.target.value) as 3 | 6 | 12)} aria-label="Período do gráfico" className="h-9 rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/30">
              <option value={3}>3 meses</option><option value={6}>6 meses</option><option value={12}>12 meses</option>
            </select>
          </label>
        </div>
        {periodTotal === 0 ? <EmptyChart /> : <svg viewBox="0 0 360 126" role="img" aria-label={`Gráfico de evolução mensal de tickets nos últimos ${period} meses`} className="mt-3 h-36 w-full overflow-visible sm:mt-4 sm:h-48">\n          <title>Evolução mensal de ocorrências</title>\n          <desc>{monthly.map((item) => `${item.label}: ${item.total}`).join("; ")}</desc>
          {[26, 65, 104].map((y) => <line key={y} x1="12" x2="348" y1={y} y2={y} stroke="currentColor" opacity=".10" strokeDasharray="4 5" />)}
          <polygon points={`18,104 ${points} 342,104`} fill="currentColor" opacity=".07" />
          <polyline points={points} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {monthly.map((item, index) => { const x = 18 + index * (324 / Math.max(1, period - 1)); const y = 104 - (item.total / maxMonthly) * 78; const showLabel = period !== 12 || index % 2 === 0 || index === period - 1; return <g key={item.key}><title>{`${item.label}: ${item.total} ocorrências`}</title><circle cx={x} cy={y} r="4" fill="var(--primary)" stroke="var(--card)" strokeWidth="2" /><circle cx={x} cy={y} r="9" fill="transparent" /><text x={x} y="122" textAnchor="middle" fill="currentColor" opacity=".65" fontSize={period === 12 ? "8" : "9"}>{showLabel ? item.label : ""}</text></g>; })}
        </svg>}
      </Panel>
      <Panel title="Distribuição por estado" subtitle="Onde estão as solicitações" icon={<CircleDot className="size-4" />}>
        {tickets.length === 0 ? <EmptyChart /> : <div className="mt-5 space-y-3 sm:space-y-4">{statuses.map((item) => <div key={item.key}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="text-muted-foreground">{item.label}</span><span className="font-semibold tabular-nums">{item.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-[width] duration-700 ease-out ${item.color}`} style={{ width: `${(item.count / maxStatus) * 100}%` }} /></div></div>)}</div>}
        <div className="mt-5 rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Ocorrências activas</p><p className="mt-1 text-2xl font-semibold tabular-nums">{totalOpen}</p></div>
      </Panel>
    </div>
    <div className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-3">
      <Panel title="Prioridades em aberto" subtitle="Foco para a equipa de suporte" icon={<BarChart3 className="size-4" />}>
        {tickets.length === 0 ? <EmptyChart /> : <div className="mt-5 space-y-4">{priorities.map((item) => <div key={item.key}><div className="mb-1.5 flex items-center justify-between text-xs"><span className="text-muted-foreground">{item.label}</span><span className="font-semibold tabular-nums">{item.count}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-[width] duration-700 ease-out ${item.color}`} style={{ width: `${(item.count / maxPriority) * 100}%` }} /></div></div>)}</div>}
      </Panel>
      <Panel title="Por departamento" subtitle="Unidades com maior volume" icon={<Building2 className="size-4" />}>
        {departments.length === 0 ? <EmptyChart /> : <div className="mt-5 space-y-4">{departments.map((item) => <div key={item.label}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate text-muted-foreground" title={item.label}>{item.label}</span><span className="font-semibold tabular-nums">{item.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary/75 transition-[width] duration-700 ease-out" style={{ width: `${(item.count / maxDepartment) * 100}%` }} /></div></div>)}</div>}
      </Panel>
      <Panel title="Resumo da operação" subtitle="Leitura do estado actual" icon={<Activity className="size-4" />}>
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3">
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
