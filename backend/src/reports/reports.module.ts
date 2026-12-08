import { Module } from "@nestjs/common";
import { ReportsController } from "./reports.controller";
import { AuthModule } from "../auth/auth.module";
import { ReportsService } from "./reports.service";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { RolesGuard } from "../auth/roles.guard";
@Module({ controllers: [ReportsController], providers: [ReportsService] })
export class ReportsModule {}