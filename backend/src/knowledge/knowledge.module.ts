import { Module } from "@nestjs/common";
import { KnowledgeController } from "./knowledge.controller";
import { AuthModule } from "../auth/auth.module";
import { KnowledgeService } from "./knowledge.service";
@Module({ imports: [AuthModule], controllers: [KnowledgeController], providers: [KnowledgeService] })
export class KnowledgeModule {}