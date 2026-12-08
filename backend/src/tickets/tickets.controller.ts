import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { AuthenticatedUser } from "../auth/auth.types";
import { AssignTicketDto, CreateActivityDto, CreateDiagnosisDto, CreateTicketDto, ListTicketsQueryDto, UpdatePriorityDto, UpdateTicketStatusDto } from "./tickets.dto";
import { TicketsService } from "./tickets.service";
@Controller("tickets")
@UseGuards(AccessTokenGuard, RolesGuard)
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}
  @Post() @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTicketDto) { return this.tickets.create(user, dto); }
  @Get() @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListTicketsQueryDto) { return this.tickets.list(user, query); }
  @Get(":id") @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  get(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string) { return this.tickets.get(user, id); }
  @Post(":id/activities") @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  addActivity(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateActivityDto) {
    return this.tickets.addActivity(user, id, dto);
  }
  @Post(":id/diagnosis") @Roles(UserRole.operator, UserRole.manager, UserRole.admin)
  addDiagnosis(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateDiagnosisDto) { return this.tickets.addDiagnosis(user, id, dto.content); }
  @Post(":id/intervention") @Roles(UserRole.operator, UserRole.manager, UserRole.admin)
  addIntervention(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateDiagnosisDto) {
    return this.tickets.addIntervention(user, id, dto.content);
  }
  @Patch(":id/status") @Roles(UserRole.operator, UserRole.manager, UserRole.admin)
  updateStatus(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.tickets.updateStatus(user, id, dto);
  }
  @Patch(":id/priority") @Roles(UserRole.manager, UserRole.admin)
  updatePriority(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdatePriorityDto) { return this.tickets.updatePriority(user, id, dto.priority); }
  @Delete(":id/assignment") @Roles(UserRole.manager, UserRole.admin)
  unassign(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.tickets.unassign(user, id);
  }
  @Patch(":id/assignment") @Roles(UserRole.manager, UserRole.admin)
  assign(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: AssignTicketDto) {
    return this.tickets.assign(user, id, dto.operatorId);
  }
  @Post(":id/confirm-resolution") @Roles(UserRole.requester)
  confirm(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string) { return this.tickets.confirmResolution(user, id); }
  @Post(":id/reopen") @Roles(UserRole.requester)
  reopen(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string) { return this.tickets.reopen(user, id); }
}