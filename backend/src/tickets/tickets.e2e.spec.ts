import { RequestMethod, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module";

describe("Support_MS API ticket lifecycle (PostgreSQL)", () => {
  let app: Awaited<ReturnType<typeof NestFactory.create>>;
  let baseUrl = "";
  const suffix = Date.now().toString();
  const password = "SupportMS-test-password-2026";
  const bootstrapSecret = "ci-bootstrap-secret-with-more-than-24-characters";

  async function request(path: string, options: RequestInit = {}) {
    const response = await fetch(baseUrl + "/api/v1" + path, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    });
    const body = await response.json().catch(() => ({}));
    return { response, body };
  }
  function bearer(token: string) {
    return { Authorization: "Bearer " + token };
  }

  beforeAll(async () => {
    process.env.SESSION_SECRET = "ci-session-secret-with-more-than-thirty-two-characters";
    process.env.BOOTSTRAP_ADMIN_SECRET = bootstrapSecret;
    const instance = await NestFactory.create(AppModule, { logger: ["error", "warn"] });
    instance.setGlobalPrefix("api/v1", {
      exclude: [
        { path: "health", method: RequestMethod.ALL },
        { path: "health/{*path}", method: RequestMethod.ALL },
      ],
    });
    instance.useGlobalPipes(new ValidationPipe({
      whitelist: true, forbidNonWhitelisted: true, transform: true,
      transformOptions: { enableImplicitConversion: true },
    }));
    await instance.listen(0, "127.0.0.1");
    app = instance;
    const address = instance.getHttpServer().address();
    if (!address || typeof address === "string") throw new Error("Não foi possível obter a porta HTTP do teste.");
    baseUrl = "http://127.0.0.1:" + address.port;
  }, 30000);

  afterAll(async () => {
    if (app) await app.close();
  });

  it("authenticates users and enforces the complete requester/operator ticket lifecycle", async () => {
    const adminEmail = "admin-" + suffix + "@example.com";
    const bootstrap = await request("/auth/bootstrap-admin", {
      method: "POST",
      body: JSON.stringify({ name: "CI Administrator", email: adminEmail, password, bootstrapSecret }),
    });
    expect(bootstrap.response.status).toBe(201);
    if (bootstrap.response.status !== 201) throw new Error("Bootstrap failed: " + JSON.stringify(bootstrap.body));
    const adminToken = bootstrap.body.accessToken as string;
    expect(adminToken).toBeTruthy();

    const unit = await request("/organization/units", {
      method: "POST", headers: bearer(adminToken),
      body: JSON.stringify({ name: "QA Unit " + suffix, acronym: "Q" + suffix.slice(-6) }),
    });
    expect(unit.response.status).toBe(201);
    const department = await request("/organization/departments", {
      method: "POST", headers: bearer(adminToken),
      body: JSON.stringify({ name: "QA Department " + suffix, organizationalUnitId: unit.body.id }),
    });
    expect(department.response.status).toBe(201);
    const sector = await request("/organization/sectors", {
      method: "POST", headers: bearer(adminToken),
      body: JSON.stringify({ name: "QA Sector " + suffix, departmentId: department.body.id }),
    });
    expect(sector.response.status).toBe(201);

    const calendar = await request("/sla/calendars", {
      method: "POST", headers: bearer(adminToken),
      body: JSON.stringify({ name: "QA Business Calendar " + suffix, timezone: "Africa/Maputo" }),
    });
    expect(calendar.response.status).toBe(201);
    for (const weekday of [1, 2, 3, 4, 5]) {
      const hours = await request("/sla/calendars/" + calendar.body.id + "/hours", {
        method: "POST", headers: bearer(adminToken),
        body: JSON.stringify({ weekday, startTime: "09:00", endTime: "17:00", active: true }),
      });
      expect(hours.response.status).toBe(201);
    }
    const holiday = await request("/sla/calendars/" + calendar.body.id + "/holidays", {
      method: "POST", headers: bearer(adminToken),
      body: JSON.stringify({ date: new Date().toISOString().slice(0, 10), name: "Feriado QA" }),
    });
    expect(holiday.response.status).toBe(201);
    const slaPolicy = await request("/sla/policies", {
      method: "POST", headers: bearer(adminToken),
      body: JSON.stringify({ priority: "alta", responseTargetMinutes: 60, resolutionTargetMinutes: 480, businessCalendarId: calendar.body.id }),
    });
    expect(slaPolicy.response.status).toBe(201);

    const requesterEmail = "requester-" + suffix + "@example.com";
    const operatorEmail = "operator-" + suffix + "@example.com";
    const secondRequesterEmail = "other-" + suffix + "@example.com";
    const createUser = async (name: string, email: string, role: "requester" | "operator") => request("/users", {
      method: "POST", headers: bearer(adminToken),
      body: JSON.stringify({
        name, email, temporaryPassword: password, role,
        departmentId: department.body.id, sectorId: sector.body.id,
      }),
    });
    const requester = await createUser("QA Requester", requesterEmail, "requester");
    const operator = await createUser("QA Operator", operatorEmail, "operator");
    const otherRequester = await createUser("Other Requester", secondRequesterEmail, "requester");
    expect(requester.response.status).toBe(201);
    expect(operator.response.status).toBe(201);
    expect(otherRequester.response.status).toBe(201);

    const login = async (email: string) => request("/auth/login", {
      method: "POST", body: JSON.stringify({ email, password }),
    });
    const requesterSession = await login(requesterEmail);
    const operatorSession = await login(operatorEmail);
    const otherSession = await login(secondRequesterEmail);
    // Login is explicitly configured with HTTP 200; creation endpoints use 201.
    expect(requesterSession.response.status).toBe(200);
    expect(operatorSession.response.status).toBe(200);
    expect(otherSession.response.status).toBe(200);

    const knownReset = await request("/auth/password-reset/request", {
      method: "POST", body: JSON.stringify({ email: requesterEmail }),
    });
    const unknownReset = await request("/auth/password-reset/request", {
      method: "POST", body: JSON.stringify({ email: "unknown-" + suffix + "@example.com" }),
    });
    expect(knownReset.response.status).toBe(200);
    expect(unknownReset.response.status).toBe(200);
    expect(knownReset.body.message).toBe(unknownReset.body.message);
    const invalidReset = await request("/auth/password-reset/confirm", {
      method: "POST", body: JSON.stringify({ token: "x".repeat(43), password: "another-secure-password" }),
    });
    expect(invalidReset.response.status).toBe(401);

    const selfProfile = await request("/users/me", {
      method: "PATCH", headers: bearer(requesterSession.body.accessToken),
      body: JSON.stringify({ name: "QA Requester Updated", departmentId: department.body.id, sectorId: sector.body.id }),
    });
    expect(selfProfile.response.status).toBe(200);
    expect(selfProfile.body.name).toBe("QA Requester Updated");
    expect(selfProfile.body.departmentId).toBe(department.body.id);

    const ticketResponse = await request("/tickets", {
      method: "POST", headers: bearer(requesterSession.body.accessToken),
      body: JSON.stringify({
        title: "Falha de rede de teste", description: "O computador não consegue aceder à rede institucional.",
        category: "Networks and Internet", departmentId: department.body.id,
        sectorId: sector.body.id, sectorName: "QA Sector " + suffix, location: "Laboratório QA",
      }),
    });
    expect(ticketResponse.response.status).toBe(201);
    const ticketId = ticketResponse.body.id as string;
    const priority = await request("/tickets/" + ticketId + "/priority", {
      method: "PATCH", headers: bearer(adminToken),
      body: JSON.stringify({ priority: "alta" }),
    });
    expect(priority.response.status).toBe(200);
    const ticketSla = await request("/sla/tickets/" + ticketId, { headers: bearer(requesterSession.body.accessToken) });
    expect(ticketSla.response.status).toBe(200);
    expect(ticketSla.body.configured).toBe(true);
    expect(ticketSla.body.policy.businessCalendarId).toBe(calendar.body.id);

    const comment = await request("/tickets/" + ticketId + "/activities", {
      method: "POST", headers: bearer(requesterSession.body.accessToken),
      body: JSON.stringify({ content: "O problema continua após reiniciar o equipamento." }),
    });
    expect(comment.response.status).toBe(201);

    const forbidden = await request("/tickets/" + ticketId, { headers: bearer(otherSession.body.accessToken) });
    expect(forbidden.response.status).toBe(403);

    const assignment = await request("/tickets/" + ticketId + "/assignment", {
      method: "PATCH", headers: bearer(adminToken),
      body: JSON.stringify({ operatorId: operator.body.id }),
    });
    expect(assignment.response.status).toBe(200);

    const diagnosis = await request("/tickets/" + ticketId + "/diagnosis", {
      method: "POST", headers: bearer(operatorSession.body.accessToken),
      body: JSON.stringify({ content: "Diagnóstico de conectividade concluído." }),
    });
    expect(diagnosis.response.status).toBe(201);
    const intervention = await request("/tickets/" + ticketId + "/intervention", {
      method: "POST", headers: bearer(operatorSession.body.accessToken),
      body: JSON.stringify({ content: "Adaptador de rede reconfigurado e conectividade validada." }),
    });
    expect(intervention.response.status).toBe(201);

    const inProgress = await request("/tickets/" + ticketId + "/status", {
      method: "PATCH", headers: bearer(operatorSession.body.accessToken),
      body: JSON.stringify({ status: "em_progresso" }),
    });
    expect(inProgress.response.status).toBe(200);
    const resolved = await request("/tickets/" + ticketId + "/status", {
      method: "PATCH", headers: bearer(operatorSession.body.accessToken),
      body: JSON.stringify({ status: "resolvido", intervention: "Adaptador reconfigurado; acesso à rede confirmado." }),
    });
    expect(resolved.response.status).toBe(200);

    const confirmation = await request("/tickets/" + ticketId + "/confirm-resolution", {
      method: "POST", headers: bearer(requesterSession.body.accessToken),
    });
    expect(confirmation.response.status).toBe(201);
    const reopened = await request("/tickets/" + ticketId + "/reopen", {
      method: "POST", headers: bearer(requesterSession.body.accessToken),
    });
    expect(reopened.response.status).toBe(201);

    const details = await request("/tickets/" + ticketId, { headers: bearer(requesterSession.body.accessToken) });
    expect(details.response.status).toBe(200);
    expect(details.body.status).toBe("aberto");
    expect(details.body.diagnosis).toContain("Diagnóstico");
    expect(details.body.intervention).toContain("Adaptador");
    expect(details.body.activities.length).toBeGreaterThanOrEqual(6);

    const report = await request("/reports/summary?category=Networks%20and%20Internet", {
      headers: bearer(adminToken),
    });
    expect(report.response.status).toBe(200);
    expect(report.body.totals.total).toBe(1);
    expect(report.body.byCategory).toEqual([{ category: "Networks and Internet", count: 1 }]);

    const article = await request("/knowledge", {
      method: "POST", headers: bearer(operatorSession.body.accessToken),
      body: JSON.stringify({
        title: "Procedimento de rede QA",
        summary: "Passos de verificação de conectividade para o ambiente de teste.",
        category: "Redes",
        body: "1. Confirmar a ligação física.\n2. Validar o endereço IP.\n3. Testar a conectividade.",
      }),
    });
    expect(article.response.status).toBe(201);
    expect(article.body.status).toBe("draft");
    const editDraft = await request("/knowledge/" + article.body.id, {
      method: "PATCH", headers: bearer(operatorSession.body.accessToken),
      body: JSON.stringify({ summary: "Procedimento de rede actualizado para o ambiente de teste." }),
    });
    expect(editDraft.response.status).toBe(200);
    const forbiddenPublish = await request("/knowledge/" + article.body.id, {
      method: "PATCH", headers: bearer(operatorSession.body.accessToken),
      body: JSON.stringify({ status: "published" }),
    });
    expect(forbiddenPublish.response.status).toBe(403);
    const publish = await request("/knowledge/" + article.body.id, {
      method: "PATCH", headers: bearer(adminToken),
      body: JSON.stringify({ status: "published" }),
    });
    expect(publish.response.status).toBe(200);
    const archive = await request("/knowledge/" + article.body.id, {
      method: "PATCH", headers: bearer(adminToken),
      body: JSON.stringify({ status: "archived" }),
    });
    expect(archive.response.status).toBe(200);
    const hiddenArchived = await request("/knowledge/" + article.body.id, {
      headers: bearer(requesterSession.body.accessToken),
    });
    expect(hiddenArchived.response.status).toBe(403);
  }, 60000);
});
