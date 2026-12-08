export type UserRole = "requester" | "manager" | "operator" | "admin";
export type UserAccountStatus = "active" | "suspended" | "pending";
export type OperatorAvailability = "available" | "busy" | "unavailable";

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
  departmentName?: string;
  facultyName?: string;
  facultyAcronym?: string;
  sectorName?: string;
  sectorId?: string;
  phone?: string;
  jobTitle?: string;
  profileComplete: boolean;
  accountStatus?: UserAccountStatus;
  specialties?: string[];
  availability?: OperatorAvailability;
  maxActiveTickets?: number;
}

export type TicketActivityType = "created" | "comment" | "diagnosis" | "intervention" | "status" | "assignment" | "priority" | "resolution_confirmed" | "reopened" | "information_requested";

export interface TicketActivity {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  type: TicketActivityType;
  content: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber?: string;
  title: string;
  description: string;
  status: TicketStatus;
  /** Definida ou confirmada pela equipa de TI durante a triagem. */
  priority: TicketPriority | null;
  /** Campos institucionais legados mantidos para compatibilidade com a demo actual. */
  facultyId: string;
  departmentId: string;
  departmentName?: string;
  sectorName?: string;
  sectorId?: string;
  category?: string;
  equipmentType?: string;
  equipmentBrand?: string;
  equipmentModel?: string;
  equipmentIdentifier?: string;
  location?: string;
  createdByUserId: string;
  createdAt: string;
  assignedToUserId?: string;
  diagnosis?: string;
  intervention?: string;
  updatedAt?: string;
  firstResponseAt?: string;
  resolvedAt?: string;
  resolutionConfirmedAt?: string;
  reopenedAt?: string;
}

export interface PendingRegistration {
  name: string;
  email: string;
  password: string;
  verificationCode: string;
}
