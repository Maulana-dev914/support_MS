"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { apiLogin, apiLogout, apiRequest, isApiModeEnabled, type ApiUser } from "@/lib/api/client";
import type { User } from "@/lib/types";
import {
  clearPasswordReset,
  findUserInRegistry,
  getPasswordReset,
  loadUserRegistry,
  setPasswordReset,
  upsertUser,
} from "@/lib/auth/storage";
import {
  getInstitutionalEmails,
  getPostLoginPath,
  INSTITUTIONAL_DOMAIN,
  isInstitutionalEmail,
  mockUsers,
} from "@/lib/mock/data";

const SESSION_KEY = "sgs-auth-user";

interface AuthContextValue {
  user: User | null;
  isApiMode: boolean;
  users: User[];
  institutionalEmails: string[];
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginInstitutional: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  register: (data: {
    name: string;
    email: string;
    password: string;
    code: string;
  }) => { ok: boolean; error?: string };
  updateProfile: (data: Partial<User>) => Promise<{ ok: boolean; error?: string }>;
  adminSaveUser: (updated: User) => { ok: boolean; error?: string };
  managerSaveOperator: (updated: User) => { ok: boolean; error?: string };
  requestPasswordReset: (email: string) => { ok: boolean; error?: string; demoCode?: string };
  resetPassword: (data: {
    email: string;
    code: string;
    password: string;
  }) => { ok: boolean; error?: string };
  pendingCode: string | null;
  setPendingRegistration: (data: {
    name: string;
    email: string;
    password: string;
  }) => string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [pendingReg, setPendingReg] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);

  useEffect(() => {
    if (isApiModeEnabled()) {
      setUsers([]);
      setIsLoading(false);
      return;
    }
    const registry = loadUserRegistry(mockUsers);
    setUsers(registry);
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const session = JSON.parse(raw) as User;
        const role =
          (session.role as string) === "employee" ? "requester" : session.role;
        const normalized = { ...session, role } as User;
        const fresh = registry.find((u) => u.id === normalized.id) ?? normalized;
        if ((fresh.accountStatus ?? "active") === "active") setUser(fresh);
        else localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
    setIsLoading(false);
  }, []);

  const persistSession = useCallback((next: User | null) => {
    setUser(next);
    if (isApiModeEnabled()) return;
    if (next) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const syncUser = useCallback(
    (updated: User) => {
      if (isApiModeEnabled()) {
        setUser(updated);
        return users;
      }
      const nextUsers = upsertUser(users, updated);
      setUsers(nextUsers);
      persistSession(updated);
      return nextUsers;
    },
    [users, persistSession]
  );

  const navigateAfterAuth = useCallback(
    (u: User) => {
      router.push(getPostLoginPath(u));
    },
    [router]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      if (isApiModeEnabled()) {
        try {
          const apiUser = await apiLogin(email.trim().toLowerCase(), password);
          const authenticated: User = {
            id: apiUser.id, name: apiUser.name, email: apiUser.email, password: "",
            role: apiUser.role, departmentId: apiUser.departmentId ?? "",
            sectorId: apiUser.sectorId || undefined, sectorName: apiUser.sectorName || undefined,
            departmentName: apiUser.departmentName || undefined,
            facultyId: apiUser.facultyId ?? "", facultyName: apiUser.facultyName || undefined,
            facultyAcronym: apiUser.facultyAcronym || undefined,
            phone: apiUser.phone || undefined, jobTitle: apiUser.jobTitle || undefined,
            profileComplete: Boolean(apiUser.departmentId), accountStatus: "active",
          };
          persistSession(authenticated);
          navigateAfterAuth(authenticated);
          return { ok: true };
        } catch (error) {
          return { ok: false, error: error instanceof Error ? error.message : "Não foi possível autenticar." };
        }
      }
      const found = findUserInRegistry(users, email, password);
      if (!found || (found.accountStatus ?? "active") !== "active") {
        return { ok: false, error: "E-mail, palavra-passe ou estado da conta inválido." };
      }
      persistSession(found);
      navigateAfterAuth(found);
      return { ok: true };
    },
    [users, persistSession, navigateAfterAuth]
  );

  const loginInstitutional = useCallback(
    async (email: string, password: string) => {
      const normalized = email.toLowerCase().trim();
      if (!isInstitutionalEmail(normalized)) {
        return { ok: false, error: `Utilize o seu endereço de e-mail institucional (${INSTITUTIONAL_DOMAIN}).` };
      }
      return login(normalized, password);
    },
    [login]
  );

  const logout = useCallback(() => {
    if (isApiModeEnabled()) void apiLogout();
    persistSession(null);
    router.push("/login");
  }, [persistSession, router]);

  const setPendingRegistration = useCallback(
    (data: { name: string; email: string; password: string }) => {
      const code = String(Math.floor(10000 + Math.random() * 90000));
      setPendingReg(data);
      setPendingCode(code);
      return code;
    },
    []
  );

  const register = useCallback(
    (data: { name: string; email: string; password: string; code: string }) => {
      if (isApiModeEnabled()) return { ok: false, error: "O registo público está desactivado. Solicite a criação da conta ao administrador." };
      if (!pendingReg || !pendingCode) {
        return { ok: false, error: "Reinicie o processo de registo." };
      }
      if (data.code !== pendingCode) {
        return { ok: false, error: "Código de verificação inválido." };
      }
      if (!isInstitutionalEmail(data.email)) {
        return {
          ok: false,
          error: `O e-mail deve terminar em ${INSTITUTIONAL_DOMAIN}.`,
        };
      }
      const newUser: User = {
        id: `u-new-${Date.now()}`,
        name: data.name,
        email: data.email.toLowerCase().trim(),
        password: data.password,
        role: "requester",
        facultyId: "",
        departmentId: "",
        profileComplete: false,
      };
      const nextUsers = upsertUser(users, newUser);
      setUsers(nextUsers);
      persistSession(newUser);
      setPendingReg(null);
      setPendingCode(null);
      router.push(getPostLoginPath(newUser));
      return { ok: true };
    },
    [pendingCode, pendingReg, users, persistSession, router]
  );

  const updateProfile = useCallback(
    async (data: Partial<User>) => {
      if (!user) return { ok: false, error: "Sessão expirada." };
      if (isApiModeEnabled()) {
        try {
          const updated = await apiRequest<ApiUser>("/api/v1/users/me", {
            method: "PATCH",
            body: JSON.stringify({
              name: data.name?.trim(), departmentId: data.departmentId || undefined,
              phone: data.phone, jobTitle: data.jobTitle,
            }),
          });
          const nextUser: User = { ...user, ...data, ...updated, profileComplete: Boolean(updated.departmentId) };
          syncUser(nextUser);
          if (!user.profileComplete && nextUser.profileComplete) router.push(getPostLoginPath(nextUser));
          return { ok: true };
        } catch (error) {
          return { ok: false, error: error instanceof Error ? error.message : "Não foi possível actualizar o perfil." };
        }
      }
      if (!data.facultyId || !data.departmentId) return { ok: false, error: "Seleccione faculdade e departamento." };
      const updated: User = { ...user, ...data, profileComplete: true };
      syncUser(updated);
      if (!user.profileComplete) router.push(getPostLoginPath(updated));
      return { ok: true };
    },
    [user, syncUser, router]
  );

  const adminSaveUser = useCallback(
    (updated: User) => {
      if (isApiModeEnabled()) return { ok: false, error: "A gestão de utilizadores está a ser ligada à API. Esta acção não altera dados de demonstração." };
      if (user?.role !== "admin") {
        return { ok: false, error: "Apenas administradores podem gerir utilizadores." };
      }
      const normalizedEmail = updated.email.toLowerCase().trim();
      if (users.some((item) => item.email.toLowerCase() === normalizedEmail && item.id !== updated.id)) {
        return { ok: false, error: "Já existe uma conta com este e-mail." };
      }
      const nextUser = { ...updated, email: normalizedEmail };
      const nextUsers = upsertUser(users, nextUser);
      setUsers(nextUsers);
      if (user.id === nextUser.id) persistSession(nextUser);
      return { ok: true };
    },
    [user, users, persistSession]
  );

  const managerSaveOperator = useCallback(
    (updated: User) => {
      if (isApiModeEnabled()) return { ok: false, error: "A gestão de técnicos está a ser ligada à API. Esta acção não altera dados de demonstração." };
      if (user?.role !== "manager") return { ok: false, error: "Apenas gestores podem gerir a equipa técnica." };
      if (updated.role !== "operator") return { ok: false, error: "Só é permitido gerir contas de operador técnico." };
      const normalizedEmail = updated.email.toLowerCase().trim();
      if (users.some((item) => item.email.toLowerCase() === normalizedEmail && item.id !== updated.id)) {
        return { ok: false, error: "Já existe uma conta com este e-mail." };
      }
      const nextUsers = upsertUser(users, { ...updated, email: normalizedEmail });
      setUsers(nextUsers);
      return { ok: true };
    },
    [user, users]
  );

  const requestPasswordReset = useCallback(
    (email: string) => {
      if (isApiModeEnabled()) return { ok: false, error: "A recuperação de palavra-passe por e-mail ainda não está disponível no backend." };
      const normalized = email.toLowerCase().trim();
      if (!isInstitutionalEmail(normalized)) {
        return {
          ok: false,
          error: `Indique um e-mail ${INSTITUTIONAL_DOMAIN}.`,
        };
      }
      const found = findUserInRegistry(users, normalized);
      if (!found) {
        return { ok: false, error: "Não existe conta com este e-mail." };
      }
      const code = String(Math.floor(10000 + Math.random() * 90000));
      setPasswordReset(normalized, code);
      return { ok: true, demoCode: code };
    },
    [users]
  );

  const resetPassword = useCallback(
    (data: { email: string; code: string; password: string }) => {
      if (isApiModeEnabled()) return { ok: false, error: "A recuperação de palavra-passe por e-mail ainda não está disponível no backend." };
      const pending = getPasswordReset();
      const normalized = data.email.toLowerCase().trim();
      if (!pending || pending.email !== normalized) {
        return { ok: false, error: "Pedido expirado. Solicite novo código." };
      }
      if (pending.code !== data.code) {
        return { ok: false, error: "Código incorrecto." };
      }
      if (data.password.length < 6) {
        return { ok: false, error: "A palavra-passe deve ter pelo menos 6 caracteres." };
      }
      const found = findUserInRegistry(users, normalized);
      if (!found) {
        return { ok: false, error: "Utilizador não encontrado." };
      }
      const updated = { ...found, password: data.password };
      const nextUsers = upsertUser(users, updated);
      setUsers(nextUsers);
      clearPasswordReset();
      return { ok: true };
    },
    [users]
  );

  const institutionalEmails = useMemo(
    () => getInstitutionalEmails(users),
    [users]
  );

  const value = useMemo(
    () => ({
      user,
      isApiMode: isApiModeEnabled(),
      users,
      institutionalEmails,
      isLoading,
      login,
      loginInstitutional,
      logout,
      register,
      updateProfile,
      adminSaveUser,
      managerSaveOperator,
      requestPasswordReset,
      resetPassword,
      pendingCode,
      setPendingRegistration,
    }),
    [
      user,
      users,
      institutionalEmails,
      isLoading,
      login,
      loginInstitutional,
      logout,
      register,
      updateProfile,
      adminSaveUser,
      managerSaveOperator,
      requestPasswordReset,
      resetPassword,
      pendingCode,
      setPendingRegistration,
    ]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}
