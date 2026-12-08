import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { CreateDepartmentDto, CreateSectorDto, CreateUnitDto, UpdateDepartmentDto, UpdateSectorDto, UpdateUnitDto } from "./organization.dto";
import { OrganizationService } from "./organization.service";
@Controller("organization")
@UseGuards(AccessTokenGuard, RolesGuard)
export class OrganizationController {
  constructor(private readonly organization: OrganizationService) {}
  @Get("structure") @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  structure() { return this.organization.structure(); }
  @Post("units") @Roles(UserRole.admin)
  createUnit(@Body() dto: CreateUnitDto) { return this.organization.createUnit(dto); }
  @Post("departments") @Roles(UserRole.admin)
  createDepartment(@Body() dto: CreateDepartmentDto) { return this.organization.createDepartment(dto); }
  @Post("sectors") @Roles(UserRole.admin)
  createSector(@Body() dto: CreateSectorDto) { return this.organization.createSector(dto); }
}