import { IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from "class-validator";
import { TicketPriority } from "@prisma/client";
export class CreateSlaPolicyDto {
  @IsEnum(TicketPriority) priority!: TicketPriority;
  @IsInt() @Min(1) @Max(525600) responseTargetMinutes!: number;
  @IsInt() @Min(1) @Max(525600) resolutionTargetMinutes!: number;
  @IsOptional() @IsUUID() businessCalendarId?: string;
}
export class UpdateSlaPolicyDto {
  @IsOptional() @IsInt() @Min(1) @Max(525600) responseTargetMinutes?: number;
  @IsOptional() @IsInt() @Min(1) @Max(525600) resolutionTargetMinutes?: number;
  @IsOptional() @IsUUID() businessCalendarId?: string | null;
  @IsOptional() @IsBoolean() active?: boolean;
}
export class CreateCalendarDto {
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsString() @MinLength(3) @MaxLength(80) timezone!: string;
}
export class UpsertBusinessHourDto {
  @IsInt() @Min(0) @Max(6) weekday!: number;
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) startTime!: string;
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) endTime!: string;
  @IsOptional() @IsBoolean() active?: boolean;
}
export class CreateHolidayDto {
  @IsDateString() date!: string;
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
}