import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { AuthenticatedUser } from "../auth/auth.types";
import { CreateCalendarDto, CreateHolidayDto, CreateSlaPolicyDto, UpdateSlaPolicyDto, UpsertBusinessHourDto } from "./sla.dto";
import { SlaService } from "./sla.service";
@Controller("sla")
@UseGuards(AccessTokenGuard, RolesGuard)
export class SlaController {
  constructor(private readonly sla: SlaService) {}
  @Get("policies") @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  policies() { return this.sla.listPolicies(); }
  @Post("policies") @Roles(UserRole.manager, UserRole.admin)
  createPolicy(@Body() dto: CreateSlaPolicyDto) { return this.sla.createPolicy(dto); }
  @Patch("policies/:id") @Roles(UserRole.manager, UserRole.admin)
  updatePolicy(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateSlaPolicyDto) { return this.sla.updatePolicy(id, dto); }
  @Get("calendars") @Roles(UserRole.manager, UserRole.admin)
  calendars() { return this.sla.listCalendars(); }
  @Post("calendars") @Roles(UserRole.manager, UserRole.admin)
  createCalendar(@Body() dto: CreateCalendarDto) { return this.sla.createCalendar(dto); }
  @Post("calendars/:id/hours") @Roles(UserRole.manager, UserRole.admin)
  setHours(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpsertBusinessHourDto) { return this.sla.setBusinessHour(id, dto); }
  @Post("calendars/:id/holidays") @Roles(UserRole.manager, UserRole.admin)
  addHoliday(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateHolidayDto) { return this.sla.addHoliday(id, dto); }
  @Get("tickets/:id") @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  ticketSla(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string) { return this.sla.ticketStatus(user, id); }
}