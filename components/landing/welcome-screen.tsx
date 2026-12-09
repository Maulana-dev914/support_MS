"use client";

import Link from "next/link";
import { ArrowRight, BarChart3, Building2, CheckCircle2, Headset, ShieldCheck, Ticket, Workflow } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { getPostLoginPath } from "@/lib/mock/data";

const features = [
  { icon: Ticket, title: "Gestão de ocorrências", text: "Registo, classificação e acompanhamento de pedidos de assistência." },
  { icon: Workflow, title: "Fluxo organizado", text: "Triagem, atribuição à equipa técnica e confirmação de resolução." },
  { icon: BarChart3, title: "Indicadores e relatórios", text: "Visibilidade sobre prioridades, estados e evolução do suporte." },
  { icon: ShieldCheck, title: "Acesso por perfil", text: "Experiência adequada a solicitantes, operadores, gestores e administradores." },
];

export function WelcomeScreen() {
  const { user, isLoading } = useAuth();
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const loginHref = user ? getPostLoginPath(user) : "/login";

  return <main className="welcome-page min-h-screen overflow-hidden bg-background text-foreground">
    <div className="absolute inset-x-0 top-0 -z-0 h-[560px] bg-[radial-gradient(ellipse_at_50%_0%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent_68%)]" />
    <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
      <Link href="/" className="flex items-center gap-3" aria-label="Support_MS início"><img src={`${base}/support-ms-mark.svg`} alt="" className="size-11" /><span><span className="block text-lg font-bold tracking-tight">Support<span className="text-primary">_MS</span></span><span className="block text-[10px] font-medium uppercase tracking-[.2em] text-muted-foreground">Gestão de suporte informático</span></span></Link>
      <Link href={loginHref} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/80 px-4 text-sm font-semibold shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">{isLoading ? "Aguarde…" : user ? "Abrir painel" : "Iniciar sessão"} <ArrowRight className="size-4" /></Link>
    </header>
    <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pt-20 lg:grid-cols-[1.05fr_.95fr] lg:pb-24">
      <div className="welcome-enter">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary"><span className="size-1.5 rounded-full bg-emerald-500" /> Plataforma de serviços de TI</span>
        <h1 className="mt-6 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">O suporte informático, <span className="text-primary">mais simples e organizado.</span></h1>
        <p className="mt-6 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">Uma plataforma central para registar ocorrências, acompanhar solicitações e coordenar a resposta da equipa de Tecnologias de Informação.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row"><Link href={loginHref} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/15 transition-all hover:-translate-y-0.5 hover:shadow-xl">{isLoading ? "Aguarde…" : user ? "Ir para o meu painel" : "Entrar no Support_MS"} <ArrowRight className="size-4" /></Link><a href="#funcionalidades" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card/70 px-6 text-sm font-semibold transition-colors hover:bg-muted">Conhecer funcionalidades</a></div>
        <div className="mt-9 flex flex-wrap gap-x-5 gap-y-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-2"><CheckCircle2 className="size-4 text-emerald-500" /> Acompanhamento centralizado</span><span className="inline-flex items-center gap-2"><CheckCircle2 className="size-4 text-emerald-500" /> Fluxo por responsabilidades</span></div>
      </div>
      <div className="welcome-enter welcome-enter-delay relative mx-auto w-full max-w-xl">
        <div className="absolute -inset-5 rounded-[2rem] bg-primary/10 blur-3xl" />
        <div className="relative rounded-[1.6rem] border border-border/80 bg-card/90 p-4 shadow-2xl shadow-slate-900/10 backdrop-blur sm:p-5">
          <div className="flex items-center justify-between border-b border-border pb-4"><div className="flex items-center gap-2"><span className="size-2 rounded-full bg-emerald-500" /><span className="text-xs font-semibold">Visão geral do suporte</span></div><span className="rounded-lg bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground">Pré-visualização</span></div>
          <div className="grid grid-cols-2 gap-3 py-4"><div className="rounded-xl bg-muted/60 p-4"><p className="text-[11px] text-muted-foreground">Ocorrências</p><p className="mt-2 text-3xl font-semibold">360°</p><p className="mt-1 text-[10px] text-muted-foreground">Visão centralizada</p></div><div className="rounded-xl bg-primary/8 p-4"><p className="text-[11px] text-muted-foreground">Equipa de TI</p><p className="mt-2 text-3xl font-semibold text-primary"><Headset className="inline size-7" /></p><p className="mt-1 text-[10px] text-muted-foreground">Coordenação técnica</p></div></div>
          <div className="rounded-xl border border-border p-4"><div className="flex items-center justify-between"><p className="text-xs font-semibold">Ciclo de atendimento</p><span className="text-[10px] text-muted-foreground">Fluxo de trabalho</span></div><div className="mt-5 grid grid-cols-4 gap-2">{[{n:"01",t:"Registo"},{n:"02",t:"Triagem"},{n:"03",t:"Atribuição"},{n:"04",t:"Resolução"}].map((step,index)=><div key={step.n} className="relative text-center"><div className="mx-auto flex size-9 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary">{step.n}</div><p className="mt-2 text-[10px] font-medium text-muted-foreground">{step.t}</p>{index!==3&&<span className="absolute left-[calc(100%-3px)] top-4 h-px w-3 bg-border" />}</div>)}</div></div>
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-muted/50 p-3"><span className="flex size-9 items-center justify-center rounded-xl bg-card text-primary"><Building2 className="size-4" /></span><div><p className="text-xs font-semibold">Estrutura organizacional</p><p className="mt-1 text-[10px] text-muted-foreground">Departamentos, sectores e equipas</p></div><ArrowRight className="ml-auto size-4 text-muted-foreground" /></div>
        </div>
      </div>
    </section>
    <section id="funcionalidades" className="relative z-10 border-t border-border/70 bg-card/50 px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-7xl"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Funcionalidades</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Tudo o que é necessário para prestar um bom suporte.</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">Do primeiro registo à confirmação da resolução, cada etapa tem um lugar e uma responsabilidade.</p></div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{features.map((feature,index)=><article key={feature.title} className="welcome-feature rounded-2xl border border-border/80 bg-card p-5 shadow-sm" style={{animationDelay:`${index*90}ms`}}><span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><feature.icon className="size-5" /></span><h3 className="mt-5 text-sm font-semibold">{feature.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.text}</p></article>)}</div>
      </div>
    </section>
    <footer className="relative z-10 mx-auto flex max-w-7xl flex-col gap-2 px-5 py-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8"><span>© {new Date().getFullYear()} Support_MS. Todos os direitos reservados.</span><span>Gestão de ocorrências e assistência técnica</span></footer>
  </main>;
}
