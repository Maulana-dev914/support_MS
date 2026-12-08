import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma/prisma.module";
import { OrganizationModule } from "./organization/organization.module";
import { TicketsModule } from "./tickets/tickets.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [PrismaModule, HealthModule, AuthModule, UsersModule, TicketsModule, OrganizationModule],
})
export class AppModule {}
