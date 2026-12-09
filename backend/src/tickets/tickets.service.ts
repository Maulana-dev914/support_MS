import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from "@nestjs/common";
import { Prisma, TicketActivityType, TicketPriority, TicketStatus, UserRole } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { AuthenticatedUser } from "../auth/auth.types";
import { PrismaService } from "../prisma/prisma.service";
import { SlaService } from "../sla/sla.service";
import { MailService } from "../mail/mail.service";
import { AssignTicketDto, CreateActivityDto, CreateTicketDto, ListTicketsQueryDto, UpdateTicketStatusDto } from "./tickets.dto";

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService, private readonly sla: SlaService, private readonly mail: MailService) {}

  private async notifyTicket(ticketId: string, event: "created" | "assigned" | "status" | "resolved" | "closed" | "reopened", actorRole?: UserRole) {
    try {
      const ticket = await this.prisma.ticket.findUnique({
        where: { id: ticketId },
        include: {
          requester: { select: { email: true, accountStatus: true } },
          assignedOperator: { select: { email: true, accountStatus: true } },
        },
      });
      if (!ticket) return;
      const managers = event === "created" || event === "reopened"
        ? await this.prisma.user.findMany({
            where: { role: { in: [UserRole.manager, UserRole.admin] }, accountStatus: "active" },
            select: { email: true },
          })
        : [];
      const recipients = new Set<string>();
      const add = (person?: { email: string; accountStatus: string } | null) => {
        if (person?.email && person.accountStatus === "active") recipients.add(person.email);
      };
      if (event === "created") add(ticket.requester);
      if (event === "assigned") { add(ticket.requester); add(ticket.assignedOperator); }
      if (event === "status" || event === "resolved") add(ticket.requester);
      if (event === "closed") add(ticket.assignedOperator);
      if (event === "reopened") { add(ticket.requester); add(ticket.assignedOperator); }
      managers.forEach((manager) => recipients.add(manager.email));
      if (actorRole === UserRole.requester && event === "reopened") recipients.delete(ticket.requester.email);
      if (!recipients.size) return;
      const eventLabel = {
        created: "Nova ocorrência registada",
        assigned: "Ocorrência atribuída",
        status: "Estado da ocorrência actualizado",
        resolved: "Ocorrência marcada como resolvida",
        closed: "Ocorrência encerrada pelo solicitante",
        reopened: "Ocorrência reaberta",
      }[event];
      const subject = `Support_MS · ${ticket.ticketNumber} · ${eventLabel}`;
      const body = [
        "Foi registada uma actualização no Support_MS.",
        `Ocorrência: ${ticket.ticketNumber}`,
        `Assunto: ${ticket.title}`,
        `Estado: ${ticket.status}`,
        `Prioridade: ${ticket.priority}`,
        "",
        "Entre no Support_MS para consultar os detalhes.",
      ].join("\n");
      await Promise.all([...recipients].map((email) => this.mail.sendTicketNotification(email, subject, body)));
    } catch {
      // Notifications are best-effort and must never roll back a ticket operation.
    }
  }

  private async notifyComment(ticketId: string, authorId: string, authorRole: UserRole, comment: string) {
    try {
      const ticket = await this.prisma.ticket.findUnique({
        where: { id: ticketId },
        include: {
          requester: { select: { id: true, email: true, accountStatus: true } },
          assignedOperator: { select: { id: true, email: true, accountStatus: true } },
        },
      });
      if (!ticket) return;
      const recipients = new Set<string>();
      const add = (person?: { id: string; email: string; accountStatus: string } | null) => {
        if (person?.id !== authorId && person?.email && person.accountStatus === "active") recipients.add(person.email);
      };
      if (authorRole === UserRole.requester) {
        add(ticket.assignedOperator);
        const managers = await this.prisma.user.findMany({
          where: { role: { in: [UserRole.manager, UserRole.admin] }, accountStatus: "active" },
          select: { id: true, email: true },
        });
        managers.forEach((manager) => { if (manager.id !== authorId) recipients.add(manager.email); });
      } else {
        add(ticket.requester);
        if (authorRole === UserRole.manager || authorRole === UserRole.admin) add(ticket.assignedOperator);
      }
      const subject = `Support_MS · ${ticket.ticketNumber} · Novo comentário`;
      const body = [
        "Foi adicionado um comentário numa ocorrência do Support_MS.",
        `Ocorrência: ${ticket.ticketNumber}`,
        `Assunto: ${ticket.title}`,
        "",
        comment,
        "",
        "Entre no Support_MS para consultar o histórico completo.",
      ].join("\n");
      await Promise.all([...recipients].map((email) => this.mail.sendTicketNotification(email, subject, body)));
    } catch {
      // A falha de uma notificação não altera o comentário já registado.
    }
  }

  private async ensureAccess(user: AuthenticatedUser, ticketId: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        assignedOperator: { select: { id: true, name: true, email: true } },
        department: true, sector: true,
        activities: { orderBy: { createdAt: "asc" }, include: { author: { select: { id: true, name: true, role: true } } } },
      },
    });
    if (!ticket) throw new NotFoundException("Ticket não encontrado.");
    if (user.role === UserRole.requester && ticket.requesterId !== user.id) throw new ForbiddenException("Não pode consultar este ticket.");
    if (user.role === UserRole.operator && ticket.assignedOperatorId !== user.id) throw new ForbiddenException("Ticket não atribuído a este técnico.");
    return ticket;
  }

  async create(user: AuthenticatedUser, dto: CreateTicketDto) {
    const department = await this.prisma.department.findFirst({ where: { id: dto.departmentId, active: true } });
    if (!department) throw new BadRequestException("Departamento inválido ou inactivo.");
    if (dto.sectorId) {
      const sector = await this.prisma.sector.findFirst({ where: { id: dto.sectorId, departmentId: dto.departmentId, active: true } });
      if (!sector) throw new BadRequestException("O sector não pertence ao departamento seleccionado.");
    }
    const ticketNumber = "SUP-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + randomBytes(3).toString("hex").toUpperCase();
    const created = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.create({
        data: {
          ticketNumber, title: dto.title.trim(), description: dto.description.trim(),
          category: dto.category?.trim(), requesterId: user.id, departmentId: dto.departmentId, priority: TicketPriority.media,
          sectorId: dto.sectorId, sectorName: dto.sectorName?.trim(), equipmentType: dto.equipmentType?.trim(),
          equipmentBrand: dto.equipmentBrand?.trim(), equipmentModel: dto.equipmentModel?.trim(),
          equipmentIdentifier: dto.equipmentIdentifier?.trim(), location: dto.location?.trim(),
        },
      });
      await this.sla.attachPolicy(tx, ticket.id, TicketPriority.media, ticket.createdAt);
      await tx.ticketActivity.create({
        data: { ticketId: ticket.id, authorId: user.id, type: TicketActivityType.created, content: "Ticket registado." },
      });
      await tx.auditLog.create({
        data: { actorId: user.id, action: "ticket.created", entityType: "ticket", entityId: ticket.id, afterData: { ticketNumber, status: ticket.status } },
      });
      return ticket;
    });
    await this.notifyTicket(created.id, "created");
    return created;
  }

  async list(user: AuthenticatedUser, query: ListTicketsQueryDto) {
    const where: Prisma.TicketWhereInput = {
      ...(user.role === UserRole.requester ? { requesterId: user.id } : {}),
      ...(user.role === UserRole.operator ? { assignedOperatorId: user.id } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
    };
    return this.prisma.ticket.findMany({
      where, orderBy: { createdAt: "desc" }, take: 100,
      select: {
        id: true, ticketNumber: true, title: true, description: true, category: true, status: true,
        priority: true, location: true, sectorName: true, equipmentType: true, equipmentBrand: true,
        equipmentModel: true, equipmentIdentifier: true, diagnosis: true, intervention: true,
        firstResponseAt: true, resolvedAt: true, closedAt: true, reopenedAt: true,
        createdAt: true, updatedAt: true,
        requester: { select: { id: true, name: true } },
        assignedOperator: { select: { id: true, name: true } },
        department: { select: { id: true, name: true, organizationalUnit: { select: { id: true, name: true, acronym: true } } } },
        sector: { select: { id: true, name: true } },
      },
    });
  }

  async get(user: AuthenticatedUser, id: string) { return this.ensureAccess(user, id); }

  async addActivity(user: AuthenticatedUser, id: string, dto: CreateActivityDto) {
    await this.ensureAccess(user, id);
    const activity = await this.prisma.$transaction(async (tx) => {
      const created = await tx.ticketActivity.create({
        data: { ticketId: id, authorId: user.id, type: TicketActivityType.comment, content: dto.content.trim() },
      });
      await tx.auditLog.create({ data: { actorId: user.id, action: "ticket.comment_added", entityType: "ticket", entityId: id } });
      return created;
    });
    await this.notifyComment(id, user.id, user.role, dto.content.trim());
    return activity;
  }

  async addDiagnosis(user: AuthenticatedUser, id: string, content: string) {
    await this.ensureAccess(user, id);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.update({ where: { id }, data: { diagnosis: content.trim() } });
      await tx.ticketActivity.create({ data: { ticketId: id, authorId: user.id, type: TicketActivityType.diagnosis, content: content.trim() } });
      await tx.auditLog.create({ data: { actorId: user.id, action: "ticket.diagnosis_added", entityType: "ticket", entityId: id } });
      return updated;
    });
  }

  async addIntervention(user: AuthenticatedUser, id: string, content: string) {
    await this.ensureAccess(user, id);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.update({ where: { id }, data: { intervention: content.trim() } });
      await tx.ticketActivity.create({ data: { ticketId: id, authorId: user.id, type: TicketActivityType.intervention, content: content.trim() } });
      await tx.auditLog.create({ data: { actorId: user.id, action: "ticket.intervention_added", entityType: "ticket", entityId: id } });
      return updated;
    });
  }

  async updateStatus(user: AuthenticatedUser, id: string, dto: UpdateTicketStatusDto) {
    const ticket = await this.ensureAccess(user, id);
    if (ticket.status === TicketStatus.fechado) throw new BadRequestException("Ticket encerrado; o solicitante deve reabri-lo.");
    if (dto.status === TicketStatus.fechado) throw new BadRequestException("Apenas o solicitante pode confirmar o encerramento.");
    if (dto.status === TicketStatus.resolvido && (user.role !== UserRole.operator || ticket.assignedOperatorId !== user.id)) {
      throw new ForbiddenException("Apenas o técnico atribuído pode marcar a ocorrência como resolvida.");
    }
    const allowedFrom: Record<TicketStatus, TicketStatus[]> = {
      [TicketStatus.aberto]: [],
      [TicketStatus.pendente]: [TicketStatus.aberto, TicketStatus.em_progresso, TicketStatus.pendente],
      [TicketStatus.em_progresso]: [TicketStatus.aberto, TicketStatus.pendente, TicketStatus.em_progresso],
      [TicketStatus.resolvido]: [TicketStatus.em_progresso],
      [TicketStatus.fechado]: [],
    };
    if (!allowedFrom[dto.status]?.includes(ticket.status)) {
      throw new BadRequestException("Transição de estado não permitida para o estado actual do ticket.");
    }
    if (user.role === UserRole.operator && ticket.assignedOperatorId !== user.id) throw new ForbiddenException();
    if (dto.status === TicketStatus.resolvido && !dto.intervention?.trim()) {
      throw new BadRequestException("Registe a intervenção antes de marcar como resolvido.");
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      if (dto.intervention?.trim()) {
        await tx.ticketActivity.create({ data: { ticketId: id, authorId: user.id, type: TicketActivityType.intervention, content: dto.intervention.trim() } });
      }
      const updated = await tx.ticket.update({
        where: { id }, data: {
          status: dto.status,
          ...(dto.intervention?.trim() ? { intervention: dto.intervention.trim() } : {}),
          ...(dto.status === TicketStatus.resolvido ? { resolvedAt: now } : { resolvedAt: null }),
          ...((dto.status === TicketStatus.em_progresso || dto.status === TicketStatus.resolvido) && !ticket.firstResponseAt ? { firstResponseAt: now } : {}),
        },
      });
      if ((dto.status === TicketStatus.em_progresso || dto.status === TicketStatus.resolvido) && !ticket.firstResponseAt) {
        await tx.ticketSla.updateMany({ where: { ticketId: id, responseMetAt: null }, data: { responseMetAt: now } });
      }
      if (dto.status === TicketStatus.resolvido) {
        await tx.ticketSla.updateMany({ where: { ticketId: id }, data: { resolutionMetAt: now } });
      }
      await tx.ticketActivity.create({ data: { ticketId: id, authorId: user.id, type: TicketActivityType.status, content: "Estado alterado para " + dto.status + "." } });
      await tx.auditLog.create({
        data: { actorId: user.id, action: "ticket.status_changed", entityType: "ticket", entityId: id, beforeData: { status: ticket.status }, afterData: { status: updated.status } },
      });
      return updated;
    });
    if (dto.status === TicketStatus.resolvido) await this.notifyTicket(id, "resolved");
    return updated;
  }

  async updatePriority(actor: AuthenticatedUser, id: string, priority: TicketPriority) {
    return this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findUnique({ where: { id } });
      if (!ticket) throw new NotFoundException("Ticket não encontrado.");
      const updated = await tx.ticket.update({ where: { id }, data: { priority } });
      await this.sla.attachPolicy(tx, id, priority, ticket.createdAt);
      await tx.ticketActivity.create({
        data: { ticketId: id, authorId: actor.id, type: TicketActivityType.priority, content: "Prioridade alterada para " + priority + "." },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id, action: "ticket.priority_changed", entityType: "ticket", entityId: id,
          beforeData: { priority: ticket.priority }, afterData: { priority },
        },
      });
      return updated;
    });
  }

  async assign(actor: AuthenticatedUser, id: string, operatorId: string) {
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const ticket = await tx.ticket.findUnique({ where: { id } });
        if (!ticket) throw new NotFoundException("Ticket não encontrado.");
        const nonAssignableStatuses: TicketStatus[] = [TicketStatus.resolvido, TicketStatus.fechado];
        if (nonAssignableStatuses.includes(ticket.status)) {
          throw new BadRequestException("Não é possível atribuir um ticket resolvido ou encerrado.");
        }
        const operator = await tx.user.findFirst({
          where: { id: operatorId, role: UserRole.operator, accountStatus: "active" },
          include: { operatorProfile: true },
        });
        if (!operator || !operator.operatorProfile || operator.operatorProfile.availability === "unavailable") {
          throw new BadRequestException("Técnico inexistente, inactivo ou indisponível.");
        }
        const activeCount = await tx.ticket.count({
          where: {
            assignedOperatorId: operatorId,
            id: { not: id },
            status: { in: [TicketStatus.aberto, TicketStatus.pendente, TicketStatus.em_progresso] },
          },
        });
        if (activeCount >= operator.operatorProfile.maxActiveTickets) {
          throw new BadRequestException("O técnico atingiu o limite de tickets activos.");
        }
        const updated = await tx.ticket.update({ where: { id }, data: { assignedOperatorId: operatorId } });
        await tx.ticketActivity.create({
          data: { ticketId: id, authorId: actor.id, type: TicketActivityType.assignment, content: "Ticket atribuído a " + operator.name + "." },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.id, action: "ticket.assigned", entityType: "ticket", entityId: id,
            beforeData: { assignedOperatorId: ticket.assignedOperatorId },
            afterData: { assignedOperatorId: operatorId },
          },
        });
        return updated;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      await this.notifyTicket(id, "assigned");
      return updated;
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2034") {
        throw new ConflictException("A atribuição foi alterada em simultâneo. Actualize a fila e tente novamente.");
      }
      throw error;
    }
  }

  async unassign(actor: AuthenticatedUser, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findUnique({ where: { id } });
      if (!ticket) throw new NotFoundException("Ticket não encontrado.");
      if (ticket.status === TicketStatus.resolvido || ticket.status === TicketStatus.fechado) {
        throw new BadRequestException("Não é possível alterar a atribuição de um ticket resolvido ou encerrado.");
      }
      if (!ticket.assignedOperatorId) return ticket;
      const updated = await tx.ticket.update({ where: { id }, data: { assignedOperatorId: null } });
      await tx.ticketActivity.create({
        data: { ticketId: id, authorId: actor.id, type: TicketActivityType.assignment, content: "A atribuição do ticket foi removida." },
      });
      await tx.auditLog.create({
        data: { actorId: actor.id, action: "ticket.unassigned", entityType: "ticket", entityId: id,
          beforeData: { assignedOperatorId: ticket.assignedOperatorId }, afterData: { assignedOperatorId: null } },
      });
      return updated;
    });
  }

  async confirmResolution(user: AuthenticatedUser, id: string) {
    const ticket = await this.ensureAccess(user, id);
    if (ticket.requesterId !== user.id) throw new ForbiddenException();
    if (ticket.status !== TicketStatus.resolvido) throw new BadRequestException("Só pode confirmar um ticket marcado como resolvido.");
    const updated = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.ticket.updateMany({ where: { id, requesterId: user.id, status: TicketStatus.resolvido }, data: { status: TicketStatus.fechado, closedAt: new Date() } });
      if (changed.count !== 1) throw new ConflictException("O ticket foi alterado em simultâneo. Actualize e tente novamente.");
      const updated = await tx.ticket.findUniqueOrThrow({ where: { id } });
      await tx.ticketActivity.create({ data: { ticketId: id, authorId: user.id, type: TicketActivityType.resolution_confirmed, content: "Solicitante confirmou a resolução e encerrou o ticket." } });
      await tx.auditLog.create({ data: { actorId: user.id, action: "ticket.resolution_confirmed", entityType: "ticket", entityId: id } });
      return updated;
    });
    await this.notifyTicket(id, "closed");
    return updated;
  }

  async reopen(user: AuthenticatedUser, id: string) {
    const ticket = await this.ensureAccess(user, id);
    if (ticket.requesterId !== user.id) throw new ForbiddenException();
    if (ticket.status !== TicketStatus.fechado) throw new BadRequestException("Apenas tickets encerrados podem ser reabertos.");
    const updated = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.ticket.updateMany({ where: { id, requesterId: user.id, status: TicketStatus.fechado }, data: { status: TicketStatus.aberto, resolvedAt: null, closedAt: null, reopenedAt: new Date() } });
      if (changed.count !== 1) throw new ConflictException("O ticket foi alterado em simultâneo. Actualize e tente novamente.");
      const updated = await tx.ticket.findUniqueOrThrow({ where: { id } });
      await tx.ticketSla.updateMany({ where: { ticketId: id }, data: { resolutionMetAt: null } });
      await tx.ticketActivity.create({ data: { ticketId: id, authorId: user.id, type: TicketActivityType.reopened, content: "Solicitante reabriu o ticket." } });
      await tx.auditLog.create({ data: { actorId: user.id, action: "ticket.reopened", entityType: "ticket", entityId: id } });
      return updated;
    });
    await this.notifyTicket(id, "reopened", user.role);
    return updated;
  }
}