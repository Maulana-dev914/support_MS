import { MailService } from "./mail.service";

describe("MailService", () => {
  const originalKey = process.env.RESEND_API_KEY;
  const originalFrom = process.env.MAIL_FROM;
  afterEach(() => {
    if (originalKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalKey;
    if (originalFrom === undefined) delete process.env.MAIL_FROM;
    else process.env.MAIL_FROM = originalFrom;
    jest.restoreAllMocks();
  });

  it("does not attempt delivery when provider credentials are absent", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.MAIL_FROM;
    const fetchSpy = jest.spyOn(global, "fetch");
    const service = new MailService();
    await expect(service.sendTicketNotification("user@example.com", "Ticket update", "Ticket created")).resolves.toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends notifications through Resend with a bounded request timeout", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.MAIL_FROM = "Support_MS <verified@example.com>";
    const fetchSpy = jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, status: 200 } as Response);
    const service = new MailService();
    await expect(service.sendTicketNotification("user@example.com", "Ticket assigned", "Ticket SUP-123 assigned")).resolves.toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith("https://api.resend.com/emails", expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ Authorization: "Bearer re_test_key" }),
      signal: expect.any(AbortSignal),
    }));
    const payload = JSON.parse((fetchSpy.mock.calls[0][1]?.body ?? "{}") as string);
    expect(payload.to).toEqual(["user@example.com"]);
    expect(payload.subject).toBe("Ticket assigned");
    expect(payload.text).toContain("SUP-123");
  });

  it("does not throw when the provider rejects a message", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.MAIL_FROM = "Support_MS <verified@example.com>";
    jest.spyOn(global, "fetch").mockResolvedValue({ ok: false, status: 422 } as Response);
    const service = new MailService();
    await expect(service.sendTicketNotification("user@example.com", "Ticket update", "Details")).resolves.toBe(false);
  });
});
