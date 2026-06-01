export type UserRole = "requester" | "manager" | "operator" | "admin";

export type TicketPriority = "baixa" | "media" | "alta" | "urgente";
export type TicketStatus =
  | "aberto"
  | "pendente"
  | "em_progresso"
  | "resolvido"
  | "fechado";

export interface Faculty {
  id: string;
  name: string;
  acronym: string;
}

export interface Department {
  id: string;
  name: string;
  facultyId: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  facultyId: string;
  departmentId: string;
  phone?: string;
  jobTitle?: string;
  profileComplete: boolean;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  /** Definida pelo Gestor do Sistema — null até aprovação */
  priority: TicketPriority | null;
  facultyId: string;
  departmentId: string;
  createdByUserId: string;
  createdAt: string;
}

export interface PendingRegistration {
  name: string;
  email: string;
  password: string;
  verificationCode: string;
}
