"use client";

import { useEffect, useMemo, useState } from "react";
import { UserCheck, Search, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { apiRequest } from "@/lib/api/client";
import type { Ticket, TicketPriority } from "@/lib/types";

const field = "h-10 w-full rounded-lg border border-slate-200 bg-background px-3 text-sm dark:border-slate-700";
const priorities: { value: TicketPriority; label: string }[] = [
  { value: "urgente", label: "Crítica" }, { value: "alta", label: "Alta" }, { value: "media", label: "Média" }, { value: "baixa", label: "Baixa" },
];

export function ManagerAssignmentsPanel() {
  const { users, user, isApiMode } = useAuth();
  const { tickets, refresh, updateTicket, addActivity } = useTickets();
  const [apiUsers, setApiUsers] = useState<typeof users>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("unassigned");
  const [drafts, setDrafts] = useState<Record<string, { operatorId: string; priority: TicketPriority | "" }>>({});
  const [notice, setNotice] = useState("");
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!isApiMode) return;
    void apiRequest<Array<Record<string, any>>>("/api/v1/users").then((rows) => setApiUsers(rows.map((row) => ({
      id: row.id, name: row.name, email: row.email, role: row.role, accountStatus: row.accountStatus,
      departmentId: row.department?.id ?? "", facultyId: row.department?.organizationalUnit?.id ?? "",
      availability: row.operatorProfile?.availability ?? "available",
      maxActiveTickets: row.operatorProfile?.maxActiveTickets ?? 10,
      specialties: (row.operatorProfile?.specialties ?? []).map((item: { specialty: string }) => item.specialty),
    } as (typeof users)[number])))).catch((cause) => setNotice(cause instanceof Error ? cause.message : "Não foi possível carregar os técnicos."));
  }, [isApiMode]);

  const technicians = (isApiMode ? apiUsers : users).filter((item) => item.role === "operator" && (item.accountStatus ?? "active") === "active" && (item.availability ?? "available") !== "unavailable");
  const activeCount = (operatorId: string) => tickets.filter((t) => t.assignedToUserId === operatorId && !["resolvido", "fechado"].includes(t.status)).length;
  const visible = useMemo(() => tickets.filter((ticket) => {
    const q = query.trim().toLowerCase();
    const matches = !q || [ticket.id, ticket.title, ticket.description, ticket.category ?? ""].some((v) => v.toLowerCase().includes(q));
    const assignment = filter === "unassigned" ? !ticket.assignedToUserId : filter === "assigned" ? Boolean(ticket.assignedToUserId) : true;
    return matches && assignment && !["resolvido", "fechado"].includes(ticket.status);
  }), [tickets, query, filter]);

  async function save(ticket: Ticket) {
    const draft = drafts[ticket.id] ?? { operatorId: ticket.assignedToUserId ?? "", priority: ticket.priority ?? "" };
    if (!draft.operatorId) { setNotice("Seleccione um técnico antes de guardar."); return; }
    const operator = technicians.find((item) => item.id === draft.operatorId);
    if (!operator) { setNotice("O técnico seleccionado não está disponível para atribuição."); return; }
    const limit = operator.maxActiveTickets ?? 10;
    const count = activeCount(operator.id);
    if (ticket.assignedToUserId !== operator.id && count >= limit) {
      setNotice(operator.name + " atingiu a capacidade máxima de " + limit + " tickets activos.");
      return;
    }
    if (draft.priority === "") { setNotice("Defina a prioridade durante a atribuição."); return; }
    try {
      await updateTicket(ticket.id, { assignedToUserId: operator.id, priority: draft.priority });
      if (!isApiMode) {
        await addActivity({ ticketId: ticket.id, authorId: user?.id ?? "manager", authorName: user?.name ?? "Gestor de TI", authorRole: "manager", type: "assignment", content: "Ocorrência atribuída a " + operator.name + "." });
        if (draft.priority !== ticket.priority) await addActivity({ ticketId: ticket.id, authorId: user?.id ?? "manager", authorName: user?.name ?? "Gestor de TI", authorRole: "manager", type: "priority", content: "Prioridade definida como " + draft.priority + "." });
      }
      setNotice("Ticket " + (ticket.ticketNumber ?? ticket.id) + " atribuído a " + operator.name + ".");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Não foi possível guardar a atribuição.");
    }
  }

  return <div className="space-y-5">
    <header><div className="flex items-center gap-2"><UserCheck className="size-5 text-primary"/><h1 className="text-xl font-semibold">Distribuição de ocorrências</h1></div><p className="mt-1 text-sm text-muted-foreground">Atribua tickets considerando especialidade, disponibilidade e capacidade activa dos técnicos.</p></header>
    {notice && <p role="status" className="rounded-lg border bg-muted/50 p-3 text-sm">{notice}</p>}
    <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl border bg-card p-4"><p className="text-sm text-muted-foreground">Por atribuir</p><p className="mt-1 text-2xl font-semibold">{tickets.filter(t=>!t.assignedToUserId&&!["resolvido","fechado"].includes(t.status)).length}</p></div><div className="rounded-xl border bg-card p-4"><p className="text-sm text-muted-foreground">Atribuídos activos</p><p className="mt-1 text-2xl font-semibold">{tickets.filter(t=>t.assignedToUserId&&!["resolvido","fechado"].includes(t.status)).length}</p></div><div className="rounded-xl border bg-card p-4"><p className="text-sm text-muted-foreground">Técnicos elegíveis</p><p className="mt-1 text-2xl font-semibold">{technicians.length}</p></div></div>
    <div className="flex flex-col gap-3 sm:flex-row"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><input className={field+" pl-9"} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar tickets…"/></div><select className={field+" sm:w-56"} value={filter} onChange={e=>setFilter(e.target.value)}><option value="unassigned">Por atribuir</option><option value="assigned">Já atribuídos</option><option value="all">Todos os activos</option></select></div>
    {!visible.length ? <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Não existem tickets nesta fila.</div> : visible.map(ticket => {
      const draft = drafts[ticket.id] ?? { operatorId: ticket.assignedToUserId ?? "", priority: ticket.priority ?? "" };
      return <article key={ticket.id} className="space-y-4 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold text-primary">{ticket.ticketNumber??ticket.id} · {ticket.category ?? "Sem categoria"}</p><h2 className="mt-1 font-semibold">{ticket.title}</h2><p className="mt-1 text-sm text-muted-foreground">{ticket.description}</p></div><span className="rounded-full bg-muted px-2 py-1 text-xs">{ticket.priority ?? "Sem prioridade"}</span></div>
        <div className="grid gap-3 md:grid-cols-[1fr_180px_auto]"><label className="space-y-1 text-sm"><span className="font-medium">Técnico responsável</span><select className={field} value={draft.operatorId} onChange={e=>setDrafts(s=>({...s,[ticket.id]:{...draft,operatorId:e.target.value}}))}><option value="">Seleccionar técnico</option>{technicians.map(op=>{const count=activeCount(op.id),limit=op.maxActiveTickets??10,full=count>=limit&&ticket.assignedToUserId!==op.id;return <option key={op.id} value={op.id} disabled={full}>{op.name} · {count}/{limit}{full?" · capacidade atingida":""}{op.specialties?.length?" · "+op.specialties.slice(0,2).join(", "):""}</option>;})}</select></label><label className="space-y-1 text-sm"><span className="font-medium">Prioridade</span><select className={field} value={draft.priority} onChange={e=>setDrafts(s=>({...s,[ticket.id]:{...draft,priority:e.target.value as TicketPriority|""}}))}><option value="">Definir prioridade</option>{priorities.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}</select></label><div className="flex items-end"><button onClick={()=>void save(ticket)} className="h-10 w-full rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground sm:w-auto">Guardar atribuição</button></div></div>
      </article>;
    })}
    <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-100"><div className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4"/> Critérios de atribuição</div><p className="mt-1">A atribuição é validada no servidor, incluindo a disponibilidade e a capacidade máxima do técnico.</p></section>
    {!isApiMode&&<p className="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="size-4"/> Dados guardados localmente nesta demonstração.</p>}
  </div>;
}
