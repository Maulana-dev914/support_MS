import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { ReportsService } from "./reports.service";
@Controller("reports")
@UseGuards(AccessTokenGuard, RolesGuard)
@Roles(UserRole.manager, UserRole.admin)
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}
  @Get("summary") summary(@Query("from") from?: string, @Query("to") to?: string, @Query("category") category?: string) {
    return this.reports.summary(from, to, category);
  }
}