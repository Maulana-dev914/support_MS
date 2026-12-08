import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthenticatedUser } from "../auth/auth.types";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { CreateUserDto, UpdateOperatorProfileDto, UpdateSelfProfileDto, UpdateUserDto } from "./users.dto";
import { UsersService } from "./users.service";
@Controller("users")
@UseGuards(AccessTokenGuard, RolesGuard)
@Roles(UserRole.admin, UserRole.manager)
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get() list(@Query("q") q?: string) { return this.users.list(q); }
  @Patch("me") @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  updateSelfProfile(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateSelfProfileDto) { return this.users.updateSelfProfile(user, dto); }
  @Post() @Roles(UserRole.admin, UserRole.manager) create(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateUserDto) { return this.users.create(dto, actor); }
  @Patch(":id") @Roles(UserRole.admin, UserRole.manager) update(@CurrentUser() actor: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) { return this.users.update(id, dto, actor); }
  @Patch(":id/operator-profile") @Roles(UserRole.admin, UserRole.manager) updateOperatorProfile(@CurrentUser() actor: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateOperatorProfileDto) { return this.users.updateOperatorProfile(id, dto, actor); }
}