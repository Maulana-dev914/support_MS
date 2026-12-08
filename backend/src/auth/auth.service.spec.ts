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
});