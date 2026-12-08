import { Module } from "@nestjs/common";
import { KnowledgeController } from "./knowledge.controller";
import { KnowledgeService } from "./knowledge.service";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { RolesGuard } from "../auth/roles.guard";
@Module({ controllers: [KnowledgeController], providers: [KnowledgeService, AccessTokenGuard, RolesGuard] })
export class KnowledgeModule {}