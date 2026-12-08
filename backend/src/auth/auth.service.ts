import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import * as argon2 from "argon2";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { MailService } from "../mail/mail.service";
import { BootstrapAdminDto, LoginDto } from "./dto";
const ACCESS_TTL_SECONDS = 600;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;
@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly mail: MailService) {}
  private secret(): string {
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) throw new Error("SESSION_SECRET deve ter pelo menos 32 caracteres.");
    return secret;
  }
  private hashToken(value: string): string {
    return createHash("sha256").update(value).digest("hex");
  }
  private signAccessToken(payload: { sub: string; role: UserRole; sid: string }): string {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ACCESS_TTL_SECONDS })).toString("base64url");
    const unsigned = header + "." + body;
    return unsigned + "." + createHmac("sha256", this.secret()).update(unsigned).digest("base64url");
  }
  verifyAccessToken(token: string): { sub: string; role: UserRole; sid: string } {
    try {
      if (token.length > 4096) throw new Error("token too long");
      const parts = token.split(".");
      if (parts.length !== 3) throw new Error("invalid token");
      const expected = createHmac("sha256", this.secret()).update(parts[0] + "." + parts[1]).digest();
      const actual = Buffer.from(parts[2], "base64url");
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error("signature");
      const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
      if (typeof claims.sub !== "string" || typeof claims.sid !== "string" ||
          !Number.isInteger(claims.exp) || claims.exp <= Math.floor(Date.now() / 1000) ||
          !Object.values(UserRole).includes(claims.role)) throw new Error("claims");
      return { sub: claims.sub, role: claims.role, sid: claims.sid };
    } catch {
      throw new UnauthorizedException("Token de acesso inválido ou expirado.");
    }
  }
  private async issueSession(user: {
    id: string; email: string; name: string; role: UserRole;
    departmentId?: string | null; sectorId?: string | null; phone?: string | null; jobTitle?: string | null;
    sector?: { name: string } | null;
    department?: { name: string; organizationalUnit: { id: string; name: string; acronym: string } } | null;
  }) {
    const refreshToken = randomBytes(48).toString("base64url");
    const session = await this.prisma.session.create({
      data: { userId: user.id, tokenHash: this.hashToken(refreshToken), expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
    });
    return {
      user: {
        id: user.id, email: user.email, name: user.name, role: user.role,
        departmentId: user.departmentId ?? "", departmentName: user.department?.name ?? "", sectorId: user.sectorId ?? "",
        sectorName: user.sector?.name ?? "", phone: user.phone ?? "", jobTitle: user.jobTitle ?? "",
        facultyId: user.department?.organizationalUnit.id ?? "",
        facultyName: user.department?.organizationalUnit.name ?? "",
        facultyAcronym: user.department?.organizationalUnit.acronym ?? "",
      },
      accessToken: this.signAccessToken({ sub: user.id, role: user.role, sid: session.id }),
      accessTokenExpiresIn: ACCESS_TTL_SECONDS, refreshToken,
      refreshTokenExpiresIn: Math.floor(REFRESH_TTL_MS / 1000), tokenType: "Bearer",
    };
  }
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      include: { sector: true, department: { include: { organizationalUnit: true } } },
    });
    const valid = user && user.accountStatus === "active"
      ? await argon2.verify(user.passwordHash, dto.password).catch(() => false) : false;
    if (!valid || !user) throw new UnauthorizedException("Credenciais inválidas.");
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return this.issueSession(user);
  }
  async refresh(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    const existing = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: { user: { include: { sector: true, department: { include: { organizationalUnit: true } } } } },
    });
    if (!existing || existing.revokedAt || existing.expiresAt <= new Date() || existing.user.accountStatus !== "active") {
      throw new UnauthorizedException("Sessão de renovação inválida ou expirada.");
    }
    const replacement = randomBytes(48).toString("base64url");
    const next = await this.prisma.$transaction(async (tx) => {
      const revoked = await tx.session.updateMany({
        where: { id: existing.id, revokedAt: null, tokenHash }, data: { revokedAt: new Date() },
      });
      if (revoked.count !== 1) throw new UnauthorizedException("Sessão já utilizada.");
      return tx.session.create({
        data: { userId: existing.userId, tokenHash: this.hashToken(replacement), expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
      });
    });
    return {
      user: {
        id: existing.user.id, email: existing.user.email, name: existing.user.name, role: existing.user.role,
        departmentId: existing.user.departmentId ?? "", departmentName: existing.user.department?.name ?? "", sectorId: existing.user.sectorId ?? "",
        sectorName: existing.user.sector?.name ?? "", phone: existing.user.phone ?? "", jobTitle: existing.user.jobTitle ?? "",
        facultyId: existing.user.department?.organizationalUnit.id ?? "",
        facultyName: existing.user.department?.organizationalUnit.name ?? "",
        facultyAcronym: existing.user.department?.organizationalUnit.acronym ?? "",
      },
      accessToken: this.signAccessToken({ sub: existing.user.id, role: existing.user.role, sid: next.id }),
      accessTokenExpiresIn: ACCESS_TTL_SECONDS, refreshToken: replacement,
      refreshTokenExpiresIn: Math.floor(REFRESH_TTL_MS / 1000), tokenType: "Bearer",
    };
  }
  async requestPasswordReset(emailInput: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, accountStatus: true },
    });
    if (user && user.accountStatus === "active") {
      const token = randomBytes(32).toString("base64url");
      const now = new Date();
      await this.prisma.$transaction(async (tx) => {
        await tx.passwordResetToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: now },
        });
        await tx.passwordResetToken.create({
          data: { userId: user.id, tokenHash: this.hashToken(token), expiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MS) },
        });
      });
      const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, "");
      if (frontendUrl) {
        await this.mail.sendPasswordReset(user.email, frontendUrl + "/reset-password?token=" + encodeURIComponent(token));
      }
    }
    return { message: "Se a conta estiver activa e o envio de e-mail configurado, receberá instruções para redefinir a palavra-passe." };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = this.hashToken(token);
    const reset = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, accountStatus: true } } },
    });
    const now = new Date();
    if (!reset || reset.usedAt || reset.expiresAt <= now || reset.user.accountStatus !== "active") {
      throw new UnauthorizedException("Link de recuperação inválido ou expirado.");
    }
    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
    });
    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.updateMany({
        where: { id: reset.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) throw new UnauthorizedException("Link de recuperação inválido ou expirado.");
      const updatedUser = await tx.user.updateMany({ where: { id: reset.user.id, accountStatus: "active" }, data: { passwordHash } });
      if (updatedUser.count !== 1) throw new UnauthorizedException("Link de recuperação inválido ou expirado.");
      await tx.session.updateMany({
        where: { userId: reset.user.id, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.auditLog.create({
        data: { actorId: reset.user.id, action: "auth.password_reset", entityType: "user", entityId: reset.user.id },
      });
    });
    return { success: true, message: "Palavra-passe actualizada. Inicie sessão novamente." };
  }

  async logout(userId: string, sessionId: string) {
    await this.prisma.session.updateMany({ where: { id: sessionId, userId, revokedAt: null }, data: { revokedAt: new Date() } });
    return { success: true };
  }
  async bootstrapAdmin(dto: BootstrapAdminDto) {
    const configured = process.env.BOOTSTRAP_ADMIN_SECRET;
    const supplied = Buffer.from(dto.bootstrapSecret, "utf8");
    const expected = Buffer.from(configured ?? "", "utf8");
    if (!configured || configured.length < 24 || supplied.length !== expected.length ||
        !timingSafeEqual(supplied, expected)) {
      throw new ForbiddenException("Provisionamento inicial não autorizado.");
    }
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const admins = await tx.user.count({ where: { role: "admin" } });
        if (admins > 0) throw new ConflictException("O administrador inicial já foi criado.");
        return tx.user.create({ data: { name: dto.name.trim(), email, passwordHash, role: "admin", accountStatus: "active" } });
      }, { isolationLevel: "Serializable" });
      return this.issueSession(user);
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new ConflictException("Já existe uma conta com este e-mail.");
      throw error;
    }
  }
}