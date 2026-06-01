"use client";

import { useState } from "react";
import { AlertCircle, Info, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FacultyDepartmentSelect } from "@/components/forms/faculty-department-select";
import { DismissibleAlert } from "@/components/ui/dismissible-alert";
import { useAuth } from "@/components/providers/auth-provider";
import { addTicket } from "@/lib/mock/tickets";
import type { Ticket } from "@/lib/types";

export function NewTicketForm() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [facultyId, setFacultyId] = useState(user?.facultyId ?? "");
  const [departmentId, setDepartmentId] = useState(user?.departmentId ?? "");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!title.trim() || !description.trim()) {
      setError("Preencha título e descrição do problema.");
      return;
    }
    if (!facultyId || !departmentId) {
      setError("Associe o chamado a uma faculdade e departamento.");
      return;
    }

    const ticket: Ticket = {
      id: `tk-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      status: "aberto",
      priority: null,
      facultyId,
      departmentId,
      createdByUserId: user.id,
      createdAt: new Date().toISOString(),
    };

    addTicket(ticket);
    setSuccess(true);
    setError("");
    setTitle("");
    setDescription("");
  }

  if (success) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100">
        <p className="font-semibold">Chamado registado com sucesso!</p>
        <p className="mt-1 text-sm opacity-90">
          O Gestor do Sistema irá definir a prioridade. Acompanhe em Meus Chamados.
        </p>
        <Button
          className="mt-4 border-sky-200"
          variant="outline"
          onClick={() => setSuccess(false)}
        >
          Registar outro chamado
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full min-w-0 max-w-full space-y-5">
      <div className="flex min-w-0 gap-2 rounded-xl border border-sky-200 bg-sky-50/80 p-3 text-sm text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100">
        <Info className="size-4 shrink-0 text-sky-600" />
        <p className="min-w-0 break-words">
          A <strong>prioridade</strong> será definida pelo{" "}
          <strong>Gestor do Sistema</strong> após análise do seu pedido.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ticket-title">Título do problema</Label>
        <Input
          id="ticket-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex.: Impressora não funciona"
          className="border-sky-200 dark:border-sky-700"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ticket-desc">Descrição</Label>
        <Textarea
          id="ticket-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descreva o problema com o máximo de detalhe possível…"
          rows={4}
          className="border-sky-200 dark:border-sky-700"
          required
        />
      </div>

      <div className="min-w-0 overflow-hidden rounded-xl border border-sky-200 bg-sky-50/50 p-3 sm:p-4 dark:border-sky-800 dark:bg-sky-950/30">
        <p className="mb-3 flex min-w-0 items-start gap-2 text-sm font-medium text-sky-800 dark:text-sky-200">
          <AlertCircle className="size-4" />
          Local do problema (faculdade e departamento)
        </p>
        <FacultyDepartmentSelect
          facultyId={facultyId}
          departmentId={departmentId}
          onFacultyChange={setFacultyId}
          onDepartmentChange={setDepartmentId}
        />
      </div>

      {error && (
        <DismissibleAlert message={error} onDismiss={() => setError("")} variant="error" />
      )}

      <Button type="submit" className="h-11 w-full gap-2 bg-sky-500 text-white hover:bg-sky-600 sm:w-auto">
        <Send className="size-4" />
        Submeter chamado
      </Button>
    </form>
  );
}
