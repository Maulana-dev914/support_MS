import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from "class-validator";
export class CreateUnitDto {
  @IsString() @MinLength(2) @MaxLength(140) name!: string;
  @IsString() @MinLength(2) @MaxLength(20) acronym!: string;
}
export class CreateDepartmentDto {
  @IsString() @MinLength(2) @MaxLength(140) name!: string;
  @IsUUID() organizationalUnitId!: string;
}
export class CreateSectorDto {
  @IsString() @MinLength(2) @MaxLength(140) name!: string;
  @IsUUID() departmentId!: string;
}
export class UpdateUnitDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(140) name?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(20) acronym?: string;
}
export class UpdateDepartmentDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(140) name?: string;
  @IsOptional() @IsUUID() organizationalUnitId?: string;
}
export class UpdateSectorDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(140) name?: string;
  @IsOptional() @IsUUID() departmentId?: string;
}
