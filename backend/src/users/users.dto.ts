import { AccountStatus, OperatorAvailability, UserRole } from "@prisma/client";
import { IsEmail, IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength, IsInt, Min, Max, IsArray, ArrayUnique, ArrayMaxSize } from "class-validator";
export class CreateUserDto {
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(12) @MaxLength(128) temporaryPassword!: string;
  @IsEnum(UserRole) role!: UserRole;
  @IsOptional() @IsUUID() departmentId?: string;
  @IsOptional() @IsUUID() sectorId?: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @IsString() @MaxLength(100) jobTitle?: string;
}
export class UpdateUserDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsEnum(UserRole) role?: UserRole;
  @IsOptional() @IsEnum(AccountStatus) accountStatus?: AccountStatus;
  @IsOptional() @IsUUID() departmentId?: string;
  @IsOptional() @IsUUID() sectorId?: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @IsString() @MaxLength(100) jobTitle?: string;
}
export class UpdateOperatorProfileDto {
  @IsOptional() @IsEnum(OperatorAvailability) availability?: OperatorAvailability;
  @IsOptional() @IsInt() @Min(1) @Max(100) maxActiveTickets?: number;
  @IsOptional() @IsArray() @ArrayUnique() @ArrayMaxSize(20) @IsString({ each: true }) @MaxLength(80, { each: true }) specialties?: string[];
}

export class UpdateSelfProfileDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsUUID() departmentId?: string;
  @IsOptional() @IsUUID() sectorId?: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @IsString() @MaxLength(100) jobTitle?: string;
}
