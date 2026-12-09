"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, Ban, CheckCircle2, ChevronDown, Edit2, Mail, Plus,
  Search, Shield, Users, UserRound, X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { faculties as initialFaculties, departments as initialDepartments, roleLabels } from "@/lib/mock/data";
import type { User, UserRole } from "@/lib/types";

type AccountStatus = "active" | "suspended" | "pending";
type UserDraft = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  facultyId: string;
  departmentId: string;
  sectorName: string;
  phone: string;
  jobTitle: string;
};

const emptyDraft: UserDraft = {
  name: "", email: "", password: "", role: "requester",
  facultyId: "", departmentId: "", sectorName: "", phone: "", jobTitle: "",
};

const statusLabels: Record<AccountStatus, string> = {
  active: "Activo", suspended: "Suspenso", pending: "Pendente",
};

function statusClass(status: AccountStatus) {
  if (status === "active") return "bg-emerald-500/10 text-emerald-600";
  if (status === "suspended") return "bg-red-500/10 text-red-600";
  return "bg-amber-500/10 text-amber-600";
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export function UsersManagement() {
  const { user: currentUser, users, adminSaveUser, isApiMode } = useAuth();
  const [apiUsers, setApiUsers] = useState<User[]>([]);
  const [sectors, setSectors] = useState<Array<{ id: string; name: string; departmentId: string }>>([]);
  const [faculties, setFaculties] = useState(initialFaculties);
  const [departments, setDepartments] = useState(initialDepartments);
  const refreshApiUsers = async () => {
    const [rows, units] = await Promise.all([
      apiRequest<Array<Record<string, any>>>("/api/v1/users"),
      apiRequest<Array<{ id: string; name: string; acronym: string; departments: Array<{ id: string; name: string; sectors: Array<{ id: string; name: string }> }> }>>("/api/v1/organization/structure"),
    ]);
    setApiUsers(rows.map((row) => ({
      id: row.id, name: row.name, email: row.email, password: "", role: row.role,
      accountStatus: row.accountStatus, departmentId: row.department?.id ?? "",
      departmentName: row.department?.name ?? "",
      facultyId: row.department?.organizationalUnit?.id ?? "",
      facultyName: row.department?.organizationalUnit?.name ?? "",
      facultyAcronym: row.department?.organizationalUnit?.acronym ?? "",
      sectorId: row.sector?.id ?? "", sectorName: row.sector?.name ?? "",
      phone: row.phone ?? "", jobTitle: row.jobTitle ?? "",
      profileComplete: Boolean(row.department?.id),
      availability: row.operatorProfile?.availability ?? "available",
      maxActiveTickets: row.operatorProfile?.maxActiveTickets ?? 10,
      specialties: (row.operatorProfile?.specialties ?? []).map((item: { specialty: string }) => item.specialty),
    } as User)));
    setFaculties(units.map((unit) => ({ id: unit.id, name: unit.name, acronym: unit.acronym })));
    setDepartments(units.flatMap((unit) => unit.departments.map((department) => ({ id: department.id, name: department.name, facultyId: unit.id }))));
    setSectors(units.flatMap((unit) => unit.departments.flatMap((department) => department.sectors.map((sector) => ({ ...sector, departmentId: department.id })))));
  };
  useEffect(() => {
    if (isApiMode) {
      void refreshApiUsers().catch((cause) => setError(cause instanceof Error ? cause.message : "Não foi possível carregar utilizadores."));
      return;
    }
    try {
      const savedFaculties = localStorage.getItem("support-ms-faculties");
      const savedDepartments = localStorage.getItem("support-ms-departments");
      if (savedFaculties) setFaculties(JSON.parse(savedFaculties));
      if (savedDepartments) setDepartments(JSON.parse(savedDepartments));
    } catch { /* Mantém os dados iniciais se o armazenamento estiver inválido. */ }
  }, [isApiMode]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editing, setEditing] = useState<User | null>(null);
  const [draft, setDraft] = useState<UserDraft>(emptyDraft);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const sourceUsers = isApiMode ? apiUsers : users;
  const visibleUsers = useMemo(() => sourceUsers.filter((item) => {
    const search = query.trim().toLowerCase();
    const matchesSearch = !search || [item.name, item.email, item.jobTitle, item.sectorName]
      .some((value) => value?.toLowerCase().includes(search));
    const matchesRole = roleFilter === "all" || item.role === roleFilter;
    const status = (item.accountStatus ?? "active") as AccountStatus;
    const matchesStatus = statusFilter === "all" || status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  }), [sourceUsers, query, roleFilter, statusFilter]);

  const counts = useMemo(() => ({
    total: sourceUsers.length,
    active: sourceUsers.filter((item) => (item.accountStatus ?? "active") === "active").length,
    operators: sourceUsers.filter((item) => item.role === "operator").length,
    managers: sourceUsers.filter((item) => item.role === "manager").length,
    suspended: sourceUsers.filter((item) => item.accountStatus === "suspended").length,
  }), [sourceUsers]);

  const availableDepartments = departments.filter((item) => !draft.facultyId || item.facultyId === draft.facultyId);

  function openCreate() {
    setEditing(null);
    setDraft(emptyDraft);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function openEdit(item: User) {
    setEditing(item);
    setDraft({
      name: item.name, email: item.email, password: "", role: item.role,
      facultyId: item.facultyId ?? "", departmentId: item.departmentId ?? "",
      sectorName: item.sectorName ?? "", phone: item.phone ?? "", jobTitle: item.jobTitle ?? "",
    });
    setError("");
    setMessage("");
    setShowForm(true);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const email = draft.email.trim().toLowerCase();
    if (!draft.name.trim() || !email) { setError("Preencha o nome e o e-mail do utilizador."); return; }
    if (!editing && draft.password.length < (isApiMode ? 12 : 6)) {
      setError(isApiMode ? "A palavra-passe inicial deve ter pelo menos 12 caracteres." : "A palavra-passe inicial deve ter pelo menos 6 caracteres.");
      return;
    }
    if (sourceUsers.some((item) => item.email.toLowerCase() === email && item.id !== editing?.id)) {
      setError("Já existe uma conta registada com este e-mail."); return;
    }
    if (isApiMode) {
      try {
        const sectorId = sectors.find((item) => item.departmentId === draft.departmentId && item.name.toLowerCase() === draft.sectorName.trim().toLowerCase())?.id;
        if (draft.sectorName.trim() && !sectorId) {
          setError("Seleccione um sector existente no departamento escolhido.");
          return;
        }
        const payload = {
          name: draft.name.trim(), role: draft.role, departmentId: draft.departmentId || null,
          sectorId: sectorId ?? null, phone: draft.phone.trim() || undefined, jobTitle: draft.jobTitle.trim() || undefined,
        };
        if (editing) {
          await apiRequest("/api/v1/users/" + editing.id, { method: "PATCH", body: JSON.stringify(payload) });
        } else {
          await apiRequest("/api/v1/users", { method: "POST", body: JSON.stringify({ ...payload, email, temporaryPassword: draft.password }) });
        }
        await refreshApiUsers();
        setMessage(editing ? "Dados do utilizador actualizados." : "Utilizador criado com sucesso.");
        setShowForm(false);
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível guardar o utilizador."); }
      return;
    }
    const nextUser: User = {
      id: editing?.id ?? "u-admin-" + Date.now(), name: draft.name.trim(), email,
      password: draft.password || editing?.password || "", role: draft.role,
      facultyId: draft.facultyId, departmentId: draft.departmentId,
      sectorName: draft.sectorName.trim() || undefined,
      phone: draft.phone.trim() || undefined, jobTitle: draft.jobTitle.trim() || undefined,
      profileComplete: Boolean(draft.facultyId && draft.departmentId),
      accountStatus: (editing?.accountStatus ?? "active") as AccountStatus,
    };
    const result = adminSaveUser(nextUser);
    if (!result.ok) { setError(result.error ?? "Não foi possível guardar o utilizador."); return; }
    setMessage(editing ? "Dados do utilizador actualizados." : "Utilizador criado com sucesso.");
    setShowForm(false);
  }

  async function changeStatus(item: User, status: AccountStatus) {
    if (item.id === currentUser?.id && status !== "active") {
      setError("Não pode suspender a sua própria conta durante esta sessão."); return;
    }
    if (isApiMode) {
      try {
        await apiRequest("/api/v1/users/" + item.id, { method: "PATCH", body: JSON.stringify({ accountStatus: status }) });
        await refreshApiUsers();
        setMessage("Conta de " + item.name + ": " + statusLabels[status].toLowerCase() + ".");
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível alterar o estado."); }
      return;
    }
    const result = adminSaveUser({ ...item, accountStatus: status });
    if (result.ok) setMessage("Conta de " + item.name + ": " + statusLabels[status].toLowerCase() + ".");
    else setError(result.error ?? "Não foi possível alterar o estado.");
  }

  return (
    <div className="w-full min-w-0 space-y-4 pb-8 sm:space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><Shield className="size-4" /> Administração</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Gestão de Utilizadores</h1>
          <p className="mt-1 text-sm text-muted-foreground">Gerir contas, perfis e acesso ao Support_MS.</p>
        </div>
        <Button onClick={openCreate}><Plus className="mr-2 size-4" />Adicionar utilizador</Button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">
        {[
          { label: "Total de contas", value: counts.total, icon: Users },
          { label: "Contas activas", value: counts.active, icon: CheckCircle2 },
          { label: "Operadores TI", value: counts.operators, icon: Activity },
          { label: "Gestores", value: counts.managers, icon: Shield },
          { label: "Suspensas", value: counts.suspended, icon: Ban },
        ].map((item) => (
          <Card key={item.label} size="sm">
            <CardContent className="flex items-center justify-between pt-3">
              <div><p className="text-xs text-muted-foreground">{item.label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{item.value}</p></div>
              <div className="rounded-lg bg-muted p-2"><item.icon className="size-5 text-muted-foreground" /></div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(message || error) && (
        <div className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${error ? "border-red-500/30 bg-red-500/5 text-red-600" : "border-emerald-500/30 bg-emerald-500/5 text-emerald-600"}`}>
          <span>{error || message}</span>
          <button onClick={() => { setMessage(""); setError(""); }} aria-label="Fechar mensagem"><X className="size-4" /></button>
        </div>
      )}

      <Card>
        <CardHeader className="gap-3">
          <div><CardTitle>Contas registadas</CardTitle><CardDescription>{isApiMode ? "Consulte, pesquise e actualize as contas registadas no servidor." : "Consulte, pesquise e actualize os utilizadores da demonstração."}</CardDescription></div>
          <div className="grid gap-2 sm:grid-cols-[1fr_190px_170px]">
            <div className="relative"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pesquisar nome, e-mail ou função..." className="pl-9" /></div>
            <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="h-9 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">Todos os perfis</option><option value="requester">Solicitante</option><option value="operator">Operador Técnico</option><option value="manager">Gestor do Sistema</option><option value="admin">Administrador</option></select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-9 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">Todos os estados</option><option value="active">Activos</option><option value="suspended">Suspensos</option><option value="pending">Pendentes</option></select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="max-w-full overflow-x-auto rounded-xl border border-border/70 [-webkit-overflow-scrolling:touch]">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-muted/60"><tr className="border-b text-xs text-muted-foreground"><th className="px-3 py-3 font-medium">Utilizador</th><th className="px-3 py-3 font-medium">Perfil</th><th className="px-3 py-3 font-medium">Departamento / sector</th><th className="px-3 py-3 font-medium">Estado</th><th className="px-3 py-3 text-right font-medium">Acções</th></tr></thead>
              <tbody>
                {visibleUsers.map((item) => {
                  const status = (item.accountStatus ?? "active") as AccountStatus;
                  const faculty = faculties.find((entry) => entry.id === item.facultyId);
                  const department = departments.find((entry) => entry.id === item.departmentId);
                  return <tr key={item.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-3 py-3"><div className="flex items-center gap-3"><div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{initials(item.name)}</div><div className="min-w-0"><p className="font-medium">{item.name}</p><p className="flex items-center gap-1 text-xs text-muted-foreground"><Mail className="size-3" />{item.email}</p></div></div></td>
                    <td className="px-3 py-3"><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{roleLabels[item.role]}</span></td>
                    <td className="px-3 py-3"><p>{department?.name ?? "Não definido"}</p><p className="text-xs text-muted-foreground">{item.sectorName || faculty?.acronym || "—"}</p></td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(status)}`}>{statusLabels[status]}</span></td>
                    <td className="px-3 py-3"><div className="flex justify-end gap-1"><Button size="icon-sm" variant="ghost" onClick={() => openEdit(item)} aria-label={`Editar ${item.name}`}><Edit2 className="size-4" /></Button>{status === "active" ? <Button size="sm" variant="outline" onClick={() => void changeStatus(item, "suspended")}><Ban className="mr-1 size-3.5" />Suspender</Button> : <Button size="sm" variant="outline" onClick={() => void changeStatus(item, "active")}><CheckCircle2 className="mr-1 size-3.5" />Activar</Button>}</div></td>
                  </tr>;
                })}
                {visibleUsers.length === 0 && <tr><td colSpan={5} className="px-3 py-12 text-center text-muted-foreground"><UserRound className="mx-auto mb-2 size-7 opacity-50" />Nenhum utilizador corresponde aos filtros.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">A apresentar {visibleUsers.length} de {sourceUsers.length} contas carregadas.</p>
        </CardContent>
      </Card>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">
        {!isApiMode&&<><strong className="text-foreground">Modo de demonstração:</strong> os dados são guardados apenas no armazenamento local deste navegador.</>}
      </div>

      {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}>
        <div role="dialog" aria-modal="true" aria-labelledby="user-form-title" className="my-3 max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border/80 bg-background shadow-2xl sm:my-6 sm:max-h-[calc(100dvh-3rem)]">
          <div className="flex items-start justify-between border-b p-5"><div><h2 id="user-form-title" className="text-lg font-semibold">{editing ? "Editar utilizador" : "Adicionar utilizador"}</h2><p className="mt-1 text-sm text-muted-foreground">Preencha os dados da conta e atribua o perfil adequado.</p></div><Button variant="ghost" size="icon" onClick={() => setShowForm(false)} aria-label="Fechar"><X className="size-4" /></Button></div>
          <form onSubmit={(event) => void save(event)} className="space-y-4 p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm"><span className="font-medium">Nome completo *</span><Input required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Nome do utilizador" /></label>
              <label className="space-y-1 text-sm"><span className="font-medium">E-mail institucional *</span><Input required type="email" disabled={isApiMode && Boolean(editing)} value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} placeholder="nome@instituicao.co.mz" /></label>
              <label className="space-y-1 text-sm"><span className="font-medium">Perfil *</span><select value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value as UserRole })} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="requester">Solicitante</option><option value="operator">Operador Técnico</option><option value="manager">Gestor do Sistema</option><option value="admin">Administrador</option></select></label>
              <label className="space-y-1 text-sm"><span className="font-medium">Função / cargo</span><Input value={draft.jobTitle} onChange={(event) => setDraft({ ...draft, jobTitle: event.target.value })} placeholder="Ex.: Técnico de redes" /></label>
              <label className="space-y-1 text-sm"><span className="font-medium">Faculdade / unidade orgânica</span><select value={draft.facultyId} onChange={(event) => setDraft({ ...draft, facultyId: event.target.value, departmentId: "" })} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="">Seleccionar unidade</option>{faculties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="space-y-1 text-sm"><span className="font-medium">Departamento</span><select value={draft.departmentId} onChange={(event) => setDraft({ ...draft, departmentId: event.target.value, sectorName: "" })} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="">Seleccionar departamento</option>{availableDepartments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="space-y-1 text-sm"><span className="font-medium">Sector</span><Input list="support-ms-user-sectors" value={draft.sectorName} onChange={(event) => setDraft({ ...draft, sectorName: event.target.value })} placeholder="Sector / serviço" /><datalist id="support-ms-user-sectors">{sectors.filter((item) => item.departmentId === draft.departmentId).map((item) => <option key={item.id} value={item.name} />)}</datalist></label>
              <label className="space-y-1 text-sm"><span className="font-medium">Telefone</span><Input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} placeholder="+258 ..." /></label>
              {!editing && <label className="space-y-1 text-sm sm:col-span-2"><span className="font-medium">Palavra-passe inicial *</span><Input required minLength={isApiMode ? 12 : 6} type="password" value={draft.password} onChange={(event) => setDraft({ ...draft, password: event.target.value })} placeholder={isApiMode ? "Mínimo de 12 caracteres" : "Mínimo de 6 caracteres"} /></label>}
              {editing && <label className="space-y-1 text-sm sm:col-span-2"><span className="font-medium">Nova palavra-passe (opcional)</span><Input minLength={6} type="password" value={draft.password} onChange={(event) => setDraft({ ...draft, password: event.target.value })} placeholder={isApiMode ? "A alteração de palavra-passe será feita pelo fluxo de recuperação." : "Deixe vazio para manter a actual"} /></label>}
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="sticky bottom-0 flex flex-col-reverse justify-end gap-2 border-t bg-background/95 pt-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur sm:flex-row"><Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button><Button type="submit">{editing ? "Guardar alterações" : "Criar utilizador"}</Button></div>
          </form>
        </div>
      </div>}
    </div>
  );
}
