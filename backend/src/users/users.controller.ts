import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { CreateUserDto, UpdateUserDto } from "./users.dto";
import { UsersService } from "./users.service";
@Controller("users")
@UseGuards(AccessTokenGuard, RolesGuard)
@Roles(UserRole.admin, UserRole.manager)
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get() list(@Query("q") q?: string) { return this.users.list(q); }
  @Post() @Roles(UserRole.admin) create(@Body() dto: CreateUserDto) { return this.users.create(dto); }
  @Patch(":id") @Roles(UserRole.admin) update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) { return this.users.update(id, dto); }
}