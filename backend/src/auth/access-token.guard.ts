import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly auth: AuthService, private readonly prisma: PrismaService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    if (typeof header !== "string" || !header.startsWith("Bearer ")) {
      throw new UnauthorizedException("Autenticação necessária.");
    }
    const claims = this.auth.verifyAccessToken(header.slice(7));
    const session = await this.prisma.session.findFirst({
      where: {
        id: claims.sid, userId: claims.sub, revokedAt: null,
        expiresAt: { gt: new Date() }, user: { accountStatus: "active" },
      },
      include: { user: true },
    });
    if (!session) throw new UnauthorizedException("Sessão inválida ou expirada.");
    request.user = {
      id: session.user.id, email: session.user.email, name: session.user.name,
      role: session.user.role, sessionId: session.id,
    };
    return true;
  }
}