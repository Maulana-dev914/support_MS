import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateDepartmentDto, CreateSectorDto, CreateUnitDto } from "./organization.dto";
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
}