import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";
export class LoginDto {
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(12) @MaxLength(128) password!: string;
}
export class RefreshDto {
  @IsString() @MinLength(40) @MaxLength(200) refreshToken!: string;
}
export class BootstrapAdminDto extends LoginDto {
  @IsString() @MinLength(24) @MaxLength(256) bootstrapSecret!: string;
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
}
export class PasswordResetRequestDto {
  @IsEmail() @MaxLength(254) email!: string;
}
export class PasswordResetConfirmDto {
  @IsString() @MinLength(32) @MaxLength(128) token!: string;
  @IsString() @MinLength(12) @MaxLength(128) password!: string;
}
