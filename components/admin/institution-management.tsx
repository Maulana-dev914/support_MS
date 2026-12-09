"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, FolderTree, Plus, Pencil, Trash2, Search, X, Save, Layers3 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { departments as initialDepartments, faculties as initialFaculties } from "@/lib/mock/data";
import type { Department, Faculty } from "@/lib/types";

type Sector = { id: string; name: string; departmentId: string };
type Tab = "faculties" | "departments" | "sectors";
const FACULTY_KEY = "support-ms-faculties";
const DEPARTMENT_KEY = "support-ms-departments";
const SECTOR_KEY = "support-ms-sectors";

const slug = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function InstitutionManagement({ initialTab = "faculties" }: { initialTab?: Tab }) {
  const { users, isApiMode } = useAuth();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [faculties, setFaculties] = useState<Faculty[]>(initialFaculties);
  const [departments, setDepartments] = useState<Department[]>(initialDepartments);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [query, setQuery] = useState("");
  const [departmentPage, setDepartmentPage] = useState(1);
  const [departmentPageSize, setDepartmentPageSize] = useState(10);
  const [facultyFilter, setFacultyFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [acronym, setAcronym] = useState("");
  const [facultyId, setFacultyId] = useState(initialFaculties[0]?.id ?? "");
  const [departmentId, setDepartmentId] = useState(initialDepartments[0]?.id ?? "");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (isApiMode) {
      void apiRequest<Array<{ id: string; name: string; acronym: string; departments: Array<{ id: string; name: string; sectors: Array<{ id: string; name: string }> }> }>>("/api/v1/organization/structure")
        .then((units) => {
          setFaculties(units.map((unit) => ({ id: unit.id, name: unit.name, acronym: unit.acronym })));
          setDepartments(units.flatMap((unit) => unit.departments.map((department) => ({ id: department.id, name: department.name, facultyId: unit.id }))));
          setSectors(units.flatMap((unit) => unit.departments.flatMap((department) => department.sectors.map((sector) => ({ ...sector, departmentId: department.id })))));
        })
        .catch((cause) => setError(cause instanceof Error ? cause.message : "Não foi possível carregar a estrutura organizacional."));
      return;
    }
    try {
      const f = localStorage.getItem(FACULTY_KEY);
      const d = localStorage.getItem(DEPARTMENT_KEY);
      const s = localStorage.getItem(SECTOR_KEY);
      if (f) setFaculties(JSON.parse(f));
      if (d) setDepartments(JSON.parse(d));
      if (s) setSectors(JSON.parse(s));
    } catch {
      setNotice("Não foi possível ler todos os registos guardados. Foram carregados os dados iniciais.");
    }
  }, [isApiMode]);

  function persist(nextFaculties: Faculty[], nextDepartments: Department[], nextSectors: Sector[]) {
    try {
      localStorage.setItem(FACULTY_KEY, JSON.stringify(nextFaculties));
      localStorage.setItem(DEPARTMENT_KEY, JSON.stringify(nextDepartments));
      localStorage.setItem(SECTOR_KEY, JSON.stringify(nextSectors));
      setFaculties(nextFaculties);
      setDepartments(nextDepartments);
      setSectors(nextSectors);
      setNotice("Estrutura institucional guardada neste navegador.");
      setError("");
      return true;
    } catch {
      setError("Não foi possível guardar. Verifique o espaço disponível no navegador.");
      return false;
    }
  }

  const filteredFaculties = useMemo(() => faculties.filter((f) => [f.name, f.acronym].some((v) => v.toLowerCase().includes(query.toLowerCase()))), [faculties, query]);
  const filteredDepartments = useMemo(() => departments.filter((d) => {
    const matchesQuery = d.name.toLowerCase().includes(query.toLowerCase());
    const matchesFaculty = facultyFilter === "all" || d.facultyId === facultyFilter;
    return matchesQuery && matchesFaculty;
  }), [departments, query, facultyFilter]);
  const filteredSectors = useMemo(() => sectors.filter((s) => {
    const dep = departments.find((d) => d.id === s.departmentId);
    return s.name.toLowerCase().includes(query.toLowerCase()) && (facultyFilter === "all" || dep?.facultyId === facultyFilter);
  }), [sectors, departments, query, facultyFilter]);

  const departmentPageCount = Math.max(1, Math.ceil(filteredDepartments.length / departmentPageSize));
  const visibleDepartments = filteredDepartments.slice((departmentPage - 1) * departmentPageSize, departmentPage * departmentPageSize);

  function startCreate() {
    setEditingId("");
    setName("");
    setAcronym("");
    setFacultyId(faculties[0]?.id ?? "");
    setDepartmentId(departments[0]?.id ?? "");
    setError("");
    setShowForm(true);
  }

  function startEditFaculty(item: Faculty) {
    setEditingId(item.id); setName(item.name); setAcronym(item.acronym); setError(""); setShowForm(true);
  }
  function startEditDepartment(item: Department) {
    setEditingId(item.id); setName(item.name); setFacultyId(item.facultyId); setError(""); setShowForm(true);
  }
  function startEditSector(item: Sector) {
    setEditingId(item.id); setName(item.name); setDepartmentId(item.departmentId); setError(""); setShowForm(true);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = name.trim();
    if (!clean) { setError("Indique o nome do registo."); return; }
    if (isApiMode) {
      try {
        if (tab === "faculties") {
          if (!acronym.trim()) { setError("Indique a sigla da unidade orgânica."); return; }
          const payload = { name: clean, acronym: acronym.trim().toUpperCase() };
          if (editingId) await apiRequest("/api/v1/organization/units/" + editingId, { method: "PATCH", body: JSON.stringify(payload) });
          else await apiRequest("/api/v1/organization/units", { method: "POST", body: JSON.stringify(payload) });
        } else if (tab === "departments") {
          if (!facultyId) { setError("Seleccione a unidade orgânica."); return; }
          const payload = { name: clean, organizationalUnitId: facultyId };
          if (editingId) await apiRequest("/api/v1/organization/departments/" + editingId, { method: "PATCH", body: JSON.stringify(payload) });
          else await apiRequest("/api/v1/organization/departments", { method: "POST", body: JSON.stringify(payload) });
        } else {
          if (!departmentId) { setError("Seleccione o departamento."); return; }
          const payload = { name: clean, departmentId };
          if (editingId) await apiRequest("/api/v1/organization/sectors/" + editingId, { method: "PATCH", body: JSON.stringify(payload) });
          else await apiRequest("/api/v1/organization/sectors", { method: "POST", body: JSON.stringify(payload) });
        }
        const units = await apiRequest<Array<{ id: string; name: string; acronym: string; departments: Array<{ id: string; name: string; sectors: Array<{ id: string; name: string }> }> }>>("/api/v1/organization/structure");
        setFaculties(units.map((unit) => ({ id: unit.id, name: unit.name, acronym: unit.acronym })));
        setDepartments(units.flatMap((unit) => unit.departments.map((department) => ({ id: department.id, name: department.name, facultyId: unit.id }))));
        setSectors(units.flatMap((unit) => unit.departments.flatMap((department) => department.sectors.map((sector) => ({ ...sector, departmentId: department.id })))));
        setNotice(editingId ? "Registo institucional actualizado no servidor." : "Estrutura institucional guardada no servidor.");
        setShowForm(false); setError("");
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível guardar o registo."); }
      return;
    }
    if (tab === "faculties") {
      if (!acronym.trim()) { setError("Indique a sigla da faculdade."); return; }
      if (faculties.some((f) => f.id !== editingId && (f.name.toLowerCase() === clean.toLowerCase() || f.acronym.toLowerCase() === acronym.trim().toLowerCase()))) { setError("Já existe uma faculdade com esse nome ou sigla."); return; }
      const item = { id: editingId || `fac-${slug(clean)}-${Date.now()}`, name: clean, acronym: acronym.trim().toUpperCase() };
      const next = editingId ? faculties.map((f) => f.id === editingId ? item : f) : [...faculties, item];
      persist(next, departments, sectors);
    } else if (tab === "departments") {
      if (!facultyId) { setError("Seleccione a faculdade a que pertence o departamento."); return; }
      if (departments.some((d) => d.id !== editingId && d.facultyId === facultyId && d.name.toLowerCase() === clean.toLowerCase())) { setError("Este departamento já existe nesta faculdade."); return; }
      const item = { id: editingId || `dep-${slug(clean)}-${Date.now()}`, name: clean, facultyId };
      const next = editingId ? departments.map((d) => d.id === editingId ? item : d) : [...departments, item];
      persist(faculties, next, sectors);
    } else {
      if (!departmentId) { setError("Seleccione o departamento do sector."); return; }
      if (sectors.some((s) => s.id !== editingId && s.departmentId === departmentId && s.name.toLowerCase() === clean.toLowerCase())) { setError("Este sector já existe neste departamento."); return; }
      const item = { id: editingId || `sec-${slug(clean)}-${Date.now()}`, name: clean, departmentId };
      const next = editingId ? sectors.map((s) => s.id === editingId ? item : s) : [...sectors, item];
      persist(faculties, departments, next);
    }
    setShowForm(false);
  }

  async function removeFaculty(item: Faculty) {
    if (isApiMode) {
      try {
        await apiRequest("/api/v1/organization/units/" + item.id, { method: "DELETE" });
        const units = await apiRequest<Array<{ id: string; name: string; acronym: string; departments: Array<{ id: string; name: string; sectors: Array<{ id: string; name: string }> }> }>>("/api/v1/organization/structure");
        setFaculties(units.map((unit) => ({ id: unit.id, name: unit.name, acronym: unit.acronym })));
        setDepartments(units.flatMap((unit) => unit.departments.map((department) => ({ id: department.id, name: department.name, facultyId: unit.id }))));
        setSectors(units.flatMap((unit) => unit.departments.flatMap((department) => department.sectors.map((sector) => ({ ...sector, departmentId: department.id })))));
        setNotice("Unidade orgânica desactivada.");
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível desactivar a unidade."); }
      return;
    }
    const hasDepartments = departments.some((d) => d.facultyId === item.id);
    const hasUsers = users.some((u) => u.facultyId === item.id);
    if (hasDepartments || hasUsers) { setError("Não é possível eliminar: existem departamentos ou utilizadores associados. Transfira primeiro esses registos."); return; }
    if (window.confirm(`Eliminar a faculdade "${item.name}"?`)) persist(faculties.filter((f) => f.id !== item.id), departments, sectors);
  }
  async function removeDepartment(item: Department) {
    if (isApiMode) {
      try {
        await apiRequest("/api/v1/organization/departments/" + item.id, { method: "DELETE" });
        const units = await apiRequest<Array<{ id: string; name: string; acronym: string; departments: Array<{ id: string; name: string; sectors: Array<{ id: string; name: string }> }> }>>("/api/v1/organization/structure");
        setFaculties(units.map((unit) => ({ id: unit.id, name: unit.name, acronym: unit.acronym })));
        setDepartments(units.flatMap((unit) => unit.departments.map((department) => ({ id: department.id, name: department.name, facultyId: unit.id }))));
        setSectors(units.flatMap((unit) => unit.departments.flatMap((department) => department.sectors.map((sector) => ({ ...sector, departmentId: department.id })))));
        setNotice("Departamento desactivado.");
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível desactivar o departamento."); }
      return;
    }
    const hasUsers = users.some((u) => u.departmentId === item.id);
    const hasSectors = sectors.some((s) => s.departmentId === item.id);
    if (hasUsers || hasSectors) { setError("Não é possível eliminar: existem utilizadores ou sectores associados."); return; }
    if (window.confirm(`Eliminar o departamento "${item.name}"?`)) persist(faculties, departments.filter((d) => d.id !== item.id), sectors);
  }
  async function removeSector(item: Sector) {
    if (isApiMode) {
      try {
        await apiRequest("/api/v1/organization/sectors/" + item.id, { method: "DELETE" });
        const units = await apiRequest<Array<{ id: string; name: string; acronym: string; departments: Array<{ id: string; name: string; sectors: Array<{ id: string; name: string }> }> }>>("/api/v1/organization/structure");
        setFaculties(units.map((unit) => ({ id: unit.id, name: unit.name, acronym: unit.acronym })));
        setDepartments(units.flatMap((unit) => unit.departments.map((department) => ({ id: department.id, name: department.name, facultyId: unit.id }))));
        setSectors(units.flatMap((unit) => unit.departments.flatMap((department) => department.sectors.map((sector) => ({ ...sector, departmentId: department.id })))));
        setNotice("Sector desactivado.");
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível desactivar o sector."); }
      return;
    }
    if (window.confirm(`Eliminar o sector "${item.name}"?`)) persist(faculties, departments, sectors.filter((s) => s.id !== item.id));
  }

  const title = tab === "faculties" ? "Faculdades e Unidades Orgânicas" : tab === "departments" ? "Gestão de Departamentos" : "Gestão de Sectores";
  const count = tab === "faculties" ? faculties.length : tab === "departments" ? departments.length : sectors.length;

  return (
    <div className="w-full min-w-0 space-y-4 pb-8 sm:space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><div className="flex items-center gap-2 text-sm text-muted-foreground"><Building2 className="size-4" /> Administração institucional</div><h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{isApiMode ? "Estrutura institucional partilhada e gerida no servidor." : "Organize a estrutura institucional usada nos registos e chamados."}</p></div>
        <Button onClick={startCreate}><Plus className="mr-2 size-4" />Adicionar {tab === "faculties" ? "faculdade" : tab === "departments" ? "departamento" : "sector"}</Button>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <Card size="sm" className="min-w-0 rounded-2xl border-border/80 shadow-[0_2px_12px_rgba(22,42,60,0.035)]"><CardContent className="pt-3"><p className="text-xs text-muted-foreground">Faculdades</p><p className="text-2xl font-semibold">{faculties.length}</p></CardContent></Card>
        <Card size="sm"><CardContent className="pt-3"><p className="text-xs text-muted-foreground">Departamentos</p><p className="text-2xl font-semibold">{departments.length}</p></CardContent></Card>
        <Card size="sm"><CardContent className="pt-3"><p className="text-xs text-muted-foreground">Sectores registados</p><p className="text-2xl font-semibold">{sectors.length}</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-2 pt-4">
          <Button variant={tab === "faculties" ? "default" : "outline"} onClick={() => { setTab("faculties"); setQuery(""); setError(""); }}><Building2 className="mr-2 size-4" />Faculdades</Button>
          <Button variant={tab === "departments" ? "default" : "outline"} onClick={() => { setTab("departments"); setQuery(""); setDepartmentPage(1); setError(""); }}><FolderTree className="mr-2 size-4" />Departamentos</Button>
          <Button variant={tab === "sectors" ? "default" : "outline"} onClick={() => { setTab("sectors"); setQuery(""); setError(""); }}><Layers3 className="mr-2 size-4" />Sectores</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-3"><div><CardTitle>{title}</CardTitle><CardDescription>{tab === "departments" ? `${filteredDepartments.length} departamento(s) encontrados. Navegue por páginas sem percorrer uma lista interminável.` : `${count} registo(s). Pesquise e mantenha a estrutura organizada.`}</CardDescription></div>
          <div className="grid gap-2 sm:grid-cols-[1fr_240px]"><div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={query} onChange={(e) => { setQuery(e.target.value); setDepartmentPage(1); }} placeholder={tab === "departments" ? "Pesquisar departamento..." : "Pesquisar..."} /></div>
          {tab !== "faculties" && <select className="h-9 rounded-lg border border-input bg-background px-3 text-sm" value={facultyFilter} onChange={(e) => { setFacultyFilter(e.target.value); setDepartmentPage(1); }}><option value="all">Todas as faculdades</option>{faculties.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>}</div>
        </CardHeader>
        <CardContent>
          {tab === "faculties" && <div className="space-y-2">{filteredFaculties.map((f) => <div key={f.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3 transition-colors hover:bg-muted/20"><div className="flex min-w-0 items-center gap-3"><div className="rounded-lg bg-primary/10 p-2 text-primary"><Building2 className="size-5" /></div><div><p className="font-medium">{f.name}</p><p className="text-xs text-muted-foreground">{f.acronym} · {departments.filter((d) => d.facultyId === f.id).length} departamento(s)</p></div></div><div className="flex gap-1"><Button size="icon-sm" variant="ghost" onClick={() => startEditFaculty(f)} aria-label="Editar"><Pencil className="size-4" /></Button><Button size="icon-sm" variant="ghost" onClick={() => void removeFaculty(f)} aria-label="Desactivar"><Trash2 className="size-4" /></Button></div></div>)}{filteredFaculties.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma faculdade encontrada.</p>}</div>}
          {tab === "departments" && <div className="space-y-2">{visibleDepartments.map((d) => <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div className="min-w-0"><p className="font-medium">{d.name}</p><p className="text-xs text-muted-foreground">{faculties.find((f) => f.id === d.facultyId)?.name ?? "Unidade não encontrada"} · {sectors.filter((s) => s.departmentId === d.id).length} sector(es)</p></div><div className="flex gap-1"><Button size="icon-sm" variant="ghost" onClick={() => startEditDepartment(d)} aria-label="Editar"><Pencil className="size-4" /></Button><Button size="icon-sm" variant="ghost" onClick={() => void removeDepartment(d)} aria-label="Desactivar"><Trash2 className="size-4" /></Button></div></div>)}{filteredDepartments.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhum departamento encontrado. Experimente alterar a pesquisa ou a faculdade.</p>}{filteredDepartments.length > 0 && <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span>A mostrar <strong className="text-foreground">{(departmentPage - 1) * departmentPageSize + 1}–{Math.min(departmentPage * departmentPageSize, filteredDepartments.length)}</strong> de <strong className="text-foreground">{filteredDepartments.length}</strong></span><label className="flex items-center gap-2">Por página<select aria-label="Departamentos por página" className="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground" value={departmentPageSize} onChange={(e) => { setDepartmentPageSize(Number(e.target.value)); setDepartmentPage(1); }}><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select></label></div><div className="flex items-center justify-between gap-2 sm:justify-end"><Button size="sm" variant="outline" disabled={departmentPage <= 1} onClick={() => setDepartmentPage((page) => Math.max(1, page - 1))}>Anterior</Button><span className="min-w-20 text-center text-xs tabular-nums text-muted-foreground">Página {departmentPage} de {departmentPageCount}</span><Button size="sm" variant="outline" disabled={departmentPage >= departmentPageCount} onClick={() => setDepartmentPage((page) => Math.min(departmentPageCount, page + 1))}>Seguinte</Button></div></div>}</div>}
          {tab === "sectors" && <div className="space-y-2">{filteredSectors.map((s) => <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{s.name}</p><p className="text-xs text-muted-foreground">{departments.find((d) => d.id === s.departmentId)?.name ?? "Departamento não encontrado"}</p></div><div className="flex gap-1"><Button size="icon-sm" variant="ghost" onClick={() => startEditSector(s)} aria-label="Editar"><Pencil className="size-4" /></Button><Button size="icon-sm" variant="ghost" onClick={() => void removeSector(s)} aria-label="Desactivar"><Trash2 className="size-4" /></Button></div></div>)}{filteredSectors.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Ainda não existem sectores registados. Adicione o primeiro sector.</p>}</div>}
        </CardContent>
      </Card>

      {(error || notice) && <p className={`text-sm ${error ? "text-red-600" : "text-muted-foreground"}`} role="status">{error || notice}</p>}
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground"><strong className="text-foreground">Demonstração:</strong> alterações guardadas apenas neste navegador. Os dados iniciais são fictícios. A sincronização entre utilizadores depende de uma API e base de dados centralizadas.</div>

      {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}>
        <div role="dialog" aria-modal="true" className="my-3 max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border/80 bg-background shadow-2xl sm:my-6 sm:max-h-[calc(100dvh-3rem)]">
          <div className="flex items-center justify-between border-b p-5"><div><h2 className="font-semibold">{editingId ? "Editar registo" : "Novo registo"}</h2><p className="text-sm text-muted-foreground">{tab === "faculties" ? "Dados da faculdade." : tab === "departments" ? "Associe o departamento a uma faculdade." : "Associe o sector a um departamento."}</p></div><Button variant="ghost" size="icon" onClick={() => setShowForm(false)} aria-label="Fechar"><X className="size-4" /></Button></div>
          <form onSubmit={(event) => void save(event)} className="space-y-4 p-5">
            <label className="block space-y-1 text-sm"><span className="font-medium">Nome *</span><Input autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder={tab === "faculties" ? "Nome da faculdade" : tab === "departments" ? "Nome do departamento" : "Nome do sector"} /></label>
            {tab === "faculties" && <label className="block space-y-1 text-sm"><span className="font-medium">Sigla *</span><Input required value={acronym} onChange={(e) => setAcronym(e.target.value)} placeholder="Ex.: FC" /></label>}
            {tab === "departments" && <label className="block space-y-1 text-sm"><span className="font-medium">Faculdade *</span><select required className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20" value={facultyId} onChange={(e) => setFacultyId(e.target.value)}>{faculties.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>}
            {tab === "sectors" && <label className="block space-y-1 text-sm"><span className="font-medium">Departamento *</span><select required className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="sticky bottom-0 flex flex-col-reverse justify-end gap-2 border-t bg-background/95 pt-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur sm:flex-row"><Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button><Button type="submit"><Save className="mr-2 size-4" />Guardar</Button></div>
          </form>
        </div>
      </div>}
    </div>
  );
}
