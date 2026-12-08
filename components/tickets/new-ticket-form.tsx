"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Info, Send } from "lucide-react";\nimport Link from "next/link";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DismissibleAlert } from "@/components/ui/dismissible-alert";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { apiRequest } from "@/lib/api/client";
import { departments } from "@/lib/mock/data";

const categories = [
  "Computadores e hardware",
  "Redes e Internet",
  "Software e aplicações",
  "Impressoras e periféricos",
  "Segurança informática",
  "Servidores e sistemas",
  "Contas e acessos",
  "Outros problemas informáticos",
];

const equipmentTypes = [
  "Computador de secretária",
  "Computador portátil",
  "Impressora",
  "Router",
  "Switch de rede",
  "Servidor",
  "Monitor",
  "Outro",
];

const fieldClass =
  "flex h-10 w-full rounded-md border border-sky-200 bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-sky-700";

export function NewTicketForm() {
  const { user, isApiMode } = useAuth();
  const { createTicket } = useTickets();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [departmentId, setDepartmentId] = useState(user?.departmentId ?? "");
  const [departmentOptions, setDepartmentOptions] = useState(departments);
  const [sectorOptions, setSectorOptions] = useState<{ id: string; name: string; departmentId: string }[]>([]);
  const [sectorName, setSectorName] = useState(user?.sectorName ?? "");
  const [equipmentType, setEquipmentType] = useState("");
  const [equipmentBrand, setEquipmentBrand] = useState("");
  const [equipmentModel, setEquipmentModel] = useState("");
  const [equipmentIdentifier, setEquipmentIdentifier] = useState("");
  const [location, setLocation] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isApiMode) {
      let active = true;
      void apiRequest<Array<{ id: string; name: string; acronym: string; departments: Array<{ id: string; name: string; sectors: Array<{ id: string; name: string }> }> }>>("/api/v1/organization/structure")
        .then((units) => {
          if (!active) return;
          setDepartmentOptions(units.flatMap((unit) => unit.departments.map((department) => ({ id: department.id, name: department.name, facultyId: unit.id }))));
          setSectorOptions(units.flatMap((unit) => unit.departments.flatMap((department) => department.sectors.map((sector) => ({ ...sector, departmentId: department.id })))));
        })
        .catch((cause) => setError(cause instanceof Error ? cause.message : "Não foi possível carregar a estrutura organizacional."));
      return () => { active = false; };
    }
    try {
      const storedDepartments = localStorage.getItem("support-ms-departments");
      const storedSectors = localStorage.getItem("support-ms-sectors");
      if (storedDepartments) setDepartmentOptions(JSON.parse(storedDepartments));
      if (storedSectors) setSectorOptions(JSON.parse(storedSectors));
    } catch {
      // Mantém as opções iniciais da demonstração.
    }
  }, [isApiMode]);

  const selectedDepartment = useMemo(
    () => departmentOptions.find((department) => department.id === departmentId),
    [departmentOptions, departmentId],
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!title.trim() || !description.trim() || !category || !departmentId || !location.trim()) {
      setError("Preencha o assunto, categoria, descrição, departamento e localização.");
      return;
    }
    const selectedSector = sectorOptions.find((item) => item.departmentId === departmentId && item.name === sectorName.trim());
    const sectorId = selectedSector?.id ?? (sectorName.trim() === (user.sectorName ?? "") ? user.sectorId : undefined);
    setIsSaving(true);
    setError("");
    try {
      await createTicket({
        title: title.trim(), description: description.trim(), category, departmentId,
        sectorId, sectorName: sectorName.trim() || undefined, equipmentType: equipmentType || undefined,
        equipmentBrand: equipmentBrand.trim() || undefined,
        equipmentModel: equipmentModel.trim() || undefined,
        equipmentIdentifier: equipmentIdentifier.trim() || undefined,
        location: location.trim(),
      });
      setSuccess(true);
      setTitle(""); setDescription(""); setCategory(""); setEquipmentType("");
      setEquipmentBrand(""); setEquipmentModel(""); setEquipmentIdentifier(""); setLocation("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível registar a ocorrência.");
    } finally {
      setIsSaving(false);
    }
  }
  if (success) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100">
        <p className="font-semibold">Ocorrência registada com sucesso!</p>
        <p className="mt-1 text-sm opacity-90">
          A equipa de TI irá analisar e atribuir a ocorrência. Poderá acompanhar o ticket em Meus Chamados.
        </p>
        <Button className="mt-4 border-sky-200" variant="outline" onClick={() => setSuccess(false)}>
          Registar outra ocorrência
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full min-w-0 max-w-full space-y-6">
      <div className="flex min-w-0 gap-3 rounded-2xl border border-primary/15 bg-primary/[0.045] p-4 text-sm text-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <p className="min-w-0 break-words">
          Registe o problema com o máximo de detalhe possível. A equipa de TI irá validar a prioridade e atribuir um técnico.
        </p>
      </div>

      <section className="space-y-4">
        <h3 className="text-base font-semibold">Informações da ocorrência</h3>
        <div className="space-y-2">
          <Label htmlFor="ticket-title">Assunto / título do problema *</Label>
          <Input id="ticket-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Computador não liga" required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ticket-category">Categoria *</Label>
            <select id="ticket-category" className={fieldClass} value={category} onChange={(e) => setCategory(e.target.value)} required>
              <option value="">Seleccione a categoria</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ticket-department">Departamento *</Label>
            <select id="ticket-department" className={fieldClass} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} required>
              <option value="">Seleccione o departamento</option>
              {departmentOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ticket-sector">Sector / secção</Label>
            <input id="ticket-sector" list="ticket-sector-options" className={fieldClass} value={sectorName} onChange={(e) => setSectorName(e.target.value)} placeholder="Seleccione ou indique o sector" />
            <datalist id="ticket-sector-options">
              {sectorOptions.filter((item) => item.departmentId === departmentId).map((item) => <option key={item.id} value={item.name} />)}
            </datalist>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ticket-location">Localização *</Label>
            <Input id="ticket-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ex.: Bloco B, 1.º andar, sala 4" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket-desc">Descrição detalhada *</Label>
          <Textarea id="ticket-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Explique o que aconteceu, quando começou e como afecta o seu trabalho…" rows={5} required />
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-2">
          <AlertCircle className="size-4 text-primary" />
          <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">02 · Opcional</p><h3 className="mt-1 text-base font-semibold">Equipamento afectado</h3></div>
        </div>
        <p className="text-sm text-muted-foreground">Se o problema estiver relacionado com um equipamento, informe os dados que conhecer. Não é necessário conhecer a marca, o modelo ou o número de inventário.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="equipment-type">Tipo de equipamento</Label>
            <select id="equipment-type" className={fieldClass} value={equipmentType} onChange={(e) => setEquipmentType(e.target.value)}>
              <option value="">Seleccione o tipo</option>
              {equipmentTypes.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="equipment-brand">Marca</Label>
            <Input id="equipment-brand" value={equipmentBrand} onChange={(e) => setEquipmentBrand(e.target.value)} placeholder="Ex.: HP, Dell, Lenovo" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="equipment-model">Modelo</Label>
            <Input id="equipment-model" value={equipmentModel} onChange={(e) => setEquipmentModel(e.target.value)} placeholder="Modelo, se conhecido" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="equipment-id">Nome ou identificação do equipamento</Label>
            <Input id="equipment-id" value={equipmentIdentifier} onChange={(e) => setEquipmentIdentifier(e.target.value)} placeholder="Etiqueta, nome do PC ou referência" />
          </div>
        </div>
      </section>

      {error && <DismissibleAlert message={error} onDismiss={() => setError("")} variant="error" />}

      <Button type="submit" disabled={isSaving} className="h-11 w-full gap-2 rounded-xl shadow-sm sm:w-auto">
        <Send className="size-4" />
        {isSaving ? "A registar…" : "Registar ocorrência"}
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">* Campos obrigatórios. A prioridade será definida pela equipa de TI após a análise.</p>
    </form>
  );
}
