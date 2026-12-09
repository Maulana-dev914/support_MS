import type { UserRole } from "@/lib/types";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  Clock,
  FolderTree,
  Headphones,
  HelpCircle,
  History,
  LayoutDashboard,
  Monitor,
  PlusCircle,
  Settings,
  Shield,
  Ticket,
  UserCheck,
  Users,
  AlertTriangle,
  BookOpen,
  FileText,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  items?: { title: string; href: string }[];
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

const commonSecondary: NavItem[] = [
  { title: "Ajuda", href: "/help", icon: HelpCircle },
  { title: "Suporte", href: "/support", icon: Headphones },
];

const requesterNav: NavGroup[] = [
  {
    items: [
      { title: "Painel", href: "/requester", icon: LayoutDashboard },
      { title: "Meus Chamados", href: "/requester/tickets", icon: Ticket },
      { title: "Novo Chamado", href: "/requester/new-ticket", icon: PlusCircle },
      { title: "Equipamentos declarados", href: "/requester/assets", icon: Monitor },
      { title: "Histórico", href: "/requester/history", icon: History },
    ],
  },
  {
    items: [
      ...commonSecondary,
      { title: "Configurações", href: "/requester/settings", icon: Settings },
    ],
  },
];

const managerNav: NavGroup[] = [
  {
    items: [
      { title: "Painel", href: "/manager", icon: LayoutDashboard },
      { title: "Chamados", href: "/manager/tickets", icon: Ticket },
      { title: "Operadores", href: "/manager/operators", icon: Users },
      { title: "Atribuições", href: "/manager/assignments", icon: UserCheck },
      { title: "SLA", href: "/manager/sla", icon: Clock },
      {
        title: "Relatórios",
        href: "/manager/reports",
        icon: FileText,
        items: [
          { title: "Por departamento", href: "/manager/reports/department" },
          { title: "Por prioridade", href: "/manager/reports/priority" },
        ],
      },
    ],
  },
  {
    items: [
      ...commonSecondary,
      { title: "Configurações", href: "/manager/settings", icon: Settings },
    ],
  },
];

const operatorNav: NavGroup[] = [
  {
    items: [
      { title: "Painel", href: "/operator", icon: LayoutDashboard },
      { title: "Meus Tickets", href: "/operator/tickets", icon: Ticket },
      { title: "Pendentes", href: "/operator/pending", icon: Clock },
      { title: "Urgentes", href: "/operator/urgent", icon: AlertTriangle },
      { title: "Histórico", href: "/operator/history", icon: History },
      { title: "Base de Conhecimento", href: "/operator/knowledge", icon: BookOpen },
    ],
  },
  {
    items: [
      ...commonSecondary,
      { title: "Configurações", href: "/operator/settings", icon: Settings },
    ],
  },
];

const adminNav: NavGroup[] = [
  {
    items: [
      { title: "Painel", href: "/admin", icon: LayoutDashboard },
      { title: "Utilizadores", href: "/admin/users", icon: Users },
      {
        title: "Faculdades",
        href: "/admin/faculties",
        icon: Building2,
        items: [
          { title: "Listar faculdades", href: "/admin/faculties" },
          { title: "Departamentos", href: "/admin/departments" },
        ],
      },
      { title: "Departamentos", href: "/admin/departments", icon: FolderTree },
      { title: "Permissões", href: "/admin/permissions", icon: Shield },
      { title: "Analytics", href: "/admin/analytics", icon: BarChart3 },
      {
        title: "Relatórios",
        href: "/admin/reports",
        icon: FileText,
        items: [
          { title: "Relatório geral", href: "/admin/reports" },
          { title: "Por departamento", href: "/admin/reports/department" },
          { title: "Por prioridade", href: "/admin/reports/priority" },
        ],
      },
      { title: "Configurações", href: "/admin/settings", icon: Settings },
    ],
  },
  { items: commonSecondary },
];

const navigationByRole: Record<UserRole, NavGroup[]> = {
  requester: requesterNav,
  manager: managerNav,
  operator: operatorNav,
  admin: adminNav,
};

export function getNavigationForRole(role: UserRole): NavGroup[] {
  return navigationByRole[role];
}
