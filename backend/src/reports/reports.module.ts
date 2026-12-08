import { Module } from "@nestjs/common";
import { ReportsController } from "./reports.controller";
import { AuthModule } from "../auth/auth.module";
import { ReportsService } from "./reports.service";
@Module({ imports: [AuthModule], controllers: [ReportsController], providers: [ReportsService] })
export class ReportsModule {}