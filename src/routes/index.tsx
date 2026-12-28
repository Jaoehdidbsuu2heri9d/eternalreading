import { createFileRoute, Link } from "@tanstack/react-router";

import { ArrowRight, Ticket } from "lucide-react";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Eternal Reading — Comunidade de leitura de manhwas" },
      { name: "description", content: "Entre na Eternal: leitura sem anúncios, scans parceiras e comunidade fechada por convite." },
      { property: "og:title", content: "Eternal Reading — Comunidade de leitura de manhwas" },
      { property: "og:description", content: "Leitura sem anúncios e comunidade fechada por convite." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

/** Página pública de entrada. */
function Landing() {
  return (
    <div className="relative isolate flex min-h-[90svh] flex-col overflow-hidden bg-background">
      <img src="/demo/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-center opacity-60" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/55 to-background/50" />
      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-10">
        <Logo />
        <Link to="/login" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/15 bg-background/40 px-5 text-sm font-semibold hover:bg-secondary">Entrar <ArrowRight size={16} aria-hidden /></Link>
      </header>
      <main className="relative mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center px-5 pb-12 pt-16 text-center sm:pb-20">
        <p className="mb-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.22em] text-violet-100">
          <span aria-hidden className="h-px w-8 bg-gradient-to-l from-violet-300 to-transparent" /> Manhwas em português
          <span aria-hidden className="h-px w-8 bg-gradient-to-r from-violet-300 to-transparent" />
        </p>
        <h1 className="text-balance text-[clamp(2.6rem,8vw,5.25rem)] font-bold leading-[1.03] tracking-[-0.055em]">
          Sua próxima <span className="text-gradient-eternal block">história começa aqui.</span>
        </h1>
        <p className="mt-6 max-w-md text-pretty leading-relaxed text-zinc-200">
          Leia sem anúncios, salve seu progresso e descubra obras autorizadas pelas scans parceiras da Eternal Reading.
        </p>
        <div className="mt-8 flex w-full max-w-xs flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:justify-center">
          <Link to="/convite" className="gradient-eternal inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 font-semibold text-white shadow-lg hover:brightness-110"><Ticket aria-hidden size={19} /> Tenho um convite</Link>
          <Link to="/login" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/20 bg-background/60 px-6 font-semibold hover:bg-secondary">Já tenho conta</Link>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">O cadastro da comunidade é por convite.</p>
      </main>
    </div>
  );
}
