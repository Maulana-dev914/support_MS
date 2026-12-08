import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { TicketsController } from "./tickets.controller";
import { TicketsService } from "./tickets.service";
import { SlaModule } from "../sla/sla.module";
import { MailModule } from "../mail/mail.module";
@Module({
  imports: [AuthModule, SlaModule, MailModule],
  controllers: [TicketsController],
  providers: [TicketsService],
})
export class TicketsModule {}