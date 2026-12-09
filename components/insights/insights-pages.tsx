"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { useTickets } from "@/components/providers/ticket-provider";
import { getDepartment } from "@/lib/mock/data";
import { apiRequest } from "@/lib/api/client";
import type { Ticket, TicketStatus } from "@/lib/types";

type PageKind = "analytics" | "reports" | "department" | "priority" | "knowledge" | "assets" | "history" | "help" | "support";
type ApiReportSummary = {
  totals: { total: number; open: number; resolved: number; closed: number; slaAtRisk: number };
  byStatus: Array<{ status: TicketStatus; count: number }>;
  byPriority: Array<{ priority: string | null; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
  byDepartment: Array<{ departmentId: string; department: string; count: number }>;
};
type KnowledgeApiArticle = { id: string; title: string; summary: string; category: string; body: string; status: string; authorId: string };
type KnowledgeArticleView = { id: string; title: string; summary: string; category: string; level: string; steps: string[]; authorId?: string; status?: string };
function mapKnowledgeRows(rows: KnowledgeApiArticle[]): KnowledgeArticleView[] {
  return rows.map((row) => ({
    id: row.id, title: row.title, summary: row.summary, category: row.category,
    level: row.status === "published" ? "Publicado" : row.status === "archived" ? "Arquivado" : "Rascunho",
    status: row.status, authorId: row.authorId,
    steps: row.body.split(/\r?\n+/).map((line) => line.replace(/^[-*•]\s*/, "").trim()).filter(Boolean),
  }));
}
const statusLabels: Record<TicketStatus, string> = { aberto: "Novo", pendente: "Pendente", em_progresso: "Em resolução", resolvido: "Resolvido", fechado: "Encerrado" };
const priorityLabels: Record<string, string> = { baixa: "Baixa", media: "Média", alta: "Alta", urgente: "Crítica", "null": "Por classificar" };
const dateLabel = (value: string) => new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium" }).format(new Date(value));
const hoursBetween = (a: string, b: string) => Math.max(0, (new Date(b).getTime() - new Date(a).getTime()) / 3600000);

function Metric({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return <div className="min-w-0 rounded-2xl border border-border/80 bg-card p-3 shadow-[0_2px_12px_rgba(22,42,60,0.035)] sm:p-4"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="mt-2 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</p>{hint && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p>}</div>;
}
function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <section className="min-w-0 space-y-3"><div><h2 className="text-base font-semibold tracking-tight">{title}</h2>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>{children}</section>;
}
function TicketTable({ tickets, onConfirm }: { tickets: Ticket[]; onConfirm?: (ticket: Ticket) => void }) {
  if (!tickets.length) return <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Não existem ocorrências para apresentar nesta secção.</div>;
  return <div className="max-w-full overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_2px_12px_rgba(22,42,60,0.025)] [-webkit-overflow-scrolling:touch]"><table className="w-full min-w-[720px] text-sm"><thead className="sticky top-0 bg-muted/70 text-left text-muted-foreground backdrop-blur"><tr><th className="p-3 font-medium">Ocorrência</th><th className="p-3 font-medium">Categoria / equipamento</th><th className="p-3 font-medium">Estado</th><th className="p-3 font-medium">Prioridade</th><th className="p-3 font-medium">Data</th>{onConfirm && <th className="p-3 font-medium">Acção</th>}</tr></thead><tbody>{tickets.map(t => <tr key={t.id} className="border-t border-border/70 transition-colors hover:bg-muted/35"><td className="p-3"><div><Link href={`/tickets/details?id=${encodeURIComponent(t.id)}`} className="font-medium text-primary hover:underline">{t.ticketNumber ?? t.id} · {t.title}</Link></div></td><td className="p-3">{t.category ?? "Sem categoria"}<p className="text-xs text-muted-foreground">{[t.equipmentType,t.equipmentBrand,t.equipmentModel,t.equipmentIdentifier].filter(Boolean).join(" · ") || "Equipamento não indicado"}</p></td><td className="p-3">{statusLabels[t.status]}</td><td className="p-3">{priorityLabels[t.priority ?? "null"]}</td><td className="p-3">{dateLabel(t.createdAt)}</td>{onConfirm && <td className="p-3">{t.status === "resolvido" ? <button onClick={() => void onConfirm(t)} className="rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground">Confirmar resolução</button> : <span className="text-xs text-muted-foreground">—</span>}</td>}</tr>)}</tbody></table></div>;
}
function BarList({ entries }: { entries: { label: string; value: number }[] }) {
  const max = Math.max(1, ...entries.map(e => e.value));
  if (!entries.length) return <p className="text-sm text-muted-foreground">Ainda não existem dados suficientes.</p>;
  return <div className="space-y-4">{entries.map(e => <div key={e.label} className="space-y-1.5"><div className="flex justify-between gap-3 text-sm"><span className="truncate">{e.label}</span><span className="font-medium tabular-nums">{e.value}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${(e.value / max) * 100}%` }} /></div></div>)}</div>;
}

export function InsightsPage({ kind }: { kind: PageKind }) {
  const { user, isApiMode } = useAuth();
  const { tickets, refresh, confirmResolution: confirmResolutionApi } = useTickets();
  const [knowledgeArticles, setKnowledgeArticles] = useState<KnowledgeArticleView[]>(() => isApiMode ? [] : articles);
  const [articleTitle, setArticleTitle] = useState("");
  const [articleSummary, setArticleSummary] = useState("");
  const [articleCategory, setArticleCategory] = useState("Procedimentos");
  const [articleBody, setArticleBody] = useState("");
  const [editingArticleId, setEditingArticleId] = useState("");
  useEffect(() => {
    if (isApiMode && kind === "knowledge") setKnowledgeArticles([]);
    if (!isApiMode || kind !== "knowledge") return;
    void apiRequest<KnowledgeApiArticle[]>("/api/v1/knowledge")
      .then((rows) => setKnowledgeArticles(mapKnowledgeRows(rows)))
      .catch((cause) => setNotice(cause instanceof Error ? cause.message : "Não foi possível carregar a base de conhecimento."));
  }, [isApiMode, kind]);
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState("all");
  const [category, setCategory] = useState("all");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [apiSummary, setApiSummary] = useState<ApiReportSummary | null>(null);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const reportPage = ["analytics", "reports", "department", "priority"].includes(kind);
    if (!isApiMode || !reportPage) {
      setApiSummary(null);
      return;
    }
    let active = true;
    const params = new URLSearchParams();
    if (period !== "all") params.set("from", new Date(Date.now() - Number(period) * 86400000).toISOString());
    if (category !== "all") params.set("category", category);
    const queryString = params.toString();
    setApiSummary(null);
    void apiRequest<ApiReportSummary>("/api/v1/reports/summary" + (queryString ? "?" + queryString : ""))
      .then((summary) => { if (active) setApiSummary(summary); })
      .catch((cause) => { if (active) setNotice(cause instanceof Error ? cause.message : "Não foi possível carregar os relatórios do servidor."); });
    return () => { active = false; };
  }, [isApiMode, kind, period, category]);
  const ownTickets = useMemo(() => tickets.filter(t => t.createdByUserId === user?.id), [tickets, user?.id]);
  const since = period === "30" ? Date.now() - 30 * 86400000 : period === "90" ? Date.now() - 90 * 86400000 : 0;
  const filtered = useMemo(() => tickets.filter(t => new Date(t.createdAt).getTime() >= since && (category === "all" || t.category === category)), [tickets, since, category]);
  const reportUsesApi = isApiMode && ["analytics", "reports", "department", "priority"].includes(kind);
  const byDepartment = useMemo(() => {
    if (reportUsesApi) return (apiSummary?.byDepartment ?? []).map((item) => ({ label: item.department, value: item.count }));
    const counts = new Map<string, number>();
    filtered.forEach(t => { const name = t.departmentName ?? getDepartment(t.departmentId)?.name ?? "Departamento não identificado"; counts.set(name, (counts.get(name) ?? 0) + 1); });
    return [...counts].map(([label,value]) => ({label,value})).sort((a,b) => b.value-a.value);
  }, [filtered, reportUsesApi, apiSummary]);
  const byPriority = useMemo(() => reportUsesApi
    ? (apiSummary?.byPriority ?? []).map((item) => ({ label: priorityLabels[item.priority ?? "null"] ?? item.priority ?? "Por classificar", value: item.count }))
    : ["urgente","alta","media","baixa"].map(p => ({ label: priorityLabels[p], value: filtered.filter(t => t.priority === p).length })),
  [filtered, reportUsesApi, apiSummary]);
  const byCategory = useMemo(() => {
    if (reportUsesApi) return (apiSummary?.byCategory ?? []).map((item) => ({ label: item.category, value: item.count }));
    const counts = new Map<string,number>(); filtered.forEach(t => { const c=t.category ?? "Não classificada"; counts.set(c,(counts.get(c)??0)+1); });
    return [...counts].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value);
  }, [filtered, reportUsesApi, apiSummary]);
  const byStatus = useMemo(() => reportUsesApi
    ? (apiSummary?.byStatus ?? []).map((item) => ({ label: statusLabels[item.status], value: item.count }))
    : Object.entries(statusLabels).map(([key,label])=>({label,value:filtered.filter(t=>t.status===key).length})),
  [filtered, reportUsesApi, apiSummary]);
  const avgResolution = useMemo(() => {
    const done = filtered.filter(t => t.resolvedAt);
    return done.length ? (done.reduce((sum,t)=>sum+hoursBetween(t.createdAt,t.resolvedAt!),0)/done.length).toFixed(1) : "—";
  }, [filtered]);
  const visibleOwn = ownTickets.filter(t => (t.title+" "+t.id+" "+(t.category??"")).toLowerCase().includes(query.toLowerCase()));
  const equipment = useMemo(() => {
    const map = new Map<string,{label:string;count:number;last:string;department:string}>();
    ownTickets.forEach(t => {
      const label=[t.equipmentType,t.equipmentBrand,t.equipmentModel,t.equipmentIdentifier].filter(Boolean).join(" · ") || "Equipamento não identificado";
      const key=label.toLowerCase(); const old=map.get(key);
      map.set(key,{label,count:(old?.count??0)+1,last:!old||t.createdAt>old.last?t.createdAt:old.last,department:t.departmentName??getDepartment(t.departmentId)?.name??"—"});
    });
    return [...map.values()].sort((a,b)=>b.count-a.count);
  },[ownTickets]);
  const filteredKnowledge = useMemo(() => knowledgeArticles.filter(a => (a.title+" "+a.category+" "+a.summary).toLowerCase().includes(query.toLowerCase())),[query, knowledgeArticles]);

  function startEditKnowledgeArticle(article: KnowledgeArticleView) {
    setEditingArticleId(article.id);
    setArticleTitle(article.title);
    setArticleSummary(article.summary);
    setArticleCategory(article.category);
    setArticleBody(article.steps.join("\n"));
    setNotice("");
  }

  async function updateKnowledgeArticle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingArticleId) return;
    try {
      await apiRequest("/api/v1/knowledge/" + editingArticleId, {
        method: "PATCH",
        body: JSON.stringify({ title: articleTitle.trim(), summary: articleSummary.trim(), category: articleCategory.trim(), body: articleBody.trim() }),
      });
      const rows = await apiRequest<KnowledgeApiArticle[]>("/api/v1/knowledge");
      setKnowledgeArticles(mapKnowledgeRows(rows));
      setEditingArticleId("");
      setArticleTitle(""); setArticleSummary(""); setArticleBody("");
      setNotice("Rascunho actualizado.");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Não foi possível actualizar o artigo."); }
  }

  async function createKnowledgeArticle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isApiMode) { setNotice("A criação de artigos partilhados requer a API."); return; }
    try {
      await apiRequest("/api/v1/knowledge", { method: "POST", body: JSON.stringify({
        title: articleTitle.trim(), summary: articleSummary.trim(), category: articleCategory.trim(), body: articleBody.trim(),
      }) });
      const rows = await apiRequest<KnowledgeApiArticle[]>("/api/v1/knowledge");
      setKnowledgeArticles(mapKnowledgeRows(rows));
      setArticleTitle(""); setArticleSummary(""); setArticleBody("");
      setNotice("Artigo guardado como rascunho.");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Não foi possível criar o artigo."); }
  }
  async function archiveKnowledgeArticle(id: string) {
    try {
      await apiRequest("/api/v1/knowledge/" + id, { method: "PATCH", body: JSON.stringify({ status: "archived" }) });
      const rows = await apiRequest<KnowledgeApiArticle[]>("/api/v1/knowledge");
      setKnowledgeArticles(mapKnowledgeRows(rows));
      setNotice("Artigo arquivado.");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Não foi possível arquivar o artigo."); }
  }

  async function publishKnowledgeArticle(id: string) {
    try {
      await apiRequest("/api/v1/knowledge/" + id, { method: "PATCH", body: JSON.stringify({ status: "published" }) });
      const rows = await apiRequest<KnowledgeApiArticle[]>("/api/v1/knowledge");
      setKnowledgeArticles(mapKnowledgeRows(rows));
      setNotice("Artigo publicado na base de conhecimento.");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Não foi possível publicar o artigo."); }
  }

  function exportReport() {
    const rows = [["Código", "Assunto", "Categoria", "Departamento", "Estado", "Prioridade", "Criado em", "Resolvido em"], ...filtered.map(t => [t.ticketNumber ?? t.id, t.title, t.category ?? "", t.departmentName ?? t.departmentName ?? getDepartment(t.departmentId)?.name ?? "", statusLabels[t.status], priorityLabels[t.priority ?? "null"], t.createdAt, t.resolvedAt ?? ""])];
    const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `support-ms-relatorio-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }
  function exportReportPdf() {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setNotice("O navegador bloqueou a janela do PDF. Permita janelas pop-up para este site e tente novamente.");
      return;
    }
    const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char] ?? char);
    const generatedAt = new Date();
    const periodLabel = period === "all" ? "Todo o período" : "Últimos " + period + " dias";
    const rows = filtered.map((ticket) =>
      "<tr>" +
      '<td class="ticket-code">' + escapeHtml(ticket.ticketNumber ?? ticket.id) + "</td>" +
      '<td><strong>' + escapeHtml(ticket.title) + '</strong><span class="detail">' + escapeHtml(ticket.category ?? "Não classificada") + "</span></td>" +
      "<td>" + escapeHtml(ticket.departmentName ?? getDepartment(ticket.departmentId)?.name ?? "Departamento não identificado") + "</td>" +
      '<td><strong>' + escapeHtml(statusLabels[ticket.status]) + '</strong><span class="detail">' + escapeHtml(priorityLabels[ticket.priority ?? "null"]) + " · " + escapeHtml(dateLabel(ticket.createdAt)) + "</span></td>" +
      "</tr>",
    ).join("");
    const metrics = [
      ["Ocorrências no período", reportUsesApi ? apiSummary?.totals.total ?? "—" : filtered.length],
      ["Não resolvidos", reportUsesApi ? apiSummary?.totals.open ?? "—" : filtered.filter((ticket) => !["resolvido", "fechado"].includes(ticket.status)).length],
      ["Resolvidos", reportUsesApi ? apiSummary?.totals.resolved ?? "—" : filtered.filter((ticket) => ticket.status === "resolvido").length],
      ["Encerrados", reportUsesApi ? apiSummary?.totals.closed ?? "—" : filtered.filter((ticket) => ticket.status === "fechado").length],
      ["SLA em risco", reportUsesApi ? apiSummary?.totals.slaAtRisk ?? "—" : "Não calculado na demonstração"],
    ];
    const metricHtml = metrics.map(([label, value]) => `<div class="metric"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join("");
    const breakdown = (heading: string, entries: { label: string; value: number }[]) => `
      <section><h2>${escapeHtml(heading)}</h2>${entries.length ? `<table class="summary"><thead><tr><th>Grupo</th><th>Quantidade</th></tr></thead><tbody>${entries.map((entry) => `<tr><td>${escapeHtml(entry.label)}</td><td>${entry.value}</td></tr>`).join("")}</tbody></table>` : "<p class='muted'>Sem dados para apresentar.</p>"}</section>`;
    const sourceNote = isApiMode
      ? "Os indicadores consolidados são calculados pelo servidor. A relação detalhada abaixo reflecte os registos carregados nesta sessão e pode não representar todo o histórico se existirem mais de 100 ocorrências."
      : "Relatório gerado com dados locais de demonstração deste navegador. Não representa dados partilhados ou de produção.";
    const totalCount = reportUsesApi ? apiSummary?.totals.total ?? filtered.length : filtered.length;
    const openCount = reportUsesApi ? apiSummary?.totals.open ?? 0 : filtered.filter((ticket) => ["aberto", "pendente", "em_progresso"].includes(ticket.status)).length;
    const resolvedCount = reportUsesApi ? apiSummary?.totals.resolved ?? 0 : filtered.filter((ticket) => ticket.status === "resolvido").length;
    const closedCount = reportUsesApi ? apiSummary?.totals.closed ?? 0 : filtered.filter((ticket) => ticket.status === "fechado").length;
    const leadingDepartment = [...byDepartment].sort((a, b) => b.value - a.value)[0];
    const leadingPriority = [...byPriority].sort((a, b) => b.value - a.value)[0];
    const narrative = totalCount === 0
      ? "No período seleccionado não foram encontrados registos de ocorrências. Assim que os pedidos forem registados, este relatório apresentará a evolução do serviço."
      : "No período analisado foram registadas " + totalCount + " ocorrências. Deste universo, " + openCount + " permanecem por concluir, " + resolvedCount + " foram marcadas como resolvidas e " + closedCount + " foram encerradas após confirmação. " +
        (leadingDepartment ? "O departamento com maior volume foi " + leadingDepartment.label + ", com " + leadingDepartment.value + " ocorrência(s). " : "") +
        (leadingPriority ? "A prioridade mais frequente foi " + leadingPriority.label + ", com " + leadingPriority.value + " registo(s). " : "") +
        "Estes resultados permitem identificar a carga de trabalho, acompanhar pedidos ainda pendentes e orientar a distribuição de recursos da equipa de suporte.";

    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Support_MS — Relatório</title>
      <style>
        *{box-sizing:border-box}body{font:11px/1.6 Arial,Helvetica,sans-serif;color:#17263b;margin:0;padding:26px;max-width:100%}
        header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #243a58;padding-bottom:14px;margin-bottom:20px;gap:18px}
        .brand{font-size:23px;font-weight:800;letter-spacing:.2px;color:#243a58}.subtitle{font-size:10px;color:#52647a;margin-top:4px}
        h1{font-size:21px;line-height:1.25;margin:0 0 5px}h2{font-size:13px;margin:20px 0 7px;color:#243a58;break-after:avoid}
        p{margin:6px 0}.meta{text-align:right;color:#52647a;font-size:9px;line-height:1.6}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:15px 0}
        .metric{border:1px solid #d8e0ea;border-radius:7px;padding:9px;min-height:55px}.metric span{display:block;font-size:9px;color:#52647a}.metric strong{display:block;font-size:16px;margin-top:4px;overflow-wrap:anywhere}
        table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9px}th{background:#edf2f7;text-align:left;color:#243a58}th,td{border:1px solid #d8e0ea;padding:6px;vertical-align:top;overflow-wrap:anywhere}th:nth-child(1){width:17%}th:nth-child(2){width:35%}th:nth-child(3){width:25%}th:nth-child(4){width:23%}
        .ticket-code{font-weight:700;color:#243a58}.detail{display:block;margin-top:3px;color:#64748b;font-size:8px}.summary{max-width:100%}.muted{color:#64748b}.note{margin-top:18px;padding:10px;background:#f2f5f9;border-left:3px solid #37b9c4;font-size:9px}
        .narrative{padding:10px 12px;background:#f7f9fc;border:1px solid #e0e7ef;border-radius:7px}.narrative p{margin:0 0 7px}.narrative p:last-child{margin-bottom:0}
        footer{margin-top:24px;padding-top:8px;border-top:1px solid #d8e0ea;color:#64748b;font-size:8px;display:flex;justify-content:space-between;gap:12px}
        @page{size:A4 portrait;margin:13mm}@media print{body{padding:0}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}h2{break-after:avoid}table{page-break-inside:auto}}
        @media(max-width:700px){body{padding:14px}.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}header{gap:10px;flex-direction:column}.meta{text-align:left}}
      </style></head><body>
      <header><div><div class="brand">Support_MS</div><div class="subtitle">Gestão de Suporte Informático</div></div>
      <div class="meta">Documento institucional<br>Emitido em ${escapeHtml(generatedAt.toLocaleString("pt-PT"))}<br>Período: ${escapeHtml(periodLabel)}</div></header>
      <h1>${escapeHtml(title[kind])}</h1><div class="subtitle">${escapeHtml(description[kind])}</div>
      <div class="metrics">${metricHtml}</div>
      ${breakdown("Distribuição por estado", byStatus)}
      ${breakdown("Distribuição por prioridade", byPriority)}
      <section class="narrative"><h2>Enquadramento e leitura dos resultados</h2><p>${escapeHtml(narrative)}</p><p>O estado <strong>Resolvido</strong> significa que o técnico registou a intervenção e aguarda a validação do solicitante. O estado <strong>Encerrado</strong> indica que o solicitante confirmou a resolução.</p></section>
      ${breakdown("Distribuição por departamento", byDepartment)}
      <section><h2>Relação das ocorrências</h2>${filtered.length ? `<table><thead><tr><th>Código</th><th>Assunto e categoria</th><th>Departamento</th><th>Situação e data</th></tr></thead><tbody>${rows}</tbody></table>` : "<p class='muted'>Não existem ocorrências carregadas para os filtros seleccionados.</p>"}</section>
      <div class="note">${escapeHtml(sourceNote)}</div>
      <footer><span>Support_MS · Relatório gerado automaticamente</span><span>Documento para consulta interna</span></footer>
      <script>window.addEventListener("load",function(){window.focus();window.print();});</script>
      </body></html>`);
    printWindow.document.close();
  }

  async function confirmResolution(ticket: Ticket) {
    try {
      await confirmResolutionApi(ticket.id);
      setNotice("A resolução de " + (ticket.ticketNumber ?? ticket.id) + " foi confirmada e a ocorrência foi encerrada.");
      await refresh();
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Não foi possível confirmar a resolução.");
    }
  }
  function sendSupport() {
    if (isApiMode) { setNotice("O formulário de contacto ainda não está ligado ao serviço de notificações. Contacte o administrador do Support_MS."); return; }
    if (message.trim().length < 15) { setNotice("Descreva o pedido com pelo menos 15 caracteres."); return; }
    try {
      const key="support-ms-support-requests"; const current=JSON.parse(localStorage.getItem(key)??"[]") as unknown[];
      current.unshift({id:`SUP-${Date.now()}`,userId:user?.id,message:message.trim(),createdAt:new Date().toISOString(),status:"recebido"});
      localStorage.setItem(key,JSON.stringify(current)); setMessage(""); setNotice("Pedido registado nesta demonstração. Na versão operacional será enviado à equipa através da API.");
    } catch { setNotice("Não foi possível registar o pedido."); }
  }

  const title: Record<PageKind,string> = {analytics:"Analytics do sistema",reports:"Relatórios gerais",department:"Relatório por departamento",priority:"Relatório por prioridade",knowledge:"Base de conhecimento",assets:"Equipamentos declarados",history:"Histórico das minhas ocorrências",help:"Centro de ajuda",support:"Contactar o suporte"};
  const description: Record<PageKind,string> = {analytics:"Visão consolidada da actividade e dos indicadores do Support_MS.",reports:"Acompanhe volume, estados, prioridades e tempos de resolução.",department:"Compare a incidência de ocorrências entre departamentos.",priority:"Analise a distribuição e evolução das prioridades.",knowledge:"Procedimentos e orientações para diagnóstico e resolução de problemas comuns.",assets:"Lista automática dos equipamentos que indicou ao registar ocorrências. Não é um inventário patrimonial.",history:"Consulte as ocorrências que registou e confirme as resoluções concluídas.",help:"Orientações rápidas para utilizar o Support_MS.",support:"Envie uma mensagem à equipa responsável pelo Support_MS."};

  return <div className="w-full min-w-0 space-y-6 pb-8">
    <div><p className="text-sm text-muted-foreground">Support_MS / {title[kind]}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">{title[kind]}</h1><p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description[kind]}</p></div>
    {notice && <div role="status" className="rounded-lg border bg-muted/40 p-3 text-sm">{notice}</div>}
    {(kind==="analytics"||kind==="reports"||kind==="department"||kind==="priority") && <>
      <div className="flex flex-wrap items-center gap-2"><label className="text-sm text-muted-foreground" htmlFor="report-period">Período</label><select id="report-period" value={period} onChange={e=>setPeriod(e.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm"><option value="all">Todo o período</option><option value="90">Últimos 90 dias</option><option value="30">Últimos 30 dias</option></select><label className="ml-2 text-sm text-muted-foreground" htmlFor="report-category">Categoria</label><select id="report-category" value={category} onChange={e=>setCategory(e.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm"><option value="all">Todas</option>{[...new Set([...(tickets.map(t=>t.category).filter(Boolean) as string[]), ...(apiSummary?.byCategory.map(item=>item.category) ?? [])])].map(c=><option key={c}>{c}</option>)}</select>{!isApiMode&&<span className="text-xs text-muted-foreground">Demonstração: dados locais do navegador.</span>}<div className="ml-auto flex flex-wrap gap-2"><button onClick={exportReportPdf} className="h-9 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90">Exportar PDF</button><button onClick={exportReport} className="h-9 rounded-lg border px-3 text-sm font-medium hover:bg-muted">{isApiMode ? "Exportar CSV (lista carregada)" : "Exportar CSV"}</button></div></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><Metric label="Ocorrências no período" value={reportUsesApi ? (apiSummary?.totals.total ?? "…") : filtered.length}/><Metric label="Não resolvidos" value={reportUsesApi ? (apiSummary?.totals.open ?? "…") : filtered.filter(t=>t.status==="aberto"||t.status==="pendente"||t.status==="em_progresso").length}/><Metric label="Em resolução" value={reportUsesApi ? (apiSummary?.byStatus.find(item=>item.status==="em_progresso")?.count ?? (apiSummary ? 0 : "…")) : filtered.filter(t=>t.status==="em_progresso").length}/><Metric label="SLA em risco" value={reportUsesApi ? (apiSummary?.totals.slaAtRisk ?? "…") : "—"}/><Metric label="Tempo médio até resolução" value={avgResolution==="—"?"—":avgResolution+" h"} hint={isApiMode ? "Estimativa dos tickets carregados nesta lista." : "Calculado apenas para tickets com data de resolução."}/></div>
      {(kind==="analytics"||kind==="reports"||kind==="department") && <div className="grid gap-5 lg:grid-cols-2"><Section title="Ocorrências por departamento"><BarList entries={byDepartment}/></Section><Section title="Ocorrências por categoria"><BarList entries={byCategory}/></Section></div>}
      {(kind==="analytics"||kind==="reports"||kind==="priority") && <div className="grid gap-5 lg:grid-cols-2"><Section title="Distribuição por prioridade"><BarList entries={byPriority}/></Section><Section title="Estado das ocorrências"><BarList entries={byStatus}/></Section></div>}
      <Section title="Registos incluídos" description={isApiMode ? "Os indicadores agregados são calculados no servidor; esta lista apresenta até 100 registos recentes." : "Lista dos tickets que alimentam os indicadores acima."}><TicketTable tickets={filtered}/></Section>
    </>}
    {kind==="knowledge" && <>
      {isApiMode && (user?.role === "operator" || user?.role === "admin" || user?.role === "manager") && <form onSubmit={(event) => void (editingArticleId ? updateKnowledgeArticle(event) : createKnowledgeArticle(event))} className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">{editingArticleId ? "Editar rascunho" : "Adicionar artigo à base de conhecimento"}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input required minLength={4} maxLength={180} value={articleTitle} onChange={(e)=>setArticleTitle(e.target.value)} placeholder="Título do artigo" className="h-10 rounded-lg border bg-background px-3 text-sm"/>
          <input required minLength={2} maxLength={80} value={articleCategory} onChange={(e)=>setArticleCategory(e.target.value)} placeholder="Categoria" className="h-10 rounded-lg border bg-background px-3 text-sm"/>
        </div>
        <input required minLength={10} maxLength={500} value={articleSummary} onChange={(e)=>setArticleSummary(e.target.value)} placeholder="Resumo do procedimento" className="h-10 w-full rounded-lg border bg-background px-3 text-sm"/>
        <textarea required minLength={20} maxLength={30000} value={articleBody} onChange={(e)=>setArticleBody(e.target.value)} placeholder="Descreva o procedimento, um passo por linha…" rows={5} className="w-full rounded-lg border bg-background p-3 text-sm"/>
        <div className="flex flex-wrap gap-2"><Button type="submit">{editingArticleId ? "Guardar alterações" : "Guardar como rascunho"}</Button>{editingArticleId && <Button type="button" variant="outline" onClick={() => { setEditingArticleId(""); setArticleTitle(""); setArticleSummary(""); setArticleBody(""); }}>Cancelar edição</Button>}</div>
      </form>}
      <div className="max-w-xl"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar artigos, categorias ou palavras-chave…" className="h-10 w-full rounded-lg border bg-background px-3 text-sm"/></div>
      <div className="grid gap-3 md:grid-cols-2">{filteredKnowledge.map(a=><article key={a.id} className="rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between gap-2"><span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">{a.category}</span><span className="text-xs text-muted-foreground">{a.level}</span></div>
        <h2 className="mt-3 font-semibold">{a.title}</h2><p className="mt-2 text-sm text-muted-foreground">{a.summary}</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">{a.steps.map(s=><li key={s}>{s}</li>)}</ol>
        {isApiMode && a.status !== "archived" && ((a.status === "draft" && a.authorId === user?.id) || user?.role === "admin" || user?.role === "manager") && <Button size="sm" variant="outline" className="mt-3 mr-2" onClick={()=>startEditKnowledgeArticle(a)}>Editar artigo</Button>}
        {isApiMode && a.status === "draft" && (user?.role === "admin" || user?.role === "manager") && <Button size="sm" className="mt-3 mr-2" onClick={()=>void publishKnowledgeArticle(a.id)}>Publicar artigo</Button>}
        {isApiMode && a.status === "published" && (user?.role === "admin" || user?.role === "manager") && <Button size="sm" variant="outline" className="mt-3" onClick={()=>void archiveKnowledgeArticle(a.id)}>Arquivar</Button>}
      </article>)}</div>
      <p className="text-xs text-muted-foreground">{isApiMode ? "Artigos carregados da base de conhecimento do Support_MS. Técnicos podem criar e editar os seus rascunhos; gestores e administradores podem publicar e arquivar artigos." : "Artigos iniciais demonstrativos."}</p>
    </>}
    {kind==="assets" && <><div className="grid gap-3 sm:grid-cols-3"><Metric label="Equipamentos declarados" value={equipment.filter(e=>e.label!=="Equipamento não identificado").length}/><Metric label="Ocorrências associadas" value={ownTickets.length}/><Metric label="Com identificação em falta" value={ownTickets.filter(t=>!t.equipmentType&&!t.equipmentIdentifier).length}/></div><Section title="Equipamentos identificados nos teus registos" description="Os equipamentos são agrupados a partir das informações que introduziste nos tickets.">{equipment.length?<div className="overflow-x-auto rounded-xl border"><table className="w-full min-w-[600px] text-sm"><thead className="bg-muted/50 text-left"><tr><th className="p-3">Equipamento declarado</th><th className="p-3">Ocorrências</th><th className="p-3">Departamento indicado</th><th className="p-3">Último registo</th></tr></thead><tbody>{equipment.map(e=><tr key={e.label} className="border-t"><td className="p-3 font-medium">{e.label}</td><td className="p-3">{e.count}</td><td className="p-3">{e.department}</td><td className="p-3">{dateLabel(e.last)}</td></tr>)}</tbody></table></div>:<p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Ainda não existem equipamentos declarados nos teus tickets.</p>}</Section><Link href="/requester/new-ticket" className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Registar ocorrência</Link></>}
    {kind==="history" && <><div className="flex flex-wrap items-center gap-3"><Metric label="Total registado" value={ownTickets.length}/><Metric label="Resolvidos" value={ownTickets.filter(t=>t.status==="resolvido"||t.status==="fechado").length}/><Metric label="Em acompanhamento" value={ownTickets.filter(t=>t.status!=="resolvido"&&t.status!=="fechado").length}/></div><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar por assunto, código ou categoria…" className="h-10 w-full max-w-xl rounded-lg border bg-background px-3 text-sm"/><TicketTable tickets={visibleOwn} onConfirm={confirmResolution}/><p className="text-xs text-muted-foreground">Ao confirmar uma ocorrência resolvida, esta passa ao estado Encerrado. Se a resolução não estiver correcta, contacte a equipa de TI antes de confirmar.</p></>}
    {kind==="help" && <div className="grid gap-3 md:grid-cols-2">{[{title:"Registar uma ocorrência",text:"Aceda a Nova ocorrência, escolha a categoria, indique o departamento, sector, localização e descreva o problema. Identifique o equipamento manualmente quando aplicável.",href:"/requester/new-ticket"},{title:"Acompanhar pedidos",text:"Consulte Meus chamados para ver o estado actual e o histórico para rever ocorrências anteriores.",href:"/requester/tickets"},{title:"Confirmar uma resolução",text:"Quando a equipa de TI marcar uma ocorrência como resolvida, abra o Histórico e confirme apenas se o problema estiver efectivamente resolvido.",href:"/requester/history"},{title:"Contactar o suporte",text:"Se precisar de esclarecimentos ou encontrar dificuldades na utilização, envie uma mensagem à equipa.",href:"/support"}].map(item=><Link key={item.title} href={item.href} className="rounded-xl border bg-card p-4 transition-colors hover:bg-muted/40"><h2 className="font-semibold">{item.title}</h2><p className="mt-2 text-sm text-muted-foreground">{item.text}</p><span className="mt-3 inline-block text-sm font-medium text-primary">Abrir secção →</span></Link>)}</div>}
    {kind==="support" && <div className="max-w-2xl space-y-4 rounded-xl border bg-card p-5"><div><h2 className="font-semibold">Novo pedido de apoio</h2><p className="text-sm text-muted-foreground">Descreva a dificuldade encontrada. Não inclua palavras-passe ou informação confidencial.</p></div><div className="rounded-lg bg-muted/40 p-3 text-sm"><p><strong>Utilizador:</strong> {user?.name ?? "Sessão não identificada"}</p><p><strong>E-mail:</strong> {user?.email ?? "—"}</p></div><textarea value={message} onChange={e=>setMessage(e.target.value)} rows={6} maxLength={2000} placeholder="Descreva o pedido de suporte…" className="w-full rounded-lg border bg-background p-3 text-sm"/><div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">{message.length}/2000 caracteres</span><button onClick={sendSupport} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Registar pedido</button></div>{!isApiMode&&<p className="text-xs text-muted-foreground">Nesta demonstração, o pedido fica guardado apenas neste navegador.</p>}</div>}
  </div>;
}

const articles = [
 {id:"a1",category:"Redes e Internet",level:"Básico",title:"Verificar uma ligação à Internet",summary:"Passos iniciais para diagnosticar uma falha de conectividade.",steps:["Confirme se o Wi-Fi ou cabo de rede está ligado.","Verifique se outros dispositivos conseguem aceder à Internet.","Desactive e volte a activar a ligação de rede.","Registe uma ocorrência se o problema persistir."]},
 {id:"a2",category:"Computadores e hardware",level:"Básico",title:"Computador não liga",summary:"Verificações seguras antes de encaminhar o equipamento para assistência.",steps:["Confirme a ligação do cabo de alimentação e da tomada.","Verifique se existem indicadores luminosos no equipamento.","Não abra o equipamento nem tente reparações internas.","Registe o modelo e a identificação do computador no ticket."]},
 {id:"a3",category:"Contas e acessos",level:"Básico",title:"Problemas de acesso a uma aplicação",summary:"Como recolher informação útil quando uma autenticação falha.",steps:["Confirme se está a utilizar o endereço institucional correcto.","Verifique se o erro ocorre noutra sessão ou navegador autorizado.","Não partilhe a palavra-passe com terceiros.","Registe o nome da aplicação e a mensagem de erro, sem dados secretos."]},
 {id:"a4",category:"Impressoras e periféricos",level:"Básico",title:"Impressora não imprime",summary:"Verificações iniciais para problemas comuns de impressão.",steps:["Confirme se a impressora está ligada e sem alertas visíveis.","Verifique papel e consumíveis, se tiver autorização.","Confirme se seleccionou a impressora correcta.","Registe a localização e o modelo no pedido de assistência."]},
 {id:"a5",category:"Software e aplicações",level:"Intermédio",title:"Aplicação bloqueada ou sem resposta",summary:"Recolha de evidências para facilitar o diagnóstico técnico.",steps:["Anote o nome e a versão da aplicação, se disponíveis.","Registe a mensagem de erro exacta.","Guarde o trabalho se a aplicação ainda permitir.","Abra um ticket e evite instalar ferramentas não autorizadas."]}
];
