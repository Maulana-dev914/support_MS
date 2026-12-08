import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, TicketPriority, UserRole } from "@prisma/client";
import { AuthenticatedUser } from "../auth/auth.types";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCalendarDto, CreateHolidayDto, CreateSlaPolicyDto, UpdateSlaPolicyDto, UpsertBusinessHourDto } from "./sla.dto";
type CalendarData = { timezone: string; hours: Array<{ weekday: number; startTime: string; endTime: string; active: boolean }>; holidays: Array<{ date: Date }> };
@Injectable()
export class SlaService {
  constructor(private readonly prisma: PrismaService) {}
  listPolicies() {
    return this.prisma.slaPolicy.findMany({ where: { active: true }, orderBy: { priority: "asc" }, include: { businessCalendar: { select: { id: true, name: true, timezone: true } } } });
  }
  async createPolicy(dto: CreateSlaPolicyDto) {
    if (dto.businessCalendarId && !await this.prisma.businessCalendar.findUnique({ where: { id: dto.businessCalendarId } })) throw new NotFoundException("Calendário não encontrado.");
    try { return await this.prisma.slaPolicy.create({ data: dto, include: { businessCalendar: true } }); }
    catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new ConflictException("Já existe uma política para esta prioridade."); throw error; }
  }
  async updatePolicy(id: string, dto: UpdateSlaPolicyDto) {
    if (!await this.prisma.slaPolicy.findUnique({ where: { id } })) throw new NotFoundException("Política SLA não encontrada.");
    if (dto.businessCalendarId && !await this.prisma.businessCalendar.findUnique({ where: { id: dto.businessCalendarId } })) throw new NotFoundException("Calendário não encontrado.");
    return this.prisma.slaPolicy.update({ where: { id }, data: dto, include: { businessCalendar: true } });
  }
  listCalendars() {
    return this.prisma.businessCalendar.findMany({ where: { active: true }, orderBy: { name: "asc" }, include: { hours: { orderBy: { weekday: "asc" } }, holidays: { orderBy: { date: "asc" } } } });
  }
  async createCalendar(dto: CreateCalendarDto) {
    try { new Intl.DateTimeFormat("en", { timeZone: dto.timezone }); }
    catch { throw new BadRequestException("Fuso horário IANA inválido."); }
    return this.prisma.businessCalendar.create({ data: { name: dto.name.trim(), timezone: dto.timezone } });
  }
  async setBusinessHour(id: string, dto: UpsertBusinessHourDto) {
    if (!await this.prisma.businessCalendar.findUnique({ where: { id } })) throw new NotFoundException("Calendário não encontrado.");
    if (dto.startTime >= dto.endTime) throw new BadRequestException("A hora inicial deve ser anterior à hora final.");
    return this.prisma.businessHour.upsert({
      where: { calendarId_weekday: { calendarId: id, weekday: dto.weekday } },
      create: { calendarId: id, weekday: dto.weekday, startTime: dto.startTime, endTime: dto.endTime, active: dto.active ?? true },
      update: { startTime: dto.startTime, endTime: dto.endTime, active: dto.active ?? true },
    });
  }
  async addHoliday(id: string, dto: CreateHolidayDto) {
    if (!await this.prisma.businessCalendar.findUnique({ where: { id } })) throw new NotFoundException("Calendário não encontrado.");
    const date = new Date(dto.date);
    if (Number.isNaN(date.getTime())) throw new BadRequestException("Data de feriado inválida.");
    try { return await this.prisma.holiday.create({ data: { calendarId: id, date, name: dto.name.trim() } }); }
    catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new ConflictException("Este feriado já está registado."); throw error; }
  }
  private async addWorkingMinutes(start: Date, minutes: number, calendar?: CalendarData | null): Promise<Date> {
    if (!calendar) return new Date(start.getTime() + minutes * 60_000);
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: calendar.timezone, year: "numeric", month: "2-digit", day: "2-digit",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
    const holidays = new Set(calendar.holidays.map((h) => h.date.toISOString().slice(0, 10)));
    const hours = new Map(calendar.hours.filter((h) => h.active).map((h) => [h.weekday, h]));
    let cursor = new Date(Math.ceil(start.getTime() / 60_000) * 60_000);
    let remaining = minutes;
    const limit = cursor.getTime() + 370 * 24 * 60 * 60_000;
    while (remaining > 0 && cursor.getTime() <= limit) {
      const parts = Object.fromEntries(formatter.formatToParts(cursor).map((p) => [p.type, p.value]));
      const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
      const dayKey = parts.year + "-" + parts.month + "-" + parts.day;
      const hour = Number(parts.hour), minute = Number(parts.minute), current = hour * 60 + minute;
      const window = hours.get(weekday);
      if (window && !holidays.has(dayKey)) {
        const [sh, sm] = window.startTime.split(":").map(Number);
        const [eh, em] = window.endTime.split(":").map(Number);
        if (current >= sh * 60 + sm && current < eh * 60 + em) remaining--;
      }
      cursor = new Date(cursor.getTime() + 60_000);
    }
    if (remaining > 0) throw new BadRequestException("O calendário não tem horas úteis suficientes para calcular este prazo.");
    return cursor;
  }
  async attachPolicy(tx: Prisma.TransactionClient, ticketId: string, priority: TicketPriority, createdAt: Date) {
    const policy = await tx.slaPolicy.findFirst({ where: { priority, active: true }, include: { businessCalendar: { include: { hours: true, holidays: true } } } });
    if (!policy) { await tx.ticketSla.deleteMany({ where: { ticketId } }); return null; }
    const responseDueAt = await this.addWorkingMinutes(createdAt, policy.responseTargetMinutes, policy.businessCalendar);
    const resolutionDueAt = await this.addWorkingMinutes(createdAt, policy.resolutionTargetMinutes, policy.businessCalendar);
    return tx.ticketSla.upsert({
      where: { ticketId },
      create: { ticketId, policyId: policy.id, responseDueAt, resolutionDueAt },
      update: { policyId: policy.id, responseDueAt, resolutionDueAt, responseMetAt: null, resolutionMetAt: null, pausedAt: null, accumulatedPauseMinutes: 0 },
    });
  }
  async ticketStatus(user: AuthenticatedUser, id: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id }, include: { sla: { include: { policy: true } } } });
    if (!ticket) throw new NotFoundException("Ticket não encontrado.");
    if (user.role === UserRole.requester && ticket.requesterId !== user.id) throw new ForbiddenException("Não pode consultar este SLA.");
    if (user.role === UserRole.operator && ticket.assignedOperatorId !== user.id) throw new ForbiddenException("Ticket não atribuído a este técnico.");
    if (!ticket.sla) return { configured: false, message: "Não existe política SLA activa para a prioridade deste ticket." };
    const now = new Date();
    return {
      configured: true, priority: ticket.priority, policy: ticket.sla.policy,
      responseDueAt: ticket.sla.responseDueAt, resolutionDueAt: ticket.sla.resolutionDueAt,
      responseMetAt: ticket.sla.responseMetAt, resolutionMetAt: ticket.sla.resolutionMetAt,
      responseBreached: !ticket.sla.responseMetAt && now > ticket.sla.responseDueAt,
      resolutionBreached: !ticket.sla.resolutionMetAt && !ticket.resolvedAt && now > ticket.sla.resolutionDueAt,
    };
  }
}