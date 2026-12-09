"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { apiRequest } from "@/lib/api/client";
import { addTicket, addTicketActivity, loadTicketActivities, loadTickets, updateTicket as updateDemoTicket } from "@/lib/mock/tickets";
import type { Ticket, TicketActivity, TicketActivityType } from "@/lib/types";

type RawTicket = {
  id: string; ticketNumber: string; title: string; description?: string; status: Ticket["status"];
  priority: Ticket["priority"]; createdAt: string; updatedAt?: string; requesterId?: string;
  requester?: { id: string }; assignedOperatorId?: string; assignedOperator?: { id: string };
  departmentId?: string; department?: { id: string; name: string; organizationalUnit?: { id: string } };
  sectorId?: string; sectorName?: string; sector?: { id: string; name: string }; category?: string; location?: string;
  equipmentType?: string; equipmentBrand?: string; equipmentModel?: string; equipmentIdentifier?: string;
  diagnosis?: string; intervention?: string; firstResponseAt?: string; resolvedAt?: string;
  closedAt?: string; reopenedAt?: string;
  activities?: Array<{ id: string; ticketId: string; authorId: string; author?: { name: string; role: TicketActivity["authorRole"] }; type: string; content: string; createdAt: string }>;
};
type TicketChanges = Partial<Pick<Ticket, "priority" | "status" | "assignedToUserId" | "diagnosis" | "intervention" | "resolutionConfirmedAt" | "resolvedAt" | "reopenedAt">>;
type CreateTicketInput = {
  title: string; description: string; category?: string; departmentId: string; sectorId?: string; sectorName?: string;
  equipmentType?: string; equipmentBrand?: string; equipmentModel?: string; equipmentIdentifier?: string; location?: string;
};
interface TicketContextValue {
  tickets: Ticket[];
  isLoading: boolean;
  error: string;
  refresh: () => Promise<void>;
  createTicket: (data: CreateTicketInput) => Promise<Ticket>;
  updateTicket: (id: string, changes: TicketChanges) => Promise<void>;
  addActivity: (activity: Omit<TicketActivity, "id" | "createdAt">) => Promise<void>;
  getTicketDetails: (id: string) => Promise<{ ticket: Ticket; activities: TicketActivity[] } | null>;
  confirmResolution: (id: string) => Promise<void>;
  reopenTicket: (id: string) => Promise<void>;
}
const TicketContext = createContext<TicketContextValue | null>(null);

function mapTicket(raw: RawTicket): Ticket {
  return {
    id: raw.id, ticketNumber: raw.ticketNumber, title: raw.title, description: raw.description ?? "",
    status: raw.status, priority: raw.priority ?? null,
    facultyId: raw.department?.organizationalUnit?.id ?? "",
    departmentId: raw.department?.id ?? raw.departmentId ?? "",
    departmentName: raw.department?.name ?? undefined,
    sectorId: raw.sector?.id ?? raw.sectorId, sectorName: raw.sector?.name ?? raw.sectorName,
    category: raw.category, equipmentType: raw.equipmentType, equipmentBrand: raw.equipmentBrand,
    equipmentModel: raw.equipmentModel, equipmentIdentifier: raw.equipmentIdentifier, location: raw.location,
    createdByUserId: raw.requester?.id ?? raw.requesterId ?? "", createdAt: raw.createdAt,
    assignedToUserId: raw.assignedOperator?.id ?? raw.assignedOperatorId,
    diagnosis: raw.diagnosis, intervention: raw.intervention, updatedAt: raw.updatedAt,
    firstResponseAt: raw.firstResponseAt, resolvedAt: raw.resolvedAt,
    resolutionConfirmedAt: raw.closedAt, reopenedAt: raw.reopenedAt,
  };
}
function mapActivity(raw: NonNullable<RawTicket["activities"]>[number]): TicketActivity {
  return {
    id: raw.id, ticketId: raw.ticketId, authorId: raw.authorId,
    authorName: raw.author?.name ?? "Utilizador", authorRole: raw.author?.role ?? "requester",
    type: raw.type as TicketActivityType, content: raw.content, createdAt: raw.createdAt,
  };
}
export function TicketProvider({ children }: { children: React.ReactNode }) {
  const { user, isApiMode } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!user) { setTickets([]); return; }
    if (!isApiMode) { setTickets(loadTickets()); setError(""); return; }
    setIsLoading(true);
    try {
      const rows = await apiRequest<RawTicket[]>("/api/v1/tickets");
      setTickets(rows.map(mapTicket));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível carregar os tickets.");
    } finally { setIsLoading(false); }
  }, [user, isApiMode]);

  useEffect(() => { void refresh(); }, [refresh]);

  // Keep all role-specific queues aligned with updates made by other users.
  // Poll only while visible to avoid unnecessary background requests.
  useEffect(() => {
    if (!user) return;
    const syncVisiblePage = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const intervalId = window.setInterval(syncVisiblePage, 10000);
    document.addEventListener("visibilitychange", syncVisiblePage);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", syncVisiblePage);
    };
  }, [refresh, user]);

  const createTicket = useCallback(async (data: CreateTicketInput) => {
    if (isApiMode) {
      const raw = await apiRequest<RawTicket>("/api/v1/tickets", { method: "POST", body: JSON.stringify(data) });
      const ticket = mapTicket(raw);
      await refresh();
      return ticket;
    }
    if (!user) throw new Error("Sessão expirada.");
    const ticket: Ticket = {
      ...data, id: "tk-" + Date.now(), status: "aberto", priority: null,
      facultyId: "", createdByUserId: user.id, createdAt: new Date().toISOString(),
    };
    addTicket(ticket);
    addTicketActivity({ ticketId: ticket.id, authorId: user.id, authorName: user.name, authorRole: user.role, type: "created", content: "Ocorrência registada pelo solicitante." });
    await refresh();
    return ticket;
  }, [isApiMode, user, refresh]);

  const updateTicket = useCallback(async (id: string, changes: TicketChanges) => {
    if (!isApiMode) {
      updateDemoTicket(id, changes);
      await refresh();
      return;
    }
    const current = tickets.find((item) => item.id === id);
    if (changes.priority && changes.priority !== current?.priority) {
      await apiRequest("/api/v1/tickets/" + id + "/priority", { method: "PATCH", body: JSON.stringify({ priority: changes.priority }) });
    }
    if (Object.prototype.hasOwnProperty.call(changes, "assignedToUserId") && changes.assignedToUserId !== current?.assignedToUserId) {
      if (!changes.assignedToUserId) {
        await apiRequest("/api/v1/tickets/" + id + "/assignment", { method: "DELETE" });
      } else {
        await apiRequest("/api/v1/tickets/" + id + "/assignment", { method: "PATCH", body: JSON.stringify({ operatorId: changes.assignedToUserId }) });
      }
    }
    if (changes.diagnosis?.trim() && changes.diagnosis.trim() !== (current?.diagnosis ?? "")) {
      await apiRequest("/api/v1/tickets/" + id + "/diagnosis", { method: "POST", body: JSON.stringify({ content: changes.diagnosis.trim() }) });
    }
    const interventionChanged = Boolean(changes.intervention?.trim() && changes.intervention.trim() !== (current?.intervention ?? ""));
    if (interventionChanged && changes.status !== "resolvido") {
      await apiRequest("/api/v1/tickets/" + id + "/intervention", { method: "POST", body: JSON.stringify({ content: changes.intervention!.trim() }) });
    }
    if (changes.status && changes.status !== current?.status) {
      await apiRequest("/api/v1/tickets/" + id + "/status", { method: "PATCH", body: JSON.stringify({
        status: changes.status,
        intervention: changes.status === "resolvido" ? (changes.intervention?.trim() || current?.intervention) : undefined,
      }) });
    }
    await refresh();
  }, [isApiMode, refresh, tickets]);

  const addActivity = useCallback(async (activity: Omit<TicketActivity, "id" | "createdAt">) => {
    if (isApiMode) {
      if (activity.type !== "comment") throw new Error("Este tipo de actividade é registado automaticamente pela API.");
      await apiRequest("/api/v1/tickets/" + activity.ticketId + "/activities", { method: "POST", body: JSON.stringify({ content: activity.content }) });
      await refresh();
      return;
    }
    addTicketActivity(activity);
    await refresh();
  }, [isApiMode, refresh]);

  const getTicketDetails = useCallback(async (id: string) => {
    if (isApiMode) {
      const raw = await apiRequest<RawTicket>("/api/v1/tickets/" + id);
      return { ticket: mapTicket(raw), activities: (raw.activities ?? []).map(mapActivity) };
    }
    const ticket = loadTickets().find((item) => item.id === id);
    return ticket ? { ticket, activities: loadTicketActivities(id) } : null;
  }, [isApiMode]);

  const confirmResolution = useCallback(async (id: string) => {
    if (isApiMode) await apiRequest("/api/v1/tickets/" + id + "/confirm-resolution", { method: "POST" });
    else {
      updateDemoTicket(id, { status: "fechado", resolutionConfirmedAt: new Date().toISOString() });
      if (user) addTicketActivity({ ticketId: id, authorId: user.id, authorName: user.name, authorRole: user.role, type: "resolution_confirmed", content: "O solicitante confirmou a resolução e encerrou a ocorrência." });
    }
    await refresh();
  }, [isApiMode, refresh, user]);

  const reopenTicket = useCallback(async (id: string) => {
    if (isApiMode) await apiRequest("/api/v1/tickets/" + id + "/reopen", { method: "POST" });
    else {
      updateDemoTicket(id, { status: "aberto", resolvedAt: undefined, resolutionConfirmedAt: undefined, reopenedAt: new Date().toISOString() });
      if (user) addTicketActivity({ ticketId: id, authorId: user.id, authorName: user.name, authorRole: user.role, type: "reopened", content: "O solicitante reabriu a ocorrência porque o problema persiste ou voltou a ocorrer." });
    }
    await refresh();
  }, [isApiMode, refresh, user]);

  const value = useMemo(() => ({
    tickets, isLoading, error, refresh, createTicket, updateTicket, addActivity,
    getTicketDetails, confirmResolution, reopenTicket,
  }), [tickets, isLoading, error, refresh, createTicket, updateTicket, addActivity, getTicketDetails, confirmResolution, reopenTicket]);
  return <TicketContext.Provider value={value}>{children}</TicketContext.Provider>;
}
export function useTickets() {
  const context = useContext(TicketContext);
  if (!context) throw new Error("useTickets deve ser usado dentro de TicketProvider");
  return context;
}
