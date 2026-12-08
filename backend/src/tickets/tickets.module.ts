import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { TicketsController } from "./tickets.controller";
import { TicketsService } from "./tickets.service";
import { SlaModule } from "../sla/sla.module";
@Module({
  imports: [AuthModule, SlaModule],
  controllers: [TicketsController],
  providers: [TicketsService],
})
export class TicketsModule {}