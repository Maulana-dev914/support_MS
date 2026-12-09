"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MessageSquare, RotateCcw, CheckCircle2, Clock3 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import type { Ticket, TicketActivity } from "@/lib/types";

const statusLabels: Record<Ticket["status"], string> = {
  aberto: "Novo", pendente: "Pendente", em_progresso: "Em resolução", resolvido: "Resolvido", fechado: "Encerrado",
};

export function TicketDetailsPage() {
  const { user, isApiMode } = useAuth();
  const { getTicketDetails, addActivity, confirmResolution: confirmResolutionApi, reopenTicket: reopenTicketApi } = useTickets();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [activities, setActivities] = useState<TicketActivity[]>([]);
  const [comment, setComment] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  const ticketId = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("id") : null;
  const refresh = async () => {
    if (!ticketId) { setTicket(null); setActivities([]); setLoading(false); return; }
    try {
      const details = await getTicketDetails(ticketId);
      setTicket(details?.ticket ?? null);
      setActivities(details?.activities ?? []);
    } catch (cause) {
      setTicket(null); setActivities([]);
      setNotice(cause instanceof Error ? cause.message : "Não foi possível carregar a ocorrência.");
    } finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); }, [ticketId, getTicketDetails]);

  const canView = useMemo(() => {
    if (!user || !ticket) return false;
    if (user.role === "admin" || user.role === "manager") return true;
    if (user.role === "operator") return ticket.assignedToUserId === user.id;
    return ticket.createdByUserId === user.id;
  }, [user, ticket]);

  async function addComment() {
    if (!user || !ticket || comment.trim().length < 2) {
      setNotice("Escreva uma mensagem com pelo menos 2 caracteres.");
      return;
    }
    try {
      await addActivity({ ticketId: ticket.id, authorId: user.id, authorName: user.name, authorRole: user.role, type: "comment", content: comment.trim() });
      setComment("");
      setNotice("Comentário registado com sucesso.");
      await refresh();
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Não foi possível registar o comentário.");
    }
  }

  async function confirmResolution() {
    if (!user || user.role !== "requester" || !ticket || ticket.createdByUserId !== user.id || ticket.status !== "resolvido") return;
    try {
      await confirmResolutionApi(ticket.id);
      setNotice("Resolução confirmada. A ocorrência foi encerrada.");
      await refresh();
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Não foi possível confirmar a resolução."); }
  }

  async function reopenTicket() {
    if (!user || user.role !== "requester" || !ticket || ticket.createdByUserId !== user.id || ticket.status !== "fechado") return;
    try {
      await reopenTicketApi(ticket.id);
      setNotice("Ocorrência reaberta e devolvida à equipa de TI.");
      await refresh();
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Não foi possível reabrir a ocorrência."); }
  }

  if (loading) return <p className="text-sm text-muted-foreground">A carregar ocorrência…</p>;
  if (!ticket || !canView) return <section className="space-y-3 rounded-xl border p-6"><h1 className="text-xl font-semibold">Ocorrência indisponível</h1><p className="text-sm text-muted-foreground">O registo não existe ou a sua conta não tem acesso a esta ocorrência.</p><Link href="/" className="text-sm font-medium text-primary hover:underline">Voltar ao painel</Link></section>;

  const equipment = [ticket.equipmentType, ticket.equipmentBrand, ticket.equipmentModel, ticket.equipmentIdentifier].filter(Boolean).join(" · ");
  return <div className="mx-auto w-full min-w-0 max-w-4xl space-y-4 pb-8 sm:space-y-5">
    <Link href={user?.role === "requester" ? "/requester/tickets" : user?.role === "operator" ? "/operator/tickets" : "/manager/tickets"} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4"/> Voltar à lista</Link>
    <header className="min-w-0 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_2px_12px_rgba(22,42,60,0.035)] sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-semibold text-primary">{ticket.ticketNumber??ticket.id}</span><span className="rounded-full bg-muted px-2 py-1">{statusLabels[ticket.status]}</span><span className="rounded-full bg-muted px-2 py-1">Prioridade: {ticket.priority ?? "Por classificar"}</span></div>
      <h1 className="mt-3 break-words text-xl font-semibold tracking-tight sm:text-2xl">{ticket.title}</h1>
      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{ticket.description}</p>
      <div className="mt-4 grid min-w-0 gap-3 border-t border-border/70 pt-4 text-sm sm:grid-cols-2">
        <div><p className="text-xs text-muted-foreground">Categoria</p><p>{ticket.category ?? "Não indicada"}</p></div>
        <div><p className="text-xs text-muted-foreground">Departamento / sector</p><p>{ticket.departmentName ?? ticket.departmentId}{ticket.sectorName ? " · "+ticket.sectorName : ""}</p></div>
        <div><p className="text-xs text-muted-foreground">Localização</p><p>{ticket.location ?? "Não indicada"}</p></div>
        <div><p className="text-xs text-muted-foreground">Equipamento declarado</p><p>{equipment || "Não indicado"}</p></div>
        <div><p className="text-xs text-muted-foreground">Criado em</p><p>{new Date(ticket.createdAt).toLocaleString("pt-PT")}</p></div>
        <div><p className="text-xs text-muted-foreground">Técnico atribuído</p><p>{ticket.assignedToUserId ?? "Por atribuir"}</p></div>
      </div>
      {(ticket.diagnosis || ticket.intervention) && <div className="mt-4 grid min-w-0 gap-3 border-t border-border/70 pt-4 sm:grid-cols-2"><div><h2 className="text-sm font-semibold">Diagnóstico técnico</h2><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{ticket.diagnosis || "Ainda não registado."}</p></div><div><h2 className="text-sm font-semibold">Intervenção / solução</h2><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{ticket.intervention || "Ainda não registada."}</p></div></div>}
      {user?.role === "requester" && ticket.createdByUserId === user.id && <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
        {ticket.status === "resolvido" && <button onClick={()=>void confirmResolution()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"><CheckCircle2 className="size-4"/> Confirmar resolução</button>}
        {ticket.status === "fechado" && <button onClick={()=>void reopenTicket()} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"><RotateCcw className="size-4"/> Reabrir ocorrência</button>}
      </div>}
    </header>
    {notice && <p role="status" className="rounded-lg border bg-muted/50 p-3 text-sm">{notice}</p>}
    <section className="min-w-0 space-y-3 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_2px_12px_rgba(22,42,60,0.035)] sm:p-5">
      <div className="flex items-center gap-2"><Clock3 className="size-5 text-primary"/><h2 className="font-semibold">Histórico da ocorrência</h2></div>
      {!activities.length ? <p className="text-sm text-muted-foreground">Ainda não existem eventos registados. O histórico detalhado será centralizado no backend.</p> : <ol className="space-y-4">{activities.map((item) => <li key={item.id} className="flex gap-3"><span className="mt-1 size-2 shrink-0 rounded-full bg-primary"/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium">{item.authorName} <span className="font-normal text-muted-foreground">· {item.authorRole}</span></p><time className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString("pt-PT")}</time></div><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{item.content}</p></div></li>)}</ol>}
    </section>
    <section className="space-y-3 rounded-xl border bg-card p-5">
      <div className="flex items-center gap-2"><MessageSquare className="size-5 text-primary"/><h2 className="font-semibold">Comentários e esclarecimentos</h2></div>
      <textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={4} maxLength={2000} placeholder="Escreva uma mensagem relacionada com esta ocorrência…" className="w-full rounded-lg border bg-background p-3 text-sm"/>
      <div className="flex justify-end"><button onClick={()=>void addComment()} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Adicionar comentário</button></div>
      {!isApiMode&&<p className="text-xs text-muted-foreground">Demonstração local: comentários e histórico ficam neste navegador.</p>}
    </section>
  </div>;
}
