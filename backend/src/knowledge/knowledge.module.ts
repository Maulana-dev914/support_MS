import { Module } from "@nestjs/common";
import { KnowledgeController } from "./knowledge.controller";
import { AuthModule } from "../auth/auth.module";
import { KnowledgeService } from "./knowledge.service";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { RolesGuard } from "../auth/roles.guard";
@Module({ controllers: [KnowledgeController], providers: [KnowledgeService] })
export class KnowledgeModule {}