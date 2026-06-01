import type { User, UserRole } from "@/lib/types";

const USERS_KEY = "sgs-users-registry";

function normalizeUser(user: User): User {
  const role = user.role as UserRole | "employee";
  if (role === "employee") {
    return { ...user, role: "requester" };
  }
  return user;
}
const RESET_KEY = "sgs-password-reset";

export interface PasswordResetPending {
  email: string;
  code: string;
  expiresAt: number;
}

const defaultUsers: User[] = [];

export function loadUserRegistry(seed: User[]): User[] {
  if (typeof window === "undefined") return seed;
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(seed));
      return seed;
    }
    const stored = (JSON.parse(raw) as User[]).map(normalizeUser);
    const byId = new Map<string, User>();
    for (const u of seed.map(normalizeUser)) byId.set(u.id, u);
    for (const u of stored) byId.set(u.id, { ...byId.get(u.id), ...u });
    const merged = Array.from(byId.values());
    saveUserRegistry(merged);
    return merged;
  } catch {
    return seed;
  }
}

export function saveUserRegistry(users: User[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function upsertUser(users: User[], user: User): User[] {
  const idx = users.findIndex((u) => u.id === user.id);
  const next = [...users];
  if (idx >= 0) next[idx] = user;
  else next.push(user);
  saveUserRegistry(next);
  return next;
}

export function findUserInRegistry(users: User[], email: string, password?: string) {
  const normalized = email.toLowerCase().trim();
  return users.find(
    (u) =>
      u.email.toLowerCase() === normalized &&
      (password === undefined || u.password === password)
  );
}

export function setPasswordReset(email: string, code: string) {
  const payload: PasswordResetPending = {
    email: email.toLowerCase().trim(),
    code,
    expiresAt: Date.now() + 15 * 60 * 1000,
  };
  if (typeof window !== "undefined") {
    localStorage.setItem(RESET_KEY, JSON.stringify(payload));
  }
  return payload;
}

export function getPasswordReset(): PasswordResetPending | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(RESET_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as PasswordResetPending;
    if (data.expiresAt < Date.now()) {
      localStorage.removeItem(RESET_KEY);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function clearPasswordReset() {
  if (typeof window !== "undefined") localStorage.removeItem(RESET_KEY);
}
