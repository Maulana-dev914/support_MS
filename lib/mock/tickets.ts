import type { Ticket, TicketActivity, TicketPriority } from "@/lib/types";

const STORAGE_KEY = "sgs-tickets";
const ACTIVITY_KEY = "support-ms-ticket-activities";

export function loadTicketActivities(ticketId: string): TicketActivity[] {
  if (typeof window === "undefined") return [];
  try {
    const all = JSON.parse(localStorage.getItem(ACTIVITY_KEY) ?? "[]") as TicketActivity[];
    return all.filter((item) => item.ticketId === ticketId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch { return []; }
}

export function addTicketActivity(activity: Omit<TicketActivity, "id" | "createdAt"> & { id?: string; createdAt?: string }) {
  if (typeof window === "undefined") return;
  try {
    const all = JSON.parse(localStorage.getItem(ACTIVITY_KEY) ?? "[]") as TicketActivity[];
    all.push({ ...activity, id: activity.id ?? `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: activity.createdAt ?? new Date().toISOString() });
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(all));
  } catch { /* A demonstração não deve interromper o fluxo principal. */ }
}

export const defaultTickets: Ticket[] = [
  {
    id: "tk-001",
    title: "Computador não liga",
    description: "O PC da secretaria não inicia após actualização.",
    status: "em_progresso",
    priority: "alta",
    facultyId: "fac-servicos-centrais",
    departmentId: "dep-departamento-de-infraestrutura-tecnologica-e-assistencia-tecnica",
    createdByUserId: "u-emp-1",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    assignedToUserId: "u-op-1",
  },
  {
    id: "tk-002",
    title: "Acesso ao sistema académico",
    description: "Não consigo entrar no portal com credenciais institucionais.",
    status: "aberto",
    priority: null,
    facultyId: "fac-engenharias",
    departmentId: "dep-departamento-de-engenharia-informatica",
    createdByUserId: "u-emp-1",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

export function loadTickets(): Ticket[] {
  if (typeof window === "undefined") return defaultTickets;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultTickets));
      return defaultTickets;
    }
    return JSON.parse(raw) as Ticket[];
  } catch {
    return defaultTickets;
  }
}

export function saveTickets(tickets: Ticket[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
}

export function addTicket(ticket: Ticket) {
  const tickets = loadTickets();
  const next = [ticket, ...tickets];
  saveTickets(next);
  return next;
}

export function updateTicketPriority(ticketId: string, priority: TicketPriority) {
  return updateTicket(ticketId, { priority });
}

export function updateTicket(
  ticketId: string,
  changes: Partial<Pick<Ticket, "priority" | "status" | "assignedToUserId" | "diagnosis" | "intervention" | "resolutionConfirmedAt" | "resolvedAt" | "reopenedAt">>
) {
  const tickets = loadTickets();
  const now = new Date().toISOString();
  const next = tickets.map((ticket) => {
    if (ticket.id !== ticketId) return ticket;
    const nextStatus = changes.status ?? ticket.status;
    const hasResponse = Boolean(ticket.firstResponseAt);
    const hasResolution = Boolean(ticket.resolvedAt);
    return {
      ...ticket,
      ...changes,
      firstResponseAt: hasResponse
        ? ticket.firstResponseAt
        : nextStatus === "em_progresso" || nextStatus === "resolvido" || nextStatus === "fechado"
          ? now
          : ticket.firstResponseAt,
      resolvedAt: Object.prototype.hasOwnProperty.call(changes, "resolvedAt")
        ? changes.resolvedAt
        : hasResolution
          ? ticket.resolvedAt
          : nextStatus === "resolvido" || nextStatus === "fechado"
            ? now
            : ticket.resolvedAt,
      updatedAt: now,
    };
  });
  saveTickets(next);
  return next;
}
