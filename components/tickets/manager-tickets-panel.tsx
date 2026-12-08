"use client";
import Link from "next/link";

import { useEffect, useMemo, useState } from "react";
import { ClipboardList, Search, Save, UserRound, Wrench } from "lucide-react";
import { useTickets } from "@/components/providers/ticket-provider";
import { apiRequest } from "@/lib/api/client";
import { getDepartment } from "@/lib/mock/data";
import { useAuth } from "@/components/providers/auth-provider";
import type { Ticket, TicketPriority, TicketStatus, User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { DismissibleAlert } from "@/components/ui/dismissible-alert";

type TicketDraft = {
  priority: TicketPriority | "";
  status: TicketStatus;
  assignedToUserId: string;
  diagnosis: string;
  intervention: string;
};

const priorities: { value: TicketPriority; label: string }[] = [
  { value: "baixa", label: "Baixa" },
  { value: "media", label: "Média" },
  { value: "alta", label: "Alta" },
  { value: "urgente", label: "Crítica" },
];

const statuses: { value: TicketStatus; label: string }[] = [
  { value: "aberto", label: "Novo" },
  { value: "pendente", label: "Pendente" },
  { value: "em_progresso", label: "Em resolução" },
  { value: "resolvido", label: "Resolvido" },
];

const statusLabels: Record<TicketStatus, string> = {
  aberto: "Novo",
  pendente: "Pendente",
  em_progresso: "Em resolução",
  resolvido: "Resolvido",
  fechado: "Encerrado",
};

const priorityLabels: Record<TicketPriority, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
  urgente: "Crítica",
};

const fieldClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700";

const textAreaClass =
  "min-h-20 w-full rounded-lg border border-slate-200 bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700";

export function ManagerTicketsPanel() {
  const { users, user, isApiMode } = useAuth();
  const { tickets, refresh, updateTicket, addActivity, isLoading } = useTickets();
  const [drafts, setDrafts] = useState<Record<string, TicketDraft>>({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [msg, setMsg] = useState("");
  const [apiTechnicians, setApiTechnicians] = useState<User[]>([]);

  const technicians = useMemo(
    () => (isApiMode ? apiTechnicians : users).filter((item) => item.role === "operator" && (item.accountStatus ?? "active") === "active" && (item.availability ?? "available") !== "unavailable"),
    [users, apiTechnicians, isApiMode],
  );

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!isApiMode) return;
    void apiRequest<Array<Record<string, any>>>("/api/v1/users").then((rows) => setApiTechnicians(rows.filter((row) => row.role === "operator").map((row) => ({
      id: row.id, name: row.name, email: row.email, password: "", role: row.role,
      accountStatus: row.accountStatus, departmentId: row.department?.id ?? "", facultyId: row.department?.organizationalUnit?.id ?? "",
      availability: row.operatorProfile?.availability ?? "available", maxActiveTickets: row.operatorProfile?.maxActiveTickets ?? 10,
      specialties: (row.operatorProfile?.specialties ?? []).map((item: { specialty: string }) => item.specialty),
      profileComplete: Boolean(row.department?.id),
    } as User)))).catch((cause) => setMsg(cause instanceof Error ? cause.message : "Não foi possível carregar os técnicos."));
  }, [isApiMode]);

  function draftFor(ticket: Ticket): TicketDraft {
    return drafts[ticket.id] ?? {
      priority: ticket.priority ?? "",
      status: ticket.status,
      assignedToUserId: ticket.assignedToUserId ?? "",
      diagnosis: ticket.diagnosis ?? "",
      intervention: ticket.intervention ?? "",
    };
  }

  function changeDraft(ticket: Ticket, changes: Partial<TicketDraft>) {
    setDrafts((current) => ({
      ...current,
      [ticket.id]: { ...draftFor(ticket), ...changes },
    }));
  }

  async function saveTicket(ticket: Ticket) {
    const draft = draftFor(ticket);
    if (!draft.priority) {
      setMsg("Defina a prioridade antes de guardar a actualização.");
      return;
    }
    if (draft.status === "resolvido" && !draft.intervention.trim()) {
      setMsg("Registe a intervenção/solução antes de marcar a ocorrência como resolvida.");
      return;
    }
    if (ticket.status === "fechado") {
      setMsg("Ocorrências encerradas não podem ser alteradas pela triagem. O solicitante pode reabri-las.");
      return;
    }
    try {
      await updateTicket(ticket.id, {
        priority: draft.priority,
        status: draft.status,
        assignedToUserId: draft.assignedToUserId || undefined,
        diagnosis: draft.diagnosis.trim() || undefined,
        intervention: draft.intervention.trim() || undefined,
      });
      if (!isApiMode) {
        const actorId = user?.id ?? "manager";
        const actorName = user?.name ?? "Gestor de TI";
        if (draft.priority !== ticket.priority) await addActivity({ticketId:ticket.id,authorId:actorId,authorName:actorName,authorRole:"manager",type:"priority",content:"Prioridade definida como "+priorityLabels[draft.priority]+"."});
        if (draft.status !== ticket.status) await addActivity({ticketId:ticket.id,authorId:actorId,authorName:actorName,authorRole:"manager",type:"status",content:"Estado alterado para "+statusLabels[draft.status]+"."});
        if (draft.assignedToUserId !== (ticket.assignedToUserId ?? "")) await addActivity({ticketId:ticket.id,authorId:actorId,authorName:actorName,authorRole:"manager",type:"assignment",content:draft.assignedToUserId ? "Ocorrência atribuída a um técnico." : "Atribuição removida."});
        if (draft.diagnosis.trim() && draft.diagnosis.trim() !== (ticket.diagnosis ?? "")) await addActivity({ticketId:ticket.id,authorId:actorId,authorName:actorName,authorRole:"manager",type:"diagnosis",content:draft.diagnosis.trim()});
        if (draft.intervention.trim() && draft.intervention.trim() !== (ticket.intervention ?? "")) await addActivity({ticketId:ticket.id,authorId:actorId,authorName:actorName,authorRole:"manager",type:"intervention",content:draft.intervention.trim()});
      }
      setMsg("Ocorrência actualizada com sucesso.");
    } catch (cause) {
      setMsg(cause instanceof Error ? cause.message : "Não foi possível actualizar a ocorrência.");
    }
  }
  const visibleTickets = tickets.filter((ticket) => {
    if (ticket.status === "fechado") return false;
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      ticket.title.toLowerCase().includes(query) ||
      ticket.description.toLowerCase().includes(query) ||
      (ticket.category ?? "").toLowerCase().includes(query) ||
      (ticket.sectorName ?? "").toLowerCase().includes(query) ||
      ticket.id.toLowerCase().includes(query);
    const matchesStatus =
      statusFilter === "todos" || ticket.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openCount = tickets.filter((ticket) => ticket.status === "aberto").length;
  const workingCount = tickets.filter((ticket) => ticket.status === "em_progresso").length;
  const pendingCount = tickets.filter((ticket) => ticket.status === "pendente").length;
  const resolvedCount = tickets.filter(
    (ticket) => ticket.status === "resolvido" || ticket.status === "fechado",
  ).length;

  return (
    <div className="space-y-6">
      {msg && (
        <DismissibleAlert message={msg} onDismiss={() => setMsg("")} variant="info" />
      )}

      <div>
        <div className="flex items-center gap-2">
          <Wrench className="size-5 text-sky-600" />
          <h2 className="text-xl font-semibold">Gestão da equipa de TI</h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Faça a triagem, atribua técnicos e acompanhe o diagnóstico e a resolução das ocorrências.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Novas", value: openCount, tone: "text-sky-700 bg-sky-50 dark:bg-sky-950/40 dark:text-sky-300" },
          { label: "Em resolução", value: workingCount, tone: "text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300" },
          { label: "Pendentes", value: pendingCount, tone: "text-orange-700 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-300" },
          { label: "Resolvidas / encerradas", value: resolvedCount, tone: "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300" },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{item.label}</p>
            <p className={`mt-2 inline-flex min-w-10 items-center justify-center rounded-lg px-3 py-1 text-2xl font-semibold ${item.tone}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Pesquisar por assunto, categoria, sector ou código…"
            className={`${fieldClass} pl-9`}
            aria-label="Pesquisar ocorrências"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className={`${fieldClass} sm:w-56`}
          aria-label="Filtrar por estado"
        >
          <option value="todos">Todos os estados</option>
          {statuses.map((status) => (
            <option key={status.value} value={status.value}>{status.label}</option>
          ))}
        </select>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Fila de ocorrências</h3>
          <span className="text-xs text-muted-foreground">{visibleTickets.length} registo(s)</span>
        </div>

        {visibleTickets.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Não existem ocorrências para os filtros seleccionados.
          </div>
        ) : visibleTickets.map((ticket) => {
          const draft = draftFor(ticket);
          const department = getDepartment(ticket.departmentId);
          const assigned = technicians.find((user) => user.id === ticket.assignedToUserId);
          return (
            <article key={ticket.id} className="space-y-4 rounded-xl border bg-card p-4 shadow-sm sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">{ticket.id}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-800">{statusLabels[ticket.status]}</span>
                    {ticket.priority && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                        {priorityLabels[ticket.priority]}
                      </span>
                    )}
                  </div>
                  <h4 className="mt-2 font-semibold">{ticket.title}</h4>
                  <Link href={`/tickets/details?id=${encodeURIComponent(ticket.id)}`} className="mt-1 inline-flex text-xs font-medium text-primary hover:underline">Abrir detalhes e histórico →</Link>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{ticket.description}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {ticket.category ?? "Sem categoria"} · {department?.name ?? "Departamento não identificado"}
                    {ticket.sectorName ? ` · ${ticket.sectorName}` : ""}
                    {ticket.location ? ` · ${ticket.location}` : ""}
                  </p>
                  {(ticket.equipmentType || ticket.equipmentIdentifier) && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Equipamento: {[ticket.equipmentType, ticket.equipmentBrand, ticket.equipmentModel, ticket.equipmentIdentifier].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-xs text-muted-foreground">
                  Registado em {new Date(ticket.createdAt).toLocaleDateString("pt-PT")}
                </div>
              </div>

              <div className="grid gap-3 border-t pt-4 md:grid-cols-3">
                <label className="space-y-1.5 text-sm">
                  <span className="font-medium">Prioridade *</span>
                  <select
                    value={draft.priority}
                    onChange={(event) => changeDraft(ticket, { priority: event.target.value as TicketPriority | "" })}
                    className={fieldClass}
                  >
                    <option value="">Definir prioridade</option>
                    {priorities.map((priority) => <option key={priority.value} value={priority.value}>{priority.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm">
                  <span className="font-medium">Técnico responsável</span>
                  <select
                    value={draft.assignedToUserId}
                    onChange={(event) => changeDraft(ticket, { assignedToUserId: event.target.value })}
                    className={fieldClass}
                  >
                    <option value="">Por atribuir</option>
                    {technicians.map((technician) => <option key={technician.id} value={technician.id}>{technician.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm">
                  <span className="font-medium">Estado</span>
                  <select
                    value={draft.status}
                    onChange={(event) => changeDraft(ticket, { status: event.target.value as TicketStatus })}
                    className={fieldClass}
                  >
                    {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                  </select>
                </label>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-1.5 text-sm">
                  <span className="font-medium">Diagnóstico técnico</span>
                  <textarea
                    value={draft.diagnosis}
                    onChange={(event) => changeDraft(ticket, { diagnosis: event.target.value })}
                    placeholder="Descreva a causa provável ou os testes realizados…"
                    className={textAreaClass}
                    rows={3}
                  />
                </label>
                <label className="space-y-1.5 text-sm">
                  <span className="font-medium">Intervenção / solução aplicada</span>
                  <textarea
                    value={draft.intervention}
                    onChange={(event) => changeDraft(ticket, { intervention: event.target.value })}
                    placeholder="Registe as acções efectuadas e o resultado…"
                    className={textAreaClass}
                    rows={3}
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <UserRound className="size-3.5" />
                  {assigned ? `Atribuído a ${assigned.name}` : "Ainda sem técnico atribuído"}
                </p>
                <Button onClick={() => void saveTicket(ticket)} className="gap-2 sm:w-auto">
                  <Save className="size-4" />
                  Guardar actualização
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
        <ClipboardList className="mt-0.5 size-4 shrink-0" />
        <p>Esta versão é uma demonstração: as alterações ficam guardadas no armazenamento local do navegador. Para uma equipa real, será necessário backend, base de dados partilhada e permissões verificadas no servidor.</p>
      </div>
    </div>
  );
}
