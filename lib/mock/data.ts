import type { User } from "@/lib/types";
import {
  departments,
  faculties,
  getDepartment,
  getDepartmentsByFaculty,
  getFaculty,
} from "@/lib/mock/institution";

export const INSTITUTIONAL_DOMAIN = "@tecservice.co.mz";

export { faculties, departments, getFaculty, getDepartment, getDepartmentsByFaculty };

export const mockUsers: User[] = [
  {
    id: "u-emp-1",
    name: "Ana Manuel",
    email: "ana.manuel@tecservice.co.mz",
    password: "123456",
    role: "requester",
    departmentId: "dep-departamento-de-infraestrutura-tecnologica-e-assistencia-tecnica",
    facultyId: "fac-servicos-centrais",
    phone: "+258 84 000 0001",
    jobTitle: "Técnica administrativa",
    profileComplete: true,
  },
  {
    id: "u-mgr-1",
    name: "Carlos Nhaca",
    email: "carlos.nhaca@tecservice.co.mz",
    password: "123456",
    role: "manager",
    departmentId: "dep-departamento-de-gestao-de-pessoal",
    facultyId: "fac-servicos-centrais",
    phone: "+258 84 000 0002",
    jobTitle: "Gestor de suporte",
    profileComplete: true,
  },
  {
    id: "u-op-1",
    name: "Marta Sitoe",
    email: "marta.sitoe@tecservice.co.mz",
    password: "123456",
    role: "operator",
    departmentId: "dep-departamento-de-infraestrutura-tecnologica-e-assistencia-tecnica",
    facultyId: "fac-servicos-centrais",
    phone: "+258 84 000 0003",
    jobTitle: "Operadora TI",
    profileComplete: true,
  },
  {
    id: "u-adm-1",
    name: "Rui Tembe",
    email: "rui.tembe@tecservice.co.mz",
    password: "123456",
    role: "admin",
    departmentId: "dep-departamento-de-processamento-e-gestao-de-dados",
    facultyId: "fac-servicos-centrais",
    phone: "+258 84 000 0004",
    jobTitle: "Administrador do sistema",
    profileComplete: true,
  },
];

export const roleHomePaths: Record<User["role"], string> = {
  requester: "/requester",
  manager: "/manager",
  operator: "/operator",
  admin: "/admin",
};

export const profileCompletePath = "/profile";

export function getSettingsPath(role: User["role"]) {
  const paths: Record<User["role"], string> = {
    requester: "/requester/settings",
    manager: "/manager/settings",
    operator: "/operator/settings",
    admin: "/admin/settings",
  };
  return paths[role];
}

export const roleLabels: Record<User["role"], string> = {
  requester: "Solicitante",
  manager: "Gestor do Sistema",
  operator: "Operador Técnico",
  admin: "Administrador",
};

export function getInstitutionalEmails(users: User[]) {
  return users.map((u) => u.email);
}

export function isInstitutionalEmail(email: string) {
  return email.toLowerCase().trim().endsWith(INSTITUTIONAL_DOMAIN);
}

export function getPostLoginPath(user: User) {
  if (!user.profileComplete) return profileCompletePath;
  return roleHomePaths[user.role];
}
