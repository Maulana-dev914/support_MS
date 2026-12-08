import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from "class-validator";
import { TicketPriority, TicketStatus } from "@prisma/client";
export class CreateTicketDto {
  @IsString() @MinLength(4) @MaxLength(180) title!: string;
  @IsString() @MinLength(10) @MaxLength(10000) description!: string;
  @IsOptional() @IsString() @MaxLength(80) category?: string;
  @IsUUID() departmentId!: string;
  @IsOptional() @IsUUID() sectorId?: string;
  @IsOptional() @IsString() @MaxLength(120) sectorName?: string;
  @IsOptional() @IsString() @MaxLength(160) equipmentType?: string;
  @IsOptional() @IsString() @MaxLength(120) equipmentBrand?: string;
  @IsOptional() @IsString() @MaxLength(120) equipmentModel?: string;
  @IsOptional() @IsString() @MaxLength(160) equipmentIdentifier?: string;
  @IsOptional() @IsString() @MaxLength(240) location?: string;
}
export class CreateDiagnosisDto {
  @IsString() @MinLength(1) @MaxLength(5000) content!: string;
}
export class CreateActivityDto {
  @IsString() @MinLength(1) @MaxLength(5000) content!: string;
}
export class UpdateTicketStatusDto {
  @IsEnum(TicketStatus) status!: TicketStatus;
  @IsOptional() @IsString() @MaxLength(5000) intervention?: string;
}
export class UpdatePriorityDto {
  @IsEnum(TicketPriority) priority!: TicketPriority;
}
export class AssignTicketDto {
  @IsUUID() operatorId!: string;
}
export class ListTicketsQueryDto {
  @IsOptional() @IsEnum(TicketStatus) status?: TicketStatus;
  @IsOptional() @IsEnum(TicketPriority) priority?: TicketPriority;
}