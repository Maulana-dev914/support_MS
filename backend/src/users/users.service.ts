import { ConflictException, Injectable, NotFoundException, BadRequestException, ForbiddenException } from "@nestjs/common";
import { TicketStatus } from "@prisma/client";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";
import { CreateUserDto, UpdateOperatorProfileDto, UpdateSelfProfileDto, UpdateUserDto } from "./users.dto";
import { AuthenticatedUser } from "../auth/auth.types";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  list(q?: string) {
    return this.prisma.user.findMany({
      where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {},
      orderBy: { createdAt: "desc" }, take: 200,
      select: {
        id: true, name: true, email: true, role: true, accountStatus: true,
        phone: true, jobTitle: true,
        department: { select: { id: true, name: true, organizationalUnit: { select: { id: true, name: true, acronym: true } } } },
        sector: { select: { id: true, name: true } },
        operatorProfile: { select: { availability: true, maxActiveTickets: true, specialties: { select: { specialty: true } } } },
        createdAt: true, lastLoginAt: true,
      },
    });
  }

  async create(dto: CreateUserDto, actor: AuthenticatedUser) {
    if (actor.role === "manager" && dto.role !== "operator") throw new ForbiddenException("Gestores só podem criar contas de técnico.");
    if (dto.departmentId) {
      const department = await this.prisma.department.findFirst({ where: { id: dto.departmentId, active: true } });
      if (!department) throw new BadRequestException("Departamento inválido ou inactivo.");
    }
    if (dto.sectorId) {
      const sector = await this.prisma.sector.findFirst({
        where: { id: dto.sectorId, departmentId: dto.departmentId, active: true },
      });
      if (!sector) throw new BadRequestException("O sector não pertence ao departamento.");
    }

    const passwordHash = await argon2.hash(dto.temporaryPassword, {
      type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
    });
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: dto.name.trim(), email: dto.email.trim().toLowerCase(),
            passwordHash, role: dto.role, accountStatus: "active",
            departmentId: dto.departmentId, sectorId: dto.sectorId,
            phone: dto.phone, jobTitle: dto.jobTitle,
          },
          select: { id: true, name: true, email: true, role: true, accountStatus: true, createdAt: true },
        });
        if (dto.role === "operator") await tx.operatorProfile.create({ data: { userId: user.id } });
        return user;
      });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
        throw new ConflictException("Já existe uma conta com este e-mail.");
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException("Utilizador não encontrado.");
      if (actor.role === "manager" && (existing.role !== "operator" || (dto.role && dto.role !== "operator"))) throw new ForbiddenException("Gestores só podem gerir contas de técnico.");

      if (existing.role === "admin" && existing.accountStatus === "active" &&
          ((dto.accountStatus && dto.accountStatus !== "active") || (dto.role && dto.role !== "admin"))) {
        const activeAdmins = await tx.user.count({ where: { role: "admin", accountStatus: "active" } });
        if (activeAdmins <= 1) {
          throw new BadRequestException("Não é possível remover ou suspender o último administrador activo.");
        }
      }

      if (dto.departmentId) {
        const department = await tx.department.findFirst({ where: { id: dto.departmentId, active: true } });
        if (!department) throw new BadRequestException("Departamento inválido ou inactivo.");
      }
      if (dto.sectorId) {
        const targetDepartmentId = dto.departmentId ?? existing.departmentId;
        if (!targetDepartmentId) throw new BadRequestException("Seleccione o departamento antes do sector.");
        const sector = await tx.sector.findFirst({
          where: { id: dto.sectorId, departmentId: targetDepartmentId, active: true },
        });
        if (!sector) throw new BadRequestException("O sector não pertence ao departamento.");
      }

      if (dto.role && dto.role !== "operator" && existing.role === "operator") {
        const activeTickets = await tx.ticket.count({
          where: {
            assignedOperatorId: id,
            status: { in: [TicketStatus.aberto, TicketStatus.pendente, TicketStatus.em_progresso] },
          },
        });
        if (activeTickets > 0) {
          throw new BadRequestException("Transfira os tickets activos antes de retirar o perfil de técnico.");
        }
      }

      const updated = await tx.user.update({
        where: { id },
        data: {
          name: dto.name?.trim(), role: dto.role, accountStatus: dto.accountStatus,
          departmentId: dto.departmentId, sectorId: dto.sectorId,
          phone: dto.phone, jobTitle: dto.jobTitle,
        },
        select: {
          id: true, name: true, email: true, role: true, accountStatus: true,
          departmentId: true, sectorId: true, updatedAt: true,
        },
      });
      if (dto.role === "operator" && existing.role !== "operator") {
        await tx.operatorProfile.upsert({ where: { userId: id }, create: { userId: id }, update: {} });
      }
      if (dto.role && dto.role !== "operator" && existing.role === "operator") {
        await tx.operatorProfile.deleteMany({ where: { userId: id } });
      }
      if (dto.accountStatus && dto.accountStatus !== "active") {
        await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
      }
      return updated;
    }, { isolationLevel: "Serializable" });
  }
  async updateOperatorProfile(id: string, dto: UpdateOperatorProfileDto, actor: AuthenticatedUser) {
    const user = await this.prisma.user.findUnique({ where: { id }, include: { operatorProfile: true } });
    if (!user || user.role !== "operator" || !user.operatorProfile) throw new NotFoundException("Perfil de técnico não encontrado.");
    if (dto.maxActiveTickets !== undefined) {
      const active = await this.prisma.ticket.count({
        where: { assignedOperatorId: id, status: { in: [TicketStatus.aberto, TicketStatus.pendente, TicketStatus.em_progresso] } },
      });
      if (dto.maxActiveTickets < active) throw new BadRequestException("O limite não pode ser inferior ao número de tickets activos atribuídos.");
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.operatorProfile.update({
        where: { userId: id },
        data: { availability: dto.availability, maxActiveTickets: dto.maxActiveTickets },
      });
      if (dto.specialties) {
        await tx.operatorSpecialty.deleteMany({ where: { userId: id } });
        if (dto.specialties.length) {
          await tx.operatorSpecialty.createMany({ data: dto.specialties.map((specialty) => ({ userId: id, specialty: specialty.trim() })).filter((item) => item.specialty.length > 0), skipDuplicates: true });
        }
      }
      const profile = await tx.operatorProfile.findUnique({ where: { userId: id }, include: { specialties: true } });
      await tx.auditLog.create({ data: { actorId: actor.id, action: "operator.profile_updated", entityType: "user", entityId: id } });
      return profile;
    });
  }

  async updateSelfProfile(actor: AuthenticatedUser, dto: UpdateSelfProfileDto) {
    if (dto.departmentId) {
      const department = await this.prisma.department.findFirst({ where: { id: dto.departmentId, active: true } });
      if (!department) throw new BadRequestException("Departamento inválido ou inactivo.");
    }
    if (dto.sectorId) {
      const targetDepartmentId = dto.departmentId ?? (await this.prisma.user.findUnique({ where: { id: actor.id }, select: { departmentId: true } }))?.departmentId;
      if (!targetDepartmentId) throw new BadRequestException("Seleccione o departamento antes do sector.");
      const sector = await this.prisma.sector.findFirst({ where: { id: dto.sectorId, departmentId: targetDepartmentId, active: true } });
      if (!sector) throw new BadRequestException("O sector não pertence ao departamento.");
    }
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: actor.id },
        data: { name: dto.name?.trim(), departmentId: dto.departmentId, sectorId: dto.sectorId, phone: dto.phone, jobTitle: dto.jobTitle },
        include: { department: { include: { organizationalUnit: true } }, sector: true },
      });
      await tx.auditLog.create({ data: { actorId: actor.id, action: "user.profile_updated", entityType: "user", entityId: actor.id } });
      return {
        id: updated.id, name: updated.name, email: updated.email, role: updated.role,
        departmentId: updated.departmentId ?? "", departmentName: updated.department?.name ?? "",
        sectorId: updated.sectorId ?? "", sectorName: updated.sector?.name ?? "",
        facultyId: updated.department?.organizationalUnit.id ?? "",
        facultyName: updated.department?.organizationalUnit.name ?? "",
        facultyAcronym: updated.department?.organizationalUnit.acronym ?? "",
        phone: updated.phone ?? "", jobTitle: updated.jobTitle ?? "",
      };
    });
  }

}
