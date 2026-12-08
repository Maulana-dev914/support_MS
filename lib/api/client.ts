export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: "requester" | "operator" | "manager" | "admin";
  departmentId?: string;
  departmentName?: string;
  sectorId?: string;
  sectorName?: string;
  facultyId?: string;
  facultyName?: string;
  facultyAcronym?: string;
  phone?: string;
  jobTitle?: string;
}
interface SessionResponse {
  user: ApiUser;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
}
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
const baseUrl = (process.env.NEXT_PUBLIC_SUPPORT_MS_API_URL ?? "").trim().replace(/\/+$/, "");
let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;

export function isApiModeEnabled() {
  return Boolean(baseUrl);
}
export function clearApiSession() {
  accessToken = null;
  refreshToken = null;
  refreshInFlight = null;
}
function apiUrl(path: string) {
  if (!baseUrl) throw new ApiError("A API do Support_MS ainda não está configurada.", 0);
  return baseUrl + (path.startsWith("/") ? path : "/" + path);
}
async function parseError(response: Response): Promise<ApiError> {
  let message = "Não foi possível concluir o pedido.";
  try {
    const payload = await response.json() as { message?: string | string[]; error?: string };
    if (Array.isArray(payload.message)) message = payload.message.join(" ");
    else if (payload.message) message = payload.message;
    else if (payload.error) message = payload.error;
  } catch { /* resposta sem JSON */ }
  return new ApiError(message, response.status);
}
async function refreshSession(): Promise<boolean> {
  if (!refreshToken) return false;
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const response = await fetch(apiUrl("/api/v1/auth/refresh"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });
      if (!response.ok) {
        clearApiSession();
        return false;
      }
      const session = await response.json() as SessionResponse;
      accessToken = session.accessToken;
      refreshToken = session.refreshToken;
      return true;
    } catch {
      clearApiSession();
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}
export async function apiLogin(email: string, password: string): Promise<ApiUser> {
  const response = await fetch(apiUrl("/api/v1/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  if (!response.ok) throw await parseError(response);
  const session = await response.json() as SessionResponse;
  accessToken = session.accessToken;
  refreshToken = session.refreshToken;
  return session.user;
}
export async function apiLogout() {
  try {
    if (accessToken) {
      await fetch(apiUrl("/api/v1/auth/logout"), {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken },
        cache: "no-store",
      });
    }
  } finally {
    clearApiSession();
  }
}
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", "Bearer " + accessToken);
  let response = await fetch(apiUrl(path), { ...init, headers, cache: "no-store" });
  if (response.status === 401 && refreshToken) {
    const refreshed = await refreshSession();
    if (refreshed) {
      const retryHeaders = new Headers(init.headers);
      if (init.body && !retryHeaders.has("Content-Type")) retryHeaders.set("Content-Type", "application/json");
      if (accessToken) retryHeaders.set("Authorization", "Bearer " + accessToken);
      response = await fetch(apiUrl(path), { ...init, headers: retryHeaders, cache: "no-store" });
    }
  }
  if (!response.ok) throw await parseError(response);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
