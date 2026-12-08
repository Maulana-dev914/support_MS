import * as argon2 from "argon2";
import { createHash } from "node:crypto";
import { UserRole } from "@prisma/client";
import { AuthService } from "./auth.service";
describe("AuthService", () => {
  const previousSecret = process.env.SESSION_SECRET;
  afterAll(() => {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previousSecret;
  });
  it("issues a signed short-lived access token after valid credentials", async () => {
    process.env.SESSION_SECRET = "test-secret-with-at-least-32-characters";
    const passwordHash = await argon2.hash("correct-horse-battery-staple");
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: "user-uuid", email: "employee@example.com", name: "Employee",
          role: UserRole.requester, accountStatus: "active", passwordHash,
        }),
        update: jest.fn().mockResolvedValue({}),
      },
      session: { create: jest.fn().mockResolvedValue({ id: "session-uuid" }) },
    };
    const service = new AuthService(prisma as never, { sendPasswordReset: jest.fn() } as never);
    const result = await service.login({ email: "employee@example.com", password: "correct-horse-battery-staple" });
    const claims = service.verifyAccessToken(result.accessToken);
    expect(claims).toEqual({ sub: "user-uuid", role: UserRole.requester, sid: "session-uuid" });
    expect(result.refreshToken).toHaveLength(64);
    expect(prisma.session.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: "user-uuid", tokenHash: expect.any(String) }),
    }));
  });
  it("rejects malformed or unsigned access tokens", () => {
    process.env.SESSION_SECRET = "test-secret-with-at-least-32-characters";
    const service = new AuthService({} as never, { sendPasswordReset: jest.fn() } as never);
    expect(() => service.verifyAccessToken("not.a.valid-token")).toThrow();
  });

  it("creates a hashed, one-time password reset token and sends a link without exposing the token", async () => {
    const previousUrl = process.env.FRONTEND_URL;
    process.env.FRONTEND_URL = "https://example.test/support_MS/";
    const tokenCreate = jest.fn().mockResolvedValue({});
    const tokenUpdateMany = jest.fn().mockResolvedValue({ count: 0 });
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue({ id: "user-uuid", email: "employee@example.com", accountStatus: "active" }) },
      $transaction: jest.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback({
        passwordResetToken: { updateMany: tokenUpdateMany, create: tokenCreate },
      })),
    };
    const mail = { sendPasswordReset: jest.fn().mockResolvedValue(true) };
    const service = new AuthService(prisma as never, mail as never);
    try {
      const result = await service.requestPasswordReset("EMPLOYEE@example.com");
      const saved = tokenCreate.mock.calls[0][0].data;
      expect(result.message).toContain("Se a conta estiver activa");
      expect(saved.tokenHash).toMatch(/^[a-f0-9]{64}$/);
      expect(result).not.toHaveProperty("token");
      expect(mail.sendPasswordReset).toHaveBeenCalledWith("employee@example.com", expect.stringMatching(/^https:\/\/example\.test\/support_MS\/reset-password\?token=/));
      expect(saved.expiresAt.getTime()).toBeGreaterThan(Date.now());
    } finally {
      if (previousUrl === undefined) delete process.env.FRONTEND_URL;
      else process.env.FRONTEND_URL = previousUrl;
    }
  });

  it("consumes a reset token once, updates the password and revokes every active session", async () => {
    const token = "a".repeat(43);
    const now = new Date();
    const reset = {
      id: "reset-uuid", userId: "user-uuid", tokenHash: createHash("sha256").update(token).digest("hex"),
      usedAt: null, expiresAt: new Date(now.getTime() + 60_000),
      user: { id: "user-uuid", accountStatus: "active" },
    };
    const tokenUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
    const userUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
    const sessionUpdateMany = jest.fn().mockResolvedValue({ count: 2 });
    const auditCreate = jest.fn().mockResolvedValue({});
    const prisma = {
      passwordResetToken: { findUnique: jest.fn().mockResolvedValue(reset) },
      $transaction: jest.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback({
        passwordResetToken: { updateMany: tokenUpdateMany },
        user: { updateMany: userUpdateMany },
        session: { updateMany: sessionUpdateMany },
        auditLog: { create: auditCreate },
      })),
    };
    const service = new AuthService(prisma as never, { sendPasswordReset: jest.fn() } as never);
    const result = await service.resetPassword(token, "new-secure-password-2026");
    expect(result.success).toBe(true);
    expect(tokenUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ usedAt: null }) }));
    expect(userUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "user-uuid", accountStatus: "active" }, data: { passwordHash: expect.any(String) } }));
    expect(sessionUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-uuid", revokedAt: null } }));
    expect(auditCreate).toHaveBeenCalled();
  });

});