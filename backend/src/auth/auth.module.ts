import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AccessTokenGuard } from "./access-token.guard";
import { RolesGuard } from "./roles.guard";
import { MailModule } from "../mail/mail.module";
@Module({
  imports: [MailModule],
  controllers: [AuthController],
  providers: [AuthService, AccessTokenGuard, RolesGuard],
  exports: [AccessTokenGuard, RolesGuard, AuthService],
})
export class AuthModule {}