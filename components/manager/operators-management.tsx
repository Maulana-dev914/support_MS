"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, CheckCircle2, Clock3, Plus, Search, UserRound, Users, X } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { departments, faculties } from "@/lib/mock/data";
import type { OperatorAvailability, User } from "@/lib/types";

const specialtiesList = ["Hardware", "Redes e Internet", "Software e aplicações", "Impressoras e periféricos", "Segurança informática", "Servidores e sistemas", "Contas e acessos"];
const availabilityLabels: Record<OperatorAvailability, string> = { available: "Disponível", busy: "Ocupado", unavailable: "Indisponível" };
const availabilityStyles: Record<OperatorAvailability, string> = { available: "bg-emerald-500/10 text-emerald-600", busy: "bg-amber-500/10 text-amber-600", unavailable: "bg-slate-500/10 text-slate-500" };
type Draft = { name: string; email: string; password: string; jobTitle: string; phone: string; facultyId: string; departmentId: string; sectorName: string; specialties: string[]; availability: OperatorAvailability; maxActiveTickets: string };
const empty: Draft = { name: "", email: "", password: "", jobTitle: "Técnico de suporte", phone: "", facultyId: faculties[0]?.id ?? "", departmentId: "", sectorName: "", specialties: [], availability: "available", maxActiveTickets: "5" };
const field = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20";

export function OperatorsManagement() {
  const { users, managerSaveOperator, isApiMode } = useAuth();
  const { tickets } = useTickets();
  const [apiOperators, setApiOperators] = useState<User[]>([]);
  const [apiDepartments, setApiDepartments] = useState(departments);
  const [apiFaculties, setApiFaculties] = useState(faculties);
  const [apiSectors, setApiSectors] = useState<Array<{ id: string; name: string; departmentId: string }>>([]);
  const operators = (isApiMode ? apiOperators : users).filter((u) => u.role === "operator");
  const [query, setQuery] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [editing, setEditing] = useState<User | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const availableDepartments = (isApiMode ? apiDepartments : departments).filter((d) => !draft.facultyId || d.facultyId === draft.facultyId);
  useEffect(() => {
    if (!isApiMode) return;
    let active = true;
    Promise.all([
      apiRequest<Array<Record<string, any>>>("/api/v1/users"),
      apiRequest<Array<{ id: string; name: string; acronym: string; departments: Array<{ id: string; name: string; sectors: Array<{ id: string; name: string }> }> }>>("/api/v1/organization/structure"),
    ]).then(([rows, units]) => {
      if (!active) return;
      setApiOperators(rows.filter((row) => row.role === "operator").map((row) => ({
        id: row.id, name: row.name, email: row.email, password: "", role: row.role,
        accountStatus: row.accountStatus, departmentId: row.department?.id ?? "", departmentName: row.department?.name ?? "",
        facultyId: row.department?.organizationalUnit?.id ?? "", facultyName: row.department?.organizationalUnit?.name ?? "",
        facultyAcronym: row.department?.organizationalUnit?.acronym ?? "", sectorId: row.sector?.id ?? "", sectorName: row.sector?.name ?? "",
        phone: row.phone ?? "", jobTitle: row.jobTitle ?? "", profileComplete: Boolean(row.department?.id),
        availability: row.operatorProfile?.availability ?? "available", maxActiveTickets: row.operatorProfile?.maxActiveTickets ?? 5,
        specialties: (row.operatorProfile?.specialties ?? []).map((item: { specialty: string }) => item.specialty),
      } as User)));
      setApiFaculties(units.map((unit) => ({ id: unit.id, name: unit.name, acronym: unit.acronym })));
      setApiDepartments(units.flatMap((unit) => unit.departments.map((department) => ({ id: department.id, name: department.name, facultyId: unit.id }))));
      setApiSectors(units.flatMap((unit) => unit.departments.flatMap((department) => department.sectors.map((sector) => ({ ...sector, departmentId: department.id })))));
    }).catch((cause) => setError(cause instanceof Error ? cause.message : "Não foi possível carregar a equipa técnica."));
    return () => { active = false; };
  }, [isApiMode]);

  const visible = useMemo(() => operators.filter((u) => {
    const q = query.trim().toLowerCase();
    const matches = !q || [u.name, u.email, u.jobTitle, ...(u.specialties ?? [])].some((v) => v?.toLowerCase().includes(q));
    const availability = u.availability ?? "available";
    return matches && (availabilityFilter === "all" || availability === availabilityFilter);
  }), [operators, query, availabilityFilter]);

  const activeTickets = tickets.filter((t) => ["aberto", "pendente", "em_progresso"].includes(t.status));
  const assignedCount = (id: string) => activeTickets.filter((t) => t.assignedToUserId === id).length;
  const stats = {
    total: operators.length,
    available: operators.filter((u) => (u.availability ?? "available") === "available" && (u.accountStatus ?? "active") === "active").length,
    busy: operators.filter((u) => u.availability === "busy").length,
    assigned: activeTickets.filter((t) => Boolean(t.assignedToUserId)).length,
  };

  function startCreate() { setEditing(null); setDraft({ ...empty, facultyId: (isApiMode ? apiFaculties : faculties)[0]?.id ?? "", departmentId: "" }); setError(""); setOpen(true); }
  function startEdit(u: User) {
    setEditing(u);
    setDraft({ name: u.name, email: u.email, password: "", jobTitle: u.jobTitle ?? "", phone: u.phone ?? "", facultyId: u.facultyId ?? "", departmentId: u.departmentId ?? "", sectorName: u.sectorName ?? "", specialties: u.specialties ?? [], availability: u.availability ?? "available", maxActiveTickets: String(u.maxActiveTickets ?? 5) });
    setError(""); setOpen(true);
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const email = draft.email.trim().toLowerCase();
    if (!draft.name.trim() || !email) { setError("Nome e e-mail são obrigatórios."); return; }
    if (!editing && draft.password.length < (isApiMode ? 12 : 6)) { setError(isApiMode ? "A palavra-passe inicial deve ter pelo menos 12 caracteres." : "A palavra-passe inicial deve ter pelo menos 6 caracteres."); return; }
    if ((isApiMode ? apiOperators : users).some((u) => u.email.toLowerCase() === email && u.id !== editing?.id)) { setError("Já existe uma conta com este e-mail."); return; }
    const max = Number(draft.maxActiveTickets);
    if (!Number.isInteger(max) || max < 1 || max > 50) { setError("A capacidade deve ser um número entre 1 e 50."); return; }
    if (isApiMode) {
      try {
        const sectorId = apiSectors.find((item) => item.departmentId === draft.departmentId && item.name.toLowerCase() === draft.sectorName.trim().toLowerCase())?.id;
        const profile = { availability: draft.availability, maxActiveTickets: max, specialties: draft.specialties };
        let operatorId = editing?.id;
        if (editing) {
          await apiRequest("/api/v1/users/" + editing.id, { method: "PATCH", body: JSON.stringify({
            name: draft.name.trim(), departmentId: draft.departmentId || undefined, sectorId,
            phone: draft.phone.trim() || undefined, jobTitle: draft.jobTitle.trim() || undefined,
          }) });
        } else {
          const created = await apiRequest<{ id: string }>("/api/v1/users", { method: "POST", body: JSON.stringify({
            name: draft.name.trim(), email, temporaryPassword: draft.password, role: "operator",
            departmentId: draft.departmentId || undefined, sectorId,
            phone: draft.phone.trim() || undefined, jobTitle: draft.jobTitle.trim() || undefined,
          }) });
          operatorId = created.id;
        }
        if (!operatorId) throw new Error("Não foi possível obter o identificador do técnico.");
        await apiRequest("/api/v1/users/" + operatorId + "/operator-profile", { method: "PATCH", body: JSON.stringify(profile) });
        const rows = await apiRequest<Array<Record<string, any>>>("/api/v1/users");
        setApiOperators(rows.filter((row) => row.role === "operator").map((row) => ({
          id: row.id, name: row.name, email: row.email, password: "", role: row.role,
          accountStatus: row.accountStatus, departmentId: row.department?.id ?? "", departmentName: row.department?.name ?? "",
          facultyId: row.department?.organizationalUnit?.id ?? "", facultyName: row.department?.organizationalUnit?.name ?? "",
          facultyAcronym: row.department?.organizationalUnit?.acronym ?? "", sectorId: row.sector?.id ?? "", sectorName: row.sector?.name ?? "",
          phone: row.phone ?? "", jobTitle: row.jobTitle ?? "", profileComplete: Boolean(row.department?.id),
          availability: row.operatorProfile?.availability ?? "available", maxActiveTickets: row.operatorProfile?.maxActiveTickets ?? 5,
          specialties: (row.operatorProfile?.specialties ?? []).map((item: { specialty: string }) => item.specialty),
        } as User)));
        setNotice(editing ? "Perfil técnico actualizado." : "Técnico adicionado à equipa.");
        setOpen(false);
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível guardar o técnico."); }
      return;
    }
    const next: User = {
      id: editing?.id ?? "u-tech-" + Date.now(), name: draft.name.trim(), email,
      password: draft.password || editing?.password || "", role: "operator",
      facultyId: draft.facultyId, departmentId: draft.departmentId, sectorName: draft.sectorName.trim() || undefined,
      phone: draft.phone.trim() || undefined, jobTitle: draft.jobTitle.trim() || "Técnico de suporte",
      profileComplete: Boolean(draft.facultyId && draft.departmentId), accountStatus: editing?.accountStatus ?? "active",
      specialties: draft.specialties, availability: draft.availability, maxActiveTickets: max,
    };
    const result = managerSaveOperator(next);
    if (!result.ok) { setError(result.error ?? "Não foi possível guardar o técnico."); return; }
    setNotice(editing ? "Perfil técnico actualizado." : "Técnico adicionado à equipa.");
    setOpen(false);
  }
  function toggleSpecialty(value: string) {
    setDraft((d) => ({ ...d, specialties: d.specialties.includes(value) ? d.specialties.filter((s) => s !== value) : [...d.specialties, value] }));
  }
  async function changeAvailability(u: User, availability: OperatorAvailability) {
    if (isApiMode) {
      try {
        await apiRequest("/api/v1/users/" + u.id + "/operator-profile", { method: "PATCH", body: JSON.stringify({ availability }) });
        setApiOperators((items) => items.map((item) => item.id === u.id ? { ...item, availability } : item));
        setNotice("Disponibilidade de " + u.name + " actualizada.");
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível actualizar a disponibilidade."); }
      return;
    }
    const result = managerSaveOperator({ ...u, availability });
    if (result.ok) setNotice("Disponibilidade de " + u.name + " actualizada.");
    else setError(result.error ?? "Não foi possível actualizar a disponibilidade.");
  }

  return <div className="min-w-0 space-y-4 pb-8 sm:space-y-5">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div><div className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="size-4" /> Operações de TI</div><h1 className="mt-1 text-2xl font-semibold tracking-tight">Gestão da Equipa Técnica</h1><p className="mt-1 text-sm text-muted-foreground">Gerir técnicos, competências, disponibilidade e capacidade de atendimento.</p></div>
      <Button onClick={startCreate}><Plus className="mr-2 size-4" />Adicionar técnico</Button>
    </div>
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4">
      {[{label:"Técnicos registados",value:stats.total,icon:Users},{label:"Disponíveis",value:stats.available,icon:CheckCircle2},{label:"Ocupados",value:stats.busy,icon:Clock3},{label:"Tickets activos atribuídos",value:stats.assigned,icon:Activity}].map((s) => <Card key={s.label} size="sm" className="min-w-0 rounded-2xl border-border/80 shadow-[0_2px_12px_rgba(22,42,60,0.035)]"><CardContent className="flex items-center justify-between pt-3"><div><p className="text-xs text-muted-foreground">{s.label}</p><p className="mt-1 text-2xl font-semibold">{s.value}</p></div><s.icon className="size-5 text-muted-foreground" /></CardContent></Card>)}
    </div>
    {(notice || error) && <div className={`flex items-center justify-between rounded-lg border p-3 text-sm ${error ? "border-red-500/30 text-red-600" : "border-emerald-500/30 text-emerald-600"}`} role="status">{error || notice}<button onClick={() => {setError("");setNotice("");}} aria-label="Fechar"><X className="size-4" /></button></div>}
    <Card><CardHeader className="gap-3"><div><CardTitle>Técnicos da equipa</CardTitle><CardDescription>{isApiMode ? "O volume de tickets é calculado a partir dos registos partilhados do servidor." : "O volume de tickets é calculado a partir dos registos de demonstração deste navegador."}</CardDescription></div><div className="grid gap-2 sm:grid-cols-[1fr_190px]"><div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pesquisar técnico ou especialidade..." /></div><select className={field} value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}><option value="all">Todas disponibilidades</option><option value="available">Disponíveis</option><option value="busy">Ocupados</option><option value="unavailable">Indisponíveis</option></select></div></CardHeader>
      <CardContent><div className="space-y-3">{visible.map((u) => { const availability = u.availability ?? "available"; const count = assignedCount(u.id); return <article key={u.id} className="min-w-0 rounded-2xl border border-border/80 bg-card p-3.5 shadow-[0_2px_12px_rgba(22,42,60,0.035)] sm:p-4"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div className="flex items-start gap-3"><div className="rounded-lg bg-primary/10 p-2 text-primary"><UserRound className="size-5" /></div><div><p className="font-semibold">{u.name}</p><p className="text-xs text-muted-foreground">{u.email} · {u.jobTitle ?? "Técnico de suporte"}</p><p className="mt-1 text-xs text-muted-foreground">{u.sectorName || "Sector não definido"} · {u.phone || "Sem telefone"}</p></div></div><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${availabilityStyles[availability]}`}>{availabilityLabels[availability]}</span><Button size="sm" variant="outline" onClick={() => startEdit(u)}>Editar perfil</Button></div></div><div className="mt-3 flex flex-wrap gap-1.5">{(u.specialties?.length ? u.specialties : ["Sem especialidade definida"]).map((s) => <span key={s} className="rounded-full bg-muted px-2.5 py-1 text-xs">{s}</span>)}</div><div className="mt-3 grid gap-2 sm:grid-cols-3"><div className="rounded-lg bg-muted/50 p-2"><p className="text-xs text-muted-foreground">Tickets activos</p><p className="font-semibold">{count}</p></div><div className="rounded-lg bg-muted/50 p-2"><p className="text-xs text-muted-foreground">Capacidade definida</p><p className="font-semibold">{u.maxActiveTickets ?? 5} tickets</p></div><div className="rounded-lg bg-muted/50 p-2"><p className="text-xs text-muted-foreground">Disponibilidade</p><select aria-label={`Disponibilidade de ${u.name}`} className="mt-1 h-8 w-full rounded-md border bg-background px-2 text-sm" value={availability} onChange={(e) => void changeAvailability(u, e.target.value as OperatorAvailability)}><option value="available">Disponível</option><option value="busy">Ocupado</option><option value="unavailable">Indisponível</option></select></div></div></article>; })}{visible.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Nenhum técnico corresponde aos filtros.</p>}</div></CardContent>
    </Card>
    {!isApiMode&&<div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground"><strong className="text-foreground">Limite da demonstração:</strong> perfis e disponibilidade ficam guardados no navegador.</div>}
    {open && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3" onMouseDown={(e) => {if(e.target===e.currentTarget)setOpen(false);}}><div role="dialog" aria-modal="true" className="my-3 max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border/80 bg-background shadow-2xl sm:my-6 sm:max-h-[calc(100dvh-3rem)]"><div className="flex items-center justify-between border-b p-5"><div><h2 className="font-semibold">{editing ? "Editar técnico" : "Adicionar técnico"}</h2><p className="text-sm text-muted-foreground">Dados profissionais e competências da equipa.</p></div><Button size="icon" variant="ghost" onClick={() => setOpen(false)} aria-label="Fechar"><X className="size-4" /></Button></div><form onSubmit={(event)=>void save(event)} className="space-y-4 p-5"><div className="grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-sm"><span>Nome completo *</span><Input required value={draft.name} onChange={(e)=>setDraft({...draft,name:e.target.value})}/></label><label className="space-y-1 text-sm"><span>E-mail institucional *</span><Input required type="email" disabled={isApiMode && Boolean(editing)} value={draft.email} onChange={(e)=>setDraft({...draft,email:e.target.value})}/></label><label className="space-y-1 text-sm"><span>Função</span><Input value={draft.jobTitle} onChange={(e)=>setDraft({...draft,jobTitle:e.target.value})}/></label><label className="space-y-1 text-sm"><span>Telefone</span><Input value={draft.phone} onChange={(e)=>setDraft({...draft,phone:e.target.value})}/></label><label className="space-y-1 text-sm"><span>Faculdade / unidade</span><select className={field} value={draft.facultyId} onChange={(e)=>setDraft({...draft,facultyId:e.target.value,departmentId:""})}><option value="">Seleccionar unidade</option>{(isApiMode ? apiFaculties : faculties).map((f)=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label><label className="space-y-1 text-sm"><span>Departamento</span><select className={field} value={draft.departmentId} onChange={(e)=>setDraft({...draft,departmentId:e.target.value})}><option value="">Seleccionar departamento</option>{availableDepartments.map((d)=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className="space-y-1 text-sm"><span>Sector</span><Input list="support-ms-operator-sectors" value={draft.sectorName} onChange={(e)=>setDraft({...draft,sectorName:e.target.value})}/><datalist id="support-ms-operator-sectors">{(isApiMode ? apiSectors : []).filter((sector)=>sector.departmentId===draft.departmentId).map((sector)=><option key={sector.id} value={sector.name}/>)}</datalist></label><label className="space-y-1 text-sm"><span>Capacidade de tickets activos</span><Input type="number" min="1" max="50" value={draft.maxActiveTickets} onChange={(e)=>setDraft({...draft,maxActiveTickets:e.target.value})}/></label><label className="space-y-1 text-sm"><span>Disponibilidade</span><select className={field} value={draft.availability} onChange={(e)=>setDraft({...draft,availability:e.target.value as OperatorAvailability})}><option value="available">Disponível</option><option value="busy">Ocupado</option><option value="unavailable">Indisponível</option></select></label>{!editing && <label className="space-y-1 text-sm sm:col-span-2"><span>Palavra-passe inicial *</span><Input required minLength={isApiMode ? 12 : 6} type="password" value={draft.password} onChange={(e)=>setDraft({...draft,password:e.target.value})}/></label>}</div><div><p className="mb-2 text-sm font-medium">Especialidades técnicas</p><div className="grid gap-2 sm:grid-cols-2">{specialtiesList.map((s)=><label key={s} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.specialties.includes(s)} onChange={()=>toggleSpecialty(s)}/>{s}</label>)}</div></div>{error && <p className="text-sm text-red-600">{error}</p>}<div className="sticky bottom-0 flex flex-col-reverse justify-end gap-2 border-t bg-background/95 pt-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur sm:flex-row"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancelar</Button><Button type="submit">Guardar técnico</Button></div></form></div></div>}
  </div>;
}
