import type { Ticket, TicketPriority } from "@/lib/types";

const STORAGE_KEY = "sgs-tickets";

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
  changes: Partial<Pick<Ticket, "priority" | "status" | "assignedToUserId" | "diagnosis" | "intervention">>
) {
  const tickets = loadTickets();
  const next = tickets.map((ticket) =>
    ticket.id === ticketId
      ? { ...ticket, ...changes, updatedAt: new Date().toISOString() }
      : ticket
  );
  saveTickets(next);
  return next;
}
