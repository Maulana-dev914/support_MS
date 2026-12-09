"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { getDepartment } from "@/lib/mock/data";
import type { Ticket, TicketStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { DismissibleAlert } from "@/components/ui/dismissible-alert";

type View = "assigned" | "pending" | "urgent" | "history";
const labels: Record<TicketStatus,string> = { aberto:"Novo", pendente:"Pendente", em_progresso:"Em resolução", resolvido:"Resolvido", fechado:"Encerrado" };
const statuses: TicketStatus[] = ["em_progresso","pendente","resolvido"];
const input = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20";
const area = "min-h-24 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20";

export function OperatorTicketsPanel({view="assigned"}:{view?:View}) {
 const {user,isApiMode}=useAuth();
 const {tickets,refresh,updateTicket,addActivity,isLoading}=useTickets();
 const [drafts,setDrafts]=useState<Record<string,{status:TicketStatus;diagnosis:string;intervention:string}>>({});
 const [query,setQuery]=useState("");
 const [message,setMessage]=useState("");
 useEffect(()=>{void refresh();},[refresh]);
 const assigned=useMemo(()=>tickets.filter(t=>t.assignedToUserId===user?.id),[tickets,user?.id]);
 const visible=assigned.filter(t=>{
  if(view==="pending"&&t.status!=="pendente")return false;
  if(view==="urgent"&&t.priority!=="urgente")return false;
  if(view==="history"&&t.status!=="resolvido"&&t.status!=="fechado")return false;
  if(view==="assigned"&&(t.status==="resolvido"||t.status==="fechado"))return false;
  const q=query.trim().toLowerCase();
  return !q||[t.id,t.title,t.description,t.category??""].some(v=>v.toLowerCase().includes(q));
 });
 const title=view==="pending"?"Ocorrências pendentes":view==="urgent"?"Ocorrências críticas":view==="history"?"Histórico de resoluções":"As minhas ocorrências atribuídas";
 const draft=(t:Ticket)=>drafts[t.id]??{status:t.status,diagnosis:t.diagnosis??"",intervention:t.intervention??""};
 const change=(t:Ticket,p:Partial<ReturnType<typeof draft>>)=>setDrafts(s=>({...s,[t.id]:{...draft(t),...p}}));
 async function save(t:Ticket){
  if(!user||t.assignedToUserId!==user.id){setMessage("Não tem autorização para actualizar esta ocorrência.");return;}
  const d=draft(t);
  if(d.status==="resolvido"&&!d.intervention.trim()){setMessage("Registe a solução antes de marcar como resolvido.");return;}
  try {
   await updateTicket(t.id,{status:d.status,diagnosis:d.diagnosis.trim()||undefined,intervention:d.intervention.trim()||undefined});
   if(!isApiMode){
    if(d.status!==t.status) await addActivity({ticketId:t.id,authorId:user.id,authorName:user.name,authorRole:user.role,type:"status",content:"Estado alterado de "+labels[t.status]+" para "+labels[d.status]+"."});
    if(d.diagnosis.trim()&&d.diagnosis.trim()!==(t.diagnosis??"")) await addActivity({ticketId:t.id,authorId:user.id,authorName:user.name,authorRole:user.role,type:"diagnosis",content:d.diagnosis.trim()});
    if(d.intervention.trim()&&d.intervention.trim()!==(t.intervention??"")) await addActivity({ticketId:t.id,authorId:user.id,authorName:user.name,authorRole:user.role,type:"intervention",content:d.intervention.trim()});
   }
   setMessage("Actualização guardada: "+(t.ticketNumber??t.id));
  } catch(cause) {
   setMessage(cause instanceof Error?cause.message:"Não foi possível guardar a actualização.");
  }
 }
 return <div className="min-w-0 space-y-5">
  {message&&<DismissibleAlert message={message} onDismiss={()=>setMessage("")} variant="info"/>}
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-semibold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">Consulte e actualize apenas as ocorrências atribuídas à sua conta.</p></div><Button variant="outline" onClick={()=>void refresh()} className="sm:w-auto">Actualizar lista</Button></div>
  <input className={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar por código, assunto ou categoria…"/>
  {!visible.length?<div className="rounded-xl border border-dashed p-8 text-center"><p className="font-medium">Nenhuma ocorrência nesta lista</p><p className="mt-1 text-sm text-muted-foreground">{!assigned.length?"O coordenador de TI ainda não atribuiu ocorrências à sua conta.":"Não existem resultados para esta pesquisa."}</p></div>:visible.map(t=>{
   const d=draft(t);const depName=t.departmentName??getDepartment(t.departmentId)?.name;
   return <article key={t.id} className="min-w-0 space-y-4 rounded-2xl border border-border/80 bg-card p-3.5 shadow-[0_2px_12px_rgba(22,42,60,0.035)] sm:p-5">
    <div className="flex flex-wrap gap-2 text-xs"><b className="text-sky-700">{t.ticketNumber??t.id}</b><span className="rounded-full bg-muted px-2 py-1">{labels[t.status]}</span><span className="rounded-full bg-amber-100 px-2 py-1 text-amber-900">Prioridade: {t.priority??"Por definir"}</span></div>
    <div><h3 className="font-semibold">{t.title}</h3><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{t.description}</p><p className="mt-2 text-xs text-muted-foreground">{t.category??"Sem categoria"} · {depName??"Departamento não identificado"}{t.sectorName?" · "+t.sectorName:""}{t.location?" · "+t.location:""}</p>{(t.equipmentType||t.equipmentIdentifier)&&<p className="mt-1 text-xs text-muted-foreground">Equipamento: {[t.equipmentType,t.equipmentBrand,t.equipmentModel,t.equipmentIdentifier].filter(Boolean).join(" · ")}</p>}</div>
    <Link href={`/tickets/details?id=${encodeURIComponent(t.id)}`} className="inline-flex text-sm font-medium text-primary hover:underline">Abrir detalhes, comentários e histórico →</Link>
    {view==="history"?<div className="grid gap-3 rounded-lg bg-muted/50 p-3 text-sm sm:grid-cols-2"><div><b>Diagnóstico</b><p className="mt-1 whitespace-pre-wrap text-muted-foreground">{t.diagnosis||"Não registado."}</p></div><div><b>Intervenção</b><p className="mt-1 whitespace-pre-wrap text-muted-foreground">{t.intervention||"Não registada."}</p></div></div>:<>
     <label className="block space-y-1 text-sm"><span className="font-medium">Estado</span><select className={input} value={d.status} onChange={e=>change(t,{status:e.target.value as TicketStatus})}>{statuses.map(s=><option key={s} value={s}>{labels[s]}</option>)}</select></label>
     <div className="grid gap-3 md:grid-cols-2"><label className="space-y-1 text-sm"><span className="font-medium">Diagnóstico técnico</span><textarea className={area} rows={3} value={d.diagnosis} onChange={e=>change(t,{diagnosis:e.target.value})} placeholder="Causa identificada e testes efectuados…"/></label><label className="space-y-1 text-sm"><span className="font-medium">Intervenção / solução</span><textarea className={area} rows={3} value={d.intervention} onChange={e=>change(t,{intervention:e.target.value})} placeholder="Acções realizadas e resultado…"/></label></div>
     <div className="flex justify-end border-t pt-3"><Button onClick={()=>void save(t)} className="sm:w-auto">Guardar actualização</Button></div>
    </>}
   </article>;
  })}
  {!isApiMode&&<p className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">Demonstração local: os dados ficam guardados neste navegador. A segurança efectiva exige backend e validação de permissões no servidor.</p>}
 </div>;
}