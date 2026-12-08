import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}
  async summary(from?: string, to?: string, category?: string) {
    const start = from ? new Date(from) : undefined;
    const end = to ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(to) ? `${to}T23:59:59.999Z` : to) : undefined;
    if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) {
      throw new BadRequestException("Intervalo de datas inválido.");
    }
    if (start && end && start > end) throw new BadRequestException("A data inicial deve anteceder a data final.");
    const createdAt = { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) };
    const categoryFilter = category?.trim() === "Não classificada" ? { category: null } : category?.trim() ? { category: category.trim() } : {};
    const where = { ...((start || end) ? { createdAt } : {}), ...categoryFilter };
    const now = new Date();
    const atRiskUntil = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const [total, byStatus, byPriority, byDepartment, byOperator, byCategory, resolved, closed, open, slaAtRiskTickets] = await Promise.all([
      this.prisma.ticket.count({ where }),
      this.prisma.ticket.groupBy({ by: ["status"], where, _count: { _all: true } }),
      this.prisma.ticket.groupBy({ by: ["priority"], where, _count: { _all: true } }),
      this.prisma.ticket.groupBy({ by: ["departmentId"], where, _count: { _all: true } }),
      this.prisma.ticket.groupBy({ by: ["assignedOperatorId"], where: { ...where, assignedOperatorId: { not: null } }, _count: { _all: true } }),
      this.prisma.ticket.groupBy({ by: ["category"], where, _count: { _all: true } }),
      this.prisma.ticket.count({ where: { ...where, resolvedAt: { not: null } } }),
      this.prisma.ticket.count({ where: { ...where, closedAt: { not: null } } }),
      this.prisma.ticket.count({ where: { ...where, status: { in: ["aberto", "pendente", "em_progresso"] } } }),
      this.prisma.ticketSla.findMany({
        where: {
          ticket: { is: { status: { in: ["aberto", "pendente", "em_progresso"] }, ...(start || end ? { createdAt } : {}), ...categoryFilter } },
          OR: [
            { responseMetAt: null, responseDueAt: { lte: atRiskUntil } },
            { resolutionMetAt: null, resolutionDueAt: { lte: atRiskUntil } },
          ],
        },
        select: { ticketId: true }, distinct: ["ticketId"],
      }),
    ]);
    const departmentIds = byDepartment.map((x) => x.departmentId);
    const operatorIds = byOperator.map((x) => x.assignedOperatorId).filter((x): x is string => Boolean(x));
    const [departments, operators] = await Promise.all([
      this.prisma.department.findMany({ where: { id: { in: departmentIds } }, select: { id: true, name: true } }),
      this.prisma.user.findMany({ where: { id: { in: operatorIds } }, select: { id: true, name: true } }),
    ]);
    return {
      generatedAt: new Date().toISOString(), period: { from: start?.toISOString() ?? null, to: end?.toISOString() ?? null },
      totals: { total, open, resolved, closed, slaAtRisk: slaAtRiskTickets.length },
      byStatus: byStatus.map((x) => ({ status: x.status, count: x._count._all })),
      byPriority: byPriority.map((x) => ({ priority: x.priority, count: x._count._all })),
      byCategory: byCategory.map((x) => ({ category: x.category ?? "Não classificada", count: x._count._all })),
      byDepartment: byDepartment.map((x) => ({ departmentId: x.departmentId, department: departments.find((d) => d.id === x.departmentId)?.name ?? "Departamento", count: x._count._all })),
      byOperator: byOperator.map((x) => ({ operatorId: x.assignedOperatorId, operator: operators.find((o) => o.id === x.assignedOperatorId)?.name ?? "Técnico", count: x._count._all })),
    };
  }
}