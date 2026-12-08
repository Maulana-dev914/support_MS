import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import { AccessTokenGuard } from "./access-token.guard";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import { BootstrapAdminDto, LoginDto, PasswordResetConfirmDto, PasswordResetRequestDto, RefreshDto } from "./dto";
import { AuthenticatedUser } from "./auth.types";
import { Throttle } from "@nestjs/throttler";
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post("bootstrap-admin") @Throttle({ default: { limit: 3, ttl: 60_000 } }) bootstrap(@Body() dto: BootstrapAdminDto) { return this.auth.bootstrapAdmin(dto); }
  @Post("login") @Throttle({ default: { limit: 5, ttl: 60_000 } }) @HttpCode(HttpStatus.OK) login(@Body() dto: LoginDto) { return this.auth.login(dto); }
  @Post("refresh") @Throttle({ default: { limit: 10, ttl: 60_000 } }) @HttpCode(HttpStatus.OK) refresh(@Body() dto: RefreshDto) { return this.auth.refresh(dto.refreshToken); }
  @Post("password-reset/request") @Throttle({ default: { limit: 3, ttl: 60_000 } }) @HttpCode(HttpStatus.OK)
  requestPasswordReset(@Body() dto: PasswordResetRequestDto) { return this.auth.requestPasswordReset(dto.email); }
  @Post("password-reset/confirm") @Throttle({ default: { limit: 5, ttl: 60_000 } }) @HttpCode(HttpStatus.OK)
  confirmPasswordReset(@Body() dto: PasswordResetConfirmDto) { return this.auth.resetPassword(dto.token, dto.password); }
  @Get("me") @UseGuards(AccessTokenGuard)
  me(@CurrentUser() user: AuthenticatedUser) { return { user: { id: user.id, email: user.email, name: user.name, role: user.role } }; }
  @Post("logout") @UseGuards(AccessTokenGuard) @HttpCode(HttpStatus.OK)
  logout(@CurrentUser() user: AuthenticatedUser) { return this.auth.logout(user.id, user.sessionId); }
}