import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateDepartmentDto, CreateSectorDto, CreateUnitDto, UpdateDepartmentDto, UpdateSectorDto, UpdateUnitDto } from "./organization.dto";
@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}
  structure() {
    return this.prisma.organizationalUnit.findMany({
      where: { active: true }, orderBy: { name: "asc" },
      select: { id: true, name: true, acronym: true, departments: {
        where: { active: true }, orderBy: { name: "asc" },
        select: { id: true, name: true, sectors: { where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } } },
      } },
    });
  }
  async createUnit(dto: CreateUnitDto) {
    try {
      return await this.prisma.organizationalUnit.create({ data: { name: dto.name.trim(), acronym: dto.acronym.trim().toUpperCase() } });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new ConflictException("Esta unidade já existe.");
      throw error;
    }
  }
  async createDepartment(dto: CreateDepartmentDto) {
    const unit = await this.prisma.organizationalUnit.findFirst({ where: { id: dto.organizationalUnitId, active: true } });
    if (!unit) throw new NotFoundException("Unidade organizacional não encontrada.");
    try {
      return await this.prisma.department.create({ data: { name: dto.name.trim(), organizationalUnitId: unit.id } });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new ConflictException("Este departamento já existe na unidade.");
      throw error;
    }
  }
  async createSector(dto: CreateSectorDto) {
    const department = await this.prisma.department.findFirst({ where: { id: dto.departmentId, active: true } });
    if (!department) throw new NotFoundException("Departamento não encontrado.");
    try {
      return await this.prisma.sector.create({ data: { name: dto.name.trim(), departmentId: department.id } });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new ConflictException("Este sector já existe no departamento.");
      throw error;
    }
  }
  async updateUnit(id: string, dto: UpdateUnitDto) {
    const existing = await this.prisma.organizationalUnit.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Unidade organizacional não encontrada.");
    try {
      return await this.prisma.organizationalUnit.update({
        where: { id },
        data: { name: dto.name?.trim(), acronym: dto.acronym?.trim().toUpperCase() },
      });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new ConflictException("Já existe uma unidade com esse nome ou sigla.");
      throw error;
    }
  }
  async updateDepartment(id: string, dto: UpdateDepartmentDto) {
    const existing = await this.prisma.department.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Departamento não encontrado.");
    if (dto.organizationalUnitId) {
      const unit = await this.prisma.organizationalUnit.findFirst({ where: { id: dto.organizationalUnitId, active: true } });
      if (!unit) throw new BadRequestException("Unidade organizacional inválida ou inactiva.");
    }
    try {
      return await this.prisma.department.update({
        where: { id }, data: { name: dto.name?.trim(), organizationalUnitId: dto.organizationalUnitId },
      });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new ConflictException("Este departamento já existe na unidade.");
      throw error;
    }
  }
  async updateSector(id: string, dto: UpdateSectorDto) {
    const existing = await this.prisma.sector.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Sector não encontrado.");
    if (dto.departmentId) {
      const department = await this.prisma.department.findFirst({ where: { id: dto.departmentId, active: true } });
      if (!department) throw new BadRequestException("Departamento inválido ou inactivo.");
    }
    try {
      return await this.prisma.sector.update({ where: { id }, data: { name: dto.name?.trim(), departmentId: dto.departmentId } });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new ConflictException("Este sector já existe no departamento.");
      throw error;
    }
  }
  async deactivateUnit(id: string) {
    const unit = await this.prisma.organizationalUnit.findUnique({ where: { id } });
    if (!unit) throw new NotFoundException("Unidade organizacional não encontrada.");
    const departments = await this.prisma.department.findMany({ where: { organizationalUnitId: id, active: true }, select: { id: true } });
    if (departments.length) throw new BadRequestException("Transfira ou desactive primeiro os departamentos desta unidade.");
    return this.prisma.organizationalUnit.update({ where: { id }, data: { active: false } });
  }
  async deactivateDepartment(id: string) {
    const department = await this.prisma.department.findUnique({ where: { id } });
    if (!department) throw new NotFoundException("Departamento não encontrado.");
    const [users, tickets, sectors] = await Promise.all([
      this.prisma.user.count({ where: { departmentId: id } }),
      this.prisma.ticket.count({ where: { departmentId: id } }),
      this.prisma.sector.count({ where: { departmentId: id, active: true } }),
    ]);
    if (users || tickets || sectors) throw new BadRequestException("Transfira utilizadores e tickets e desactive os sectores antes de desactivar o departamento.");
    return this.prisma.department.update({ where: { id }, data: { active: false } });
  }
  async deactivateSector(id: string) {
    const sector = await this.prisma.sector.findUnique({ where: { id } });
    if (!sector) throw new NotFoundException("Sector não encontrado.");
    const [users, tickets] = await Promise.all([
      this.prisma.user.count({ where: { sectorId: id } }),
      this.prisma.ticket.count({ where: { sectorId: id } }),
    ]);
    if (users || tickets) throw new BadRequestException("Transfira os utilizadores e tickets associados antes de desactivar o sector.");
    return this.prisma.sector.update({ where: { id }, data: { active: false } });
  }

}
