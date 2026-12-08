"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Save, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { apiRequest } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Ticket, TicketPriority } from "@/lib/types";

type Target = { responseHours: number; resolutionHours: number };
type Policies = Record<TicketPriority, Target>;
type SlaCalendar = { id: string; name: string; timezone: string; hours: Array<{ weekday: number; startTime: string; endTime: string; active: boolean }>; holidays: Array<{ id: string; date: string; name: string }> };
type CalendarHour = { startTime: string; endTime: string; active: boolean };
const weekdays = [{ value: 1, label: "Segunda-feira" }, { value: 2, label: "Terça-feira" }, { value: 3, label: "Quarta-feira" }, { value: 4, label: "Quinta-feira" }, { value: 5, label: "Sexta-feira" }, { value: 6, label: "Sábado" }, { value: 0, label: "Domingo" }];
type SlaState = "cumprido" | "em_risco" | "atrasado" | "pendente";
const STORAGE_KEY = "support-ms-sla-policies";
const defaults: Policies = {
  urgente: { responseHours: 0.25, resolutionHours: 4 },
  alta: { responseHours: 1, resolutionHours: 8 },
  media: { responseHours: 4, resolutionHours: 24 },
  baixa: { responseHours: 8, resolutionHours: 48 },
};
const priorities: { value: TicketPriority; label: string }[] = [
  { value: "urgente", label: "Crítica" }, { value: "alta", label: "Alta" },
  { value: "media", label: "Média" }, { value: "baixa", label: "Baixa" },
];
const labels: Record<SlaState, string> = { cumprido: "Cumprido", em_risco: "Em risco", atrasado: "Atrasado", pendente: "Sem prioridade" };
const field = "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm";

function getState(ticket: Ticket, policies: Policies, now: number): { response: SlaState; resolution: SlaState; responseDue: number; resolutionDue: number } {
  if (!ticket.priority) return { response: "pendente", resolution: "pendente", responseDue: 0, resolutionDue: 0 };
  const created = new Date(ticket.createdAt).getTime();
  const target = policies[ticket.priority];
  const responseDue = created + target.responseHours * 3600000;
  const resolutionDue = created + target.resolutionHours * 3600000;
  const active = !["resolvido", "fechado"].includes(ticket.status);
  const response: SlaState = ticket.firstResponseAt
    ? (new Date(ticket.firstResponseAt).getTime() <= responseDue ? "cumprido" : "atrasado")
    : (now > responseDue ? "atrasado" : responseDue - now <= target.responseHours * 900000 ? "em_risco" : "cumprido");
  const resolution: SlaState = ticket.resolvedAt
    ? (new Date(ticket.resolvedAt).getTime() <= resolutionDue ? "cumprido" : "atrasado")
    : active
      ? (now > resolutionDue ? "atrasado" : resolutionDue - now <= target.resolutionHours * 900000 ? "em_risco" : "cumprido")
      : "pendente";
  return { response, resolution, responseDue, resolutionDue };
}
function formatRemaining(ms: number) {
  if (ms <= 0) return "Prazo ultrapassado";
  const minutes = Math.ceil(ms / 60000);
  if (minutes < 60) return minutes + " min";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours + " h" + (rest ? " " + rest + " min" : "");
}
function statusClass(state: SlaState) {
  if (state === "atrasado") return "bg-red-500/10 text-red-600";
  if (state === "em_risco") return "bg-amber-500/10 text-amber-600";
  if (state === "cumprido") return "bg-emerald-500/10 text-emerald-600";
  return "bg-muted text-muted-foreground";
}

export function SlaManagement() {
  const { isApiMode } = useAuth();
  const { tickets } = useTickets();
  const [policyIds, setPolicyIds] = useState<Partial<Record<TicketPriority, string>>>({});
  const [policyCalendars, setPolicyCalendars] = useState<Partial<Record<TicketPriority, string>>>({});
  const [calendars, setCalendars] = useState<SlaCalendar[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState("");
  const [calendarName, setCalendarName] = useState("");
  const [calendarTimezone, setCalendarTimezone] = useState("Africa/Maputo");
  const [calendarHours, setCalendarHours] = useState<Record<number, CalendarHour>>(() => Object.fromEntries(weekdays.map((day) => [day.value, { startTime: "09:00", endTime: "17:00", active: day.value >= 1 && day.value <= 5 }])));
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayName, setHolidayName] = useState("");
  const [apiStates, setApiStates] = useState<Record<string, { response: SlaState; resolution: SlaState; responseDue: number; resolutionDue: number }>>({});
  const [policies, setPolicies] = useState<Policies>(defaults);
  const [filter, setFilter] = useState("todos");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => { setNow(Date.now()); }, []);
  useEffect(() => {
    if (!isApiMode) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) setPolicies({ ...defaults, ...(JSON.parse(raw) as Policies) });
      } catch { /* mantém os valores indicativos */ }
      return;
    }
    let active = true;
    const policiesRequest = apiRequest<Array<{ id: string; priority: TicketPriority; responseTargetMinutes: number; resolutionTargetMinutes: number; businessCalendarId?: string | null }>>("/api/v1/sla/policies");
    const statesRequest = Promise.all(tickets.map((ticket) =>
      apiRequest<Record<string, any>>("/api/v1/sla/tickets/" + ticket.id)
        .then((value) => ({ id: ticket.id, value }))
        .catch(() => ({ id: ticket.id, value: { configured: false } }))
    ));
    void Promise.all([policiesRequest, statesRequest]).then(([rows, states]) => {
      if (!active) return;
      const nextPolicies = { ...defaults };
      const ids: Partial<Record<TicketPriority, string>> = {};
      rows.forEach((row) => {
        nextPolicies[row.priority] = { responseHours: row.responseTargetMinutes / 60, resolutionHours: row.resolutionTargetMinutes / 60 };
        ids[row.priority] = row.id;
      });
      const assignedCalendars: Partial<Record<TicketPriority, string>> = {};
      rows.forEach((row) => { if (row.businessCalendarId) assignedCalendars[row.priority] = row.businessCalendarId; });
      setPolicies(nextPolicies); setPolicyIds(ids); setPolicyCalendars(assignedCalendars);
      const mapped: Record<string, { response: SlaState; resolution: SlaState; responseDue: number; resolutionDue: number }> = {};
      states.forEach((entry: any) => {
        const value = entry.value;
        if (!value.configured) return;
        const responseDue = new Date(value.responseDueAt).getTime();
        const resolutionDue = new Date(value.resolutionDueAt).getTime();
        const responseMet = value.responseMetAt ? new Date(value.responseMetAt).getTime() : null;
        const resolutionMet = value.resolutionMetAt ? new Date(value.resolutionMetAt).getTime() : null;
        const response: SlaState = responseMet !== null ? (responseMet <= responseDue ? "cumprido" : "atrasado") : now > responseDue ? "atrasado" : responseDue - now <= 2 * 3600000 ? "em_risco" : "cumprido";
        const resolution: SlaState = resolutionMet !== null ? (resolutionMet <= resolutionDue ? "cumprido" : "atrasado") : now > resolutionDue ? "atrasado" : resolutionDue - now <= 2 * 3600000 ? "em_risco" : "cumprido";
        mapped[entry.id] = { response, resolution, responseDue, resolutionDue };
      });
      setApiStates(mapped);
    }).catch(() => { if (active) setNotice("Não foi possível carregar as políticas e os prazos SLA da API."); });
    return () => { active = false; };
  }, [isApiMode, tickets, now]);

  const rows = useMemo(() => tickets.map((ticket) => ({
    ticket,
    ...(isApiMode ? (apiStates[ticket.id] ?? { response: "pendente" as SlaState, resolution: "pendente" as SlaState, responseDue: 0, resolutionDue: 0 }) : getState(ticket, policies, now)),
  })), [tickets, policies, now, isApiMode, apiStates]);
  const active = rows.filter((r) => !["resolvido", "fechado"].includes(r.ticket.status) && r.ticket.priority);
  const overdue = active.filter((r) => r.response === "atrasado" || r.resolution === "atrasado").length;
  const atRisk = active.filter((r) => r.response === "em_risco" || r.resolution === "em_risco").length;
  const resolved = rows.filter((r) => ["resolvido", "fechado"].includes(r.ticket.status) && r.ticket.resolvedAt);
  const fulfilled = resolved.filter((r) => r.resolution === "cumprido").length;
  const compliance = resolved.length ? Math.round(fulfilled / resolved.length * 100) : 0;
  const visible = rows.filter((r) => filter === "todos" || (filter === "atrasados" ? r.response === "atrasado" || r.resolution === "atrasado" : filter === "risco" ? r.response === "em_risco" || r.resolution === "em_risco" : r.ticket.priority === filter));

  function updatePolicy(priority: TicketPriority, key: keyof Target, value: string) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 720) return;
    setPolicies((current) => ({ ...current, [priority]: { ...current[priority], [key]: parsed } }));
  }
  async function refreshCalendars() {
    const rows = await apiRequest<SlaCalendar[]>("/api/v1/sla/calendars");
    setCalendars(rows);
    if (!selectedCalendarId && rows.length) setSelectedCalendarId(rows[0].id);
  }
  useEffect(() => {
    if (!isApiMode) { setCalendars([]); return; }
    let active = true;
    void apiRequest<SlaCalendar[]>("/api/v1/sla/calendars")
      .then((rows) => { if (active) { setCalendars(rows); if (rows.length) setSelectedCalendarId((current) => current || rows[0].id); } })
      .catch((cause) => { if (active) setNotice(cause instanceof Error ? cause.message : "Não foi possível carregar os calendários SLA."); });
    return () => { active = false; };
  }, [isApiMode]);
  const selectedCalendar = calendars.find((calendar) => calendar.id === selectedCalendarId);
  useEffect(() => {
    if (!selectedCalendar) return;
    setCalendarHours(Object.fromEntries(weekdays.map((day) => {
      const saved = selectedCalendar.hours.find((hour) => hour.weekday === day.value);
      return [day.value, saved ? { startTime: saved.startTime, endTime: saved.endTime, active: saved.active } : { startTime: "09:00", endTime: "17:00", active: false }];
    })));
  }, [selectedCalendarId, calendars]);
  async function createCalendar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const created = await apiRequest<SlaCalendar>("/api/v1/sla/calendars", { method: "POST", body: JSON.stringify({ name: calendarName.trim(), timezone: calendarTimezone.trim() }) });
      await refreshCalendars();
      setSelectedCalendarId(created.id);
      setCalendarName("");
      setNotice("Calendário criado.");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Não foi possível criar o calendário."); }
  }
  async function saveCalendarHours() {
    if (!selectedCalendarId) return;
    try {
      await Promise.all(weekdays.map((day) => apiRequest("/api/v1/sla/calendars/" + selectedCalendarId + "/hours", {
        method: "POST",
        body: JSON.stringify({ weekday: day.value, ...calendarHours[day.value] }),
      })));
      await refreshCalendars();
      setNotice("Horário semanal guardado.");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Não foi possível guardar o horário semanal."); }
  }
  async function addCalendarHoliday(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCalendarId) return;
    try {
      await apiRequest("/api/v1/sla/calendars/" + selectedCalendarId + "/holidays", {
        method: "POST", body: JSON.stringify({ date: holidayDate, name: holidayName.trim() }),
      });
      await refreshCalendars();
      setHolidayDate(""); setHolidayName("");
      setNotice("Feriado adicionado ao calendário.");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Não foi possível adicionar o feriado."); }
  }
  async function savePolicies() {
    if (!isApiMode) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(policies));
      setNotice("Políticas SLA guardadas neste navegador.");
      return;
    }
    try {
      for (const priority of ["urgente", "alta", "media", "baixa"] as TicketPriority[]) {
        const payload = {
          responseTargetMinutes: Math.round(policies[priority].responseHours * 60),
          resolutionTargetMinutes: Math.round(policies[priority].resolutionHours * 60),
          businessCalendarId: policyCalendars[priority] || null,
        };
        const id = policyIds[priority];
        if (id) await apiRequest("/api/v1/sla/policies/" + id, { method: "PATCH", body: JSON.stringify(payload) });
        else await apiRequest("/api/v1/sla/policies", { method: "POST", body: JSON.stringify({ priority, ...payload }) });
      }
      const refreshed = await apiRequest<Array<{ id: string; priority: TicketPriority }>>("/api/v1/sla/policies");
      setPolicyIds(Object.fromEntries(refreshed.map((row) => [row.priority, row.id])));
      setNotice("Políticas SLA actualizadas no servidor.");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Não foi possível guardar as políticas SLA.");
    }
  }

  return <div className="space-y-5 pb-8">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div><div className="flex items-center gap-2 text-sm text-muted-foreground"><Clock3 className="size-4" /> Qualidade de serviço</div><h1 className="mt-1 text-2xl font-semibold tracking-tight">Gestão de SLA</h1><p className="mt-1 text-sm text-muted-foreground">Defina metas de resposta e resolução e acompanhe os prazos das ocorrências.</p></div>
      <Button onClick={() => void savePolicies()}><Save className="mr-2 size-4" />Guardar políticas</Button>
    </div>
    {notice && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700">{notice}</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[{ label: "Tickets activos com SLA", value: active.length, icon: Clock3 }, { label: "Prazos ultrapassados", value: overdue, icon: AlertTriangle }, { label: "Próximos do limite", value: atRisk, icon: AlertTriangle }, { label: "Cumprimento de resolução", value: compliance + "%", icon: ShieldCheck }].map((item) => <Card key={item.label} size="sm"><CardContent className="flex items-center justify-between pt-3"><div><p className="text-xs text-muted-foreground">{item.label}</p><p className="mt-1 text-2xl font-semibold">{item.value}</p></div><item.icon className="size-5 text-muted-foreground" /></CardContent></Card>)}
    </div>
    <Card><CardHeader><CardTitle>Políticas por prioridade</CardTitle><CardDescription>Valores iniciais meramente indicativos. Ajuste-os conforme os compromissos de serviço da instituição. Os tempos são expressos em horas.</CardDescription></CardHeader><CardContent className="space-y-3">
      <div className="hidden grid-cols-[1fr_1fr_1fr_1.2fr] gap-3 px-1 text-xs font-medium text-muted-foreground sm:grid"><span>Prioridade</span><span>Tempo máximo de resposta (h)</span><span>Tempo máximo de resolução (h)</span><span>Calendário de trabalho</span></div>
      {priorities.map((p) => <div key={p.value} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_1fr_1.2fr] sm:items-center"><p className="font-medium">{p.label}</p><label className="space-y-1 text-xs text-muted-foreground sm:text-sm"><span className="sm:hidden">Resposta (horas)</span><Input aria-label={"Resposta SLA " + p.label} type="number" min="0.01" max="720" step="0.25" className={field} value={policies[p.value].responseHours} onChange={(e) => updatePolicy(p.value, "responseHours", e.target.value)} /></label><label className="space-y-1 text-xs text-muted-foreground sm:text-sm"><span className="sm:hidden">Resolução (horas)</span><Input aria-label={"Resolução SLA " + p.label} type="number" min="0.01" max="720" step="0.25" className={field} value={policies[p.value].resolutionHours} onChange={(e) => updatePolicy(p.value, "resolutionHours", e.target.value)} /></label><label className="space-y-1 text-xs text-muted-foreground sm:text-sm"><span className="sm:hidden">Calendário</span><select aria-label={"Calendário SLA " + p.label} className={field} value={policyCalendars[p.value] ?? ""} onChange={(e) => setPolicyCalendars((current) => ({ ...current, [p.value]: e.target.value }))}><option value="">24/7 · sem calendário</option>{calendars.map((calendar) => <option key={calendar.id} value={calendar.id}>{calendar.name}</option>)}</select></label></div>)}
      <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground"><CheckCircle2 className="mt-0.5 size-4 shrink-0" /><p>As metas são contadas a partir da data de criação do ticket. O estado de resposta só é confirmado quando existe registo de primeira resposta; o estado de resolução depende da data de resolução.</p></div>
    </CardContent></Card>
    <Card><CardHeader><CardTitle>Calendários, horários e feriados</CardTitle><CardDescription>Configure os dias úteis, o fuso horário e os feriados que serão usados para calcular os prazos SLA.</CardDescription></CardHeader><CardContent className="space-y-4">
      {isApiMode ? <>
        <form onSubmit={(event) => void createCalendar(event)} className="grid gap-2 sm:grid-cols-[1.3fr_1fr_auto]">
          <Input required minLength={2} maxLength={120} value={calendarName} onChange={(event) => setCalendarName(event.target.value)} placeholder="Nome do calendário, ex.: Horário institucional" />
          <Input required value={calendarTimezone} onChange={(event) => setCalendarTimezone(event.target.value)} placeholder="Fuso horário IANA, ex.: Africa/Maputo" />
          <Button type="submit">Criar calendário</Button>
        </form>
        {calendars.length > 0 ? <>
          <label className="block max-w-xl space-y-1 text-sm"><span className="text-muted-foreground">Calendário seleccionado</span><select className={field} value={selectedCalendarId} onChange={(event) => setSelectedCalendarId(event.target.value)}>{calendars.map((calendar) => <option key={calendar.id} value={calendar.id}>{calendar.name} · {calendar.timezone}</option>)}</select></label>
          <div className="space-y-2">
            <p className="text-sm font-medium">Horário semanal</p>
            {weekdays.map((day) => <div key={day.value} className="grid items-center gap-2 rounded-lg border p-3 sm:grid-cols-[1.2fr_0.7fr_1fr_1fr]">
              <span className="text-sm font-medium">{day.label}</span>
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={calendarHours[day.value]?.active ?? false} onChange={(event) => setCalendarHours((current) => ({ ...current, [day.value]: { ...current[day.value], active: event.target.checked } }))} /> Dia útil</label>
              <label className="space-y-1 text-xs text-muted-foreground"><span>Início</span><Input type="time" className={field} value={calendarHours[day.value]?.startTime ?? "09:00"} onChange={(event) => setCalendarHours((current) => ({ ...current, [day.value]: { ...current[day.value], startTime: event.target.value } }))} /></label>
              <label className="space-y-1 text-xs text-muted-foreground"><span>Fim</span><Input type="time" className={field} value={calendarHours[day.value]?.endTime ?? "17:00"} onChange={(event) => setCalendarHours((current) => ({ ...current, [day.value]: { ...current[day.value], endTime: event.target.value } }))} /></label>
            </div>)}
            <Button variant="outline" onClick={() => void saveCalendarHours()}>Guardar horário semanal</Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={(event) => void addCalendarHoliday(event)} className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-medium">Adicionar feriado</p>
              <Input required type="date" value={holidayDate} onChange={(event) => setHolidayDate(event.target.value)} />
              <Input required minLength={2} maxLength={120} value={holidayName} onChange={(event) => setHolidayName(event.target.value)} placeholder="Nome do feriado" />
              <Button type="submit" size="sm">Adicionar feriado</Button>
            </form>
            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-medium">Feriados registados</p>
              {selectedCalendar?.holidays.length ? selectedCalendar.holidays.map((holiday) => <div key={holiday.id} className="flex justify-between gap-3 border-b py-1 text-sm last:border-0"><span>{holiday.name}</span><span className="text-muted-foreground">{new Date(holiday.date).toLocaleDateString("pt-PT", { timeZone: "UTC" })}</span></div>) : <p className="text-sm text-muted-foreground">Nenhum feriado registado.</p>}
            </div>
          </div>
        </> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Crie o primeiro calendário para configurar horários e feriados.</p>}
      </> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">A gestão de calendários e feriados está disponível quando o backend estiver ligado. Na demonstração, são usados prazos indicativos.</p>}
    </CardContent></Card>
    <Card><CardHeader className="gap-3"><div><CardTitle>Acompanhamento dos tickets</CardTitle><CardDescription>Estado dos prazos calculado pelo calendário e pelos registos da API.</CardDescription></div><select aria-label="Filtrar tickets SLA" className={field + " sm:max-w-xs"} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="todos">Todos os tickets</option><option value="atrasados">Com prazo ultrapassado</option><option value="risco">Em risco</option>{priorities.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select></CardHeader><CardContent><div className="space-y-3">{visible.map(({ ticket, response, resolution, responseDue, resolutionDue }) => {
      const closed = ["resolvido", "fechado"].includes(ticket.status);
      return <article key={ticket.id} className="rounded-xl border p-4"><div className="flex flex-col justify-between gap-2 sm:flex-row"><div><p className="text-xs font-semibold text-primary">{ticket.id} · {ticket.priority ? priorities.find((p) => p.value === ticket.priority)?.label : "Prioridade por definir"}</p><h3 className="mt-1 font-semibold">{ticket.title}</h3><p className="mt-1 text-xs text-muted-foreground">Criado em {new Date(ticket.createdAt).toLocaleString("pt-PT")}</p></div><span className="h-fit rounded-full bg-muted px-2.5 py-1 text-xs">{closed ? "Concluído" : ticket.status === "em_progresso" ? "Em resolução" : ticket.status === "pendente" ? "Pendente" : "Novo"}</span></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-muted/40 p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-medium">Primeira resposta</p><span className={"rounded-full px-2 py-1 text-xs " + statusClass(response)}>{labels[response]}</span></div><p className="mt-2 text-xs text-muted-foreground">{ticket.firstResponseAt ? "Registada em " + new Date(ticket.firstResponseAt).toLocaleString("pt-PT") : responseDue ? "Prazo: " + new Date(responseDue).toLocaleString("pt-PT") : "Defina uma prioridade"}</p></div><div className="rounded-lg bg-muted/40 p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-medium">Resolução</p><span className={"rounded-full px-2 py-1 text-xs " + statusClass(resolution)}>{labels[resolution]}</span></div><p className="mt-2 text-xs text-muted-foreground">{ticket.resolvedAt ? "Resolvido em " + new Date(ticket.resolvedAt).toLocaleString("pt-PT") : resolutionDue ? "Prazo: " + new Date(resolutionDue).toLocaleString("pt-PT") + (closed ? "" : " · " + formatRemaining(resolutionDue - now)) : "Defina uma prioridade"}</p></div></div></article>;
    })}{visible.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Não existem tickets para este filtro.</p>}</div></CardContent></Card>
    {!isApiMode&&<div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground"><strong className="text-foreground">Limites desta demonstração:</strong> os dados e políticas são guardados apenas neste navegador. Os prazos de produção são calculados no backend com o calendário configurado.</div>}
  </div>;
}
