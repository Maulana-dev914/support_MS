"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Save, ShieldCheck, Users, Eye, Plus, Pencil, Trash2, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/providers/auth-provider";
import type { UserRole } from "@/lib/types";

type PermissionKey = "view" | "create" | "edit" | "delete" | "manage";
type ModuleKey = "tickets" | "users" | "organization" | "reports" | "sla" | "settings";
type PermissionMatrix = Record<UserRole, Record<ModuleKey, PermissionKey[]>>;

const roles: { id: UserRole; label: string; description: string }[] = [
  { id: "admin", label: "Administrador", description: "Administração global e controlo da plataforma." },
  { id: "manager", label: "Gestor do Sistema", description: "Coordenação operacional da equipa de TI." },
  { id: "operator", label: "Operador Técnico", description: "Tratamento técnico dos tickets atribuídos." },
  { id: "requester", label: "Solicitante", description: "Abertura e acompanhamento das próprias ocorrências." },
];

const modules: { id: ModuleKey; label: string; description: string }[] = [
  { id: "tickets", label: "Chamados / Tickets", description: "Registo, consulta e tratamento de ocorrências." },
  { id: "users", label: "Utilizadores", description: "Contas, perfis e estado dos utilizadores." },
  { id: "organization", label: "Estrutura institucional", description: "Faculdades, departamentos e sectores." },
  { id: "reports", label: "Relatórios e Analytics", description: "Indicadores, estatísticas e exportação." },
  { id: "sla", label: "SLA", description: "Prazos, metas e acompanhamento de níveis de serviço." },
  { id: "settings", label: "Configurações", description: "Parâmetros gerais da aplicação." },
];

const actions: { id: PermissionKey; label: string; icon: typeof Eye }[] = [
  { id: "view", label: "Consultar", icon: Eye },
  { id: "create", label: "Criar", icon: Plus },
  { id: "edit", label: "Editar", icon: Pencil },
  { id: "delete", label: "Eliminar", icon: Trash2 },
  { id: "manage", label: "Administrar", icon: Settings2 },
];

const defaults: PermissionMatrix = {
  admin: {
    tickets: ["view", "create", "edit", "delete", "manage"],
    users: ["view", "create", "edit", "delete", "manage"],
    organization: ["view", "create", "edit", "delete", "manage"],
    reports: ["view", "create", "edit", "delete", "manage"],
    sla: ["view", "create", "edit", "delete", "manage"],
    settings: ["view", "create", "edit", "delete", "manage"],
  },
  manager: {
    tickets: ["view", "create", "edit", "manage"],
    users: ["view"],
    organization: ["view"],
    reports: ["view", "create"],
    sla: ["view", "create", "edit", "manage"],
    settings: ["view"],
  },
  operator: {
    tickets: ["view", "edit"],
    users: [],
    organization: ["view"],
    reports: [],
    sla: ["view"],
    settings: ["view"],
  },
  requester: {
    tickets: ["view", "create"],
    users: [],
    organization: [],
    reports: [],
    sla: [],
    settings: ["view"],
  },
};

const STORAGE_KEY = "support-ms-permission-matrix";

export function PermissionsManagement() {
  const { user } = useAuth();
  const [matrix, setMatrix] = useState<PermissionMatrix>(defaults);
  const [selectedRole, setSelectedRole] = useState<UserRole>("manager");
  const [notice, setNotice] = useState("As permissões abaixo representam a política configurável da demonstração.");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PermissionMatrix>;
        setMatrix({
          admin: defaults.admin,
          manager: { ...defaults.manager, ...parsed.manager },
          operator: { ...defaults.operator, ...parsed.operator },
          requester: { ...defaults.requester, ...parsed.requester },
        });
      }
    } catch {
      setNotice("Não foi possível carregar as permissões guardadas. A matriz padrão está activa.");
    }
  }, []);

  const totalEnabled = useMemo(
    () => roles.reduce((sum, role) => sum + modules.reduce((n, module) => n + matrix[role.id][module.id].length, 0), 0),
    [matrix]
  );

  function toggle(module: ModuleKey, permission: PermissionKey) {
    if (selectedRole === "admin") return;
    setMatrix((current) => {
      const currentActions = current[selectedRole][module];
      const nextActions = currentActions.includes(permission)
        ? currentActions.filter((item) => item !== permission)
        : [...currentActions, permission];
      return {
        ...current,
        [selectedRole]: { ...current[selectedRole], [module]: nextActions },
      };
    });
    setDirty(true);
    setNotice("Existem alterações por guardar.");
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...matrix, admin: defaults.admin }));
      setDirty(false);
      setNotice("Matriz de permissões guardada neste navegador.");
    } catch {
      setNotice("Não foi possível guardar as alterações neste navegador.");
    }
  }

  function reset() {
    setMatrix(defaults);
    setDirty(true);
    setNotice("Matriz reposta aos valores padrão. Guarde para confirmar.");
  }

  const activeRole = roles.find((role) => role.id === selectedRole)!;

  return (
    <div className="w-full min-w-0 space-y-5 pb-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4" /> Administração</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Gestão de Permissões</h1>
          <p className="mt-1 text-sm text-muted-foreground">Defina as operações permitidas para cada perfil do Support_MS.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={reset}><RotateCcw className="mr-2 size-4" />Repor padrão</Button>
          <Button onClick={save} disabled={!dirty}><Save className="mr-2 size-4" />Guardar alterações</Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card size="sm"><CardContent className="flex items-center justify-between pt-3"><div><p className="text-xs text-muted-foreground">Perfis definidos</p><p className="mt-1 text-2xl font-semibold">4</p></div><Users className="size-5 text-muted-foreground" /></CardContent></Card>
        <Card size="sm"><CardContent className="flex items-center justify-between pt-3"><div><p className="text-xs text-muted-foreground">Módulos controlados</p><p className="mt-1 text-2xl font-semibold">{modules.length}</p></div><Settings2 className="size-5 text-muted-foreground" /></CardContent></Card>
        <Card size="sm"><CardContent className="flex items-center justify-between pt-3"><div><p className="text-xs text-muted-foreground">Permissões activas</p><p className="mt-1 text-2xl font-semibold tabular-nums">{totalEnabled}</p></div><ShieldCheck className="size-5 text-muted-foreground" /></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Perfis de acesso</CardTitle><CardDescription>Seleccione um perfil para consultar e configurar a respectiva matriz.</CardDescription></CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {roles.map((role) => (
            <button key={role.id} onClick={() => setSelectedRole(role.id)} className={`rounded-lg border p-3 text-left transition-colors ${selectedRole === role.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}>
              <div className="flex items-center justify-between"><span className="font-medium text-sm">{role.label}</span>{selectedRole === role.id && <span className="size-2 rounded-full bg-primary" />}</div>
              <p className="mt-1 text-xs text-muted-foreground">{role.description}</p>
            </button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Matriz de permissões — {activeRole.label}</CardTitle>
          <CardDescription>Seleccione as operações permitidas em cada módulo. O perfil Administrador mantém todas as permissões.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {modules.map((module) => (
            <div key={module.id} className="rounded-lg border p-3">
              <div className="mb-3"><p className="font-medium text-sm">{module.label}</p><p className="text-xs text-muted-foreground">{module.description}</p></div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {actions.map((action) => {
                  const checked = matrix[selectedRole][module.id].includes(action.id);
                  const Icon = action.icon;
                  const disabled = selectedRole === "admin";
                  return <label key={action.id} className={`flex items-center gap-2 rounded-md border px-2 py-2 text-xs ${checked ? "border-primary/40 bg-primary/5" : "border-border"} ${disabled ? "cursor-not-allowed opacity-75" : "cursor-pointer hover:bg-muted/50"}`}>
                    <input type="checkbox" checked={checked} disabled={disabled} onChange={() => toggle(module.id, action.id)} className="size-4 accent-primary" />
                    <Icon className="size-3.5 text-muted-foreground" /><span>{action.label}</span>
                  </label>;
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">
        <strong className="text-foreground">Limite da demonstração:</strong> a matriz é guardada no armazenamento local deste navegador e documenta a política de acesso pretendida. Ainda não substitui a autorização efectiva no servidor. As permissões devem ser aplicadas e validadas em cada operação quando o backend for integrado.
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">{notice}{dirty ? " • Alterações não guardadas." : ""}</p>
      {user?.role !== "admin" && <p className="text-xs text-muted-foreground">A área administrativa é restrita ao perfil Administrador.</p>}
    </div>
  );
}
