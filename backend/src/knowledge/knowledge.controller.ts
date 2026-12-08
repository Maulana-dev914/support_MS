import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { AuthenticatedUser } from "../auth/auth.types";
import { CreateKnowledgeDto, UpdateKnowledgeDto } from "./knowledge.dto";
import { KnowledgeService } from "./knowledge.service";
@Controller("knowledge")
@UseGuards(AccessTokenGuard, RolesGuard)
export class KnowledgeController {
  constructor(private readonly knowledge: KnowledgeService) {}
  @Get() @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  list(@CurrentUser() user: AuthenticatedUser) { return this.knowledge.list(user); }
  @Get(":id") @Roles(UserRole.requester, UserRole.operator, UserRole.manager, UserRole.admin)
  get(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string) { return this.knowledge.get(user, id); }
  @Post() @Roles(UserRole.operator, UserRole.manager, UserRole.admin)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateKnowledgeDto) { return this.knowledge.create(user, dto); }
  @Patch(":id") @Roles(UserRole.operator, UserRole.manager, UserRole.admin)
  update(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateKnowledgeDto) { return this.knowledge.update(user, id, dto); }
}