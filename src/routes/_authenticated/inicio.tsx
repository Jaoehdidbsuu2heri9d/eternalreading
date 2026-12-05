import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Flame, Sparkles, WandSparkles } from "lucide-react";

import { Badge } from "@/components/common/EBadge";
import { Button } from "@/components/common/EButton";
import { MangaGrid, MangaGridSkeleton } from "@/components/MangaGrid";
import { SectionTitle } from "@/components/PageHeader";
import { DragonSequenceWidget } from "@/components/DragonSequenceWidget";
import { fetchCatalog, fetchHistory, fetchLatestUpdates } from "@/lib/api";
import { formatChapterNumber, formatRelativeDate } from "@/lib/format";
import { useProfile, useSession } from "@/hooks/useAuth";
import { levelProgress } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({
    meta: [
      { title: "Início — Eternal Reading" },
      { name: "description", content: "Continue suas leituras, descubra novas obras e acompanhe as atualizações da Eternal Reading." },
      { property: "og:title", content: "Início — Eternal Reading" },
      { property: "og:description", content: "Sua central de leitura na comunidade Eternal." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const featured = useQuery({ queryKey: ["catalog", "featured"], queryFn: () => fetchCatalog({ sort: "updated" }) });
  const popular = useQuery({ queryKey: ["catalog", "popular"], queryFn: () => fetchCatalog({ sort: "popular" }) });
  const updates = useQuery({ queryKey: ["updates"], queryFn: () => fetchLatestUpdates(8) });
  const history = useQuery({
    queryKey: ["history", user?.id],
    enabled: !!user,
    queryFn: () => fetchHistory(user!.id),
  });
  const hero = featured.data?.find((m) => m.featured) ?? featured.data?.[0];
  const progress = profile ? levelProgress(profile.xp, profile.level) : null;
  const latest = (updates.data ?? []).slice(0, 4);

  return (
    <div className="eternal-home relative mx-auto max-w-[1440px] px-4 pb-16 pt-5 sm:px-6 sm:pt-8 lg:px-8">
      <style>{`\n        @keyframes eternalHomeRise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }\n        @keyframes eternalHomeGlow { 0%, 100% { opacity: .35; transform: scale(.96); } 50% { opacity: .7; transform: scale(1.06); } }\n        .eternal-home .home-rise { animation: eternalHomeRise .7s cubic-bezier(.2,.75,.25,1) both; }\n        .eternal-home .home-rise-delay { animation: eternalHomeRise .85s .12s cubic-bezier(.2,.75,.25,1) both; }\n        .eternal-home .home-glow { animation: eternalHomeGlow 8s ease-in-out infinite; }\n        .eternal-home .home-glass { background: linear-gradient(135deg, rgba(255,255,255,.075), rgba(255,255,255,.018)); backdrop-filter: blur(18px); }
        .eternal-home .home-section { position:relative; padding-top:1.65rem; }
        .eternal-home .home-section:before { content:""; position:absolute; top:0; left:0; right:0; height:1px; background:linear-gradient(90deg,rgba(168,85,247,.5),rgba(255,255,255,.08),transparent 88%); }
        .eternal-home .home-title { letter-spacing:-.05em; font-weight:900; }
        .eternal-home .home-feature-cover { filter:drop-shadow(0 28px 32px rgba(0,0,0,.55)); transition:transform .7s cubic-bezier(.2,.8,.2,1),filter .7s ease; }
        .eternal-home .home-feature:hover .home-feature-cover { transform:translateY(-8px) rotate(1deg) scale(1.025); filter:drop-shadow(0 38px 42px rgba(0,0,0,.7)); }
        .eternal-home .home-feature:after { content:""; pointer-events:none; position:absolute; inset:0; opacity:.2; background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px); background-size:48px 48px; mask-image:linear-gradient(90deg,transparent,black 75%); }
        .eternal-home .home-feature-content { position:relative; z-index:2; }\n        @media (prefers-reduced-motion: reduce) { .eternal-home .home-rise, .eternal-home .home-rise-delay, .eternal-home .home-glow { animation: none !important; } }\n      `}</style>
      <div aria-hidden className="home-glow pointer-events-none absolute left-1/3 top-0 -z-10 h-96 w-96 rounded-full bg-violet-600/20 blur-[130px]" />
      <section className="home-rise relative isolate mb-12 overflow-hidden rounded-[2rem] border border-white/[0.09] bg-[#0c0914] shadow-[0_32px_100px_-42px_rgba(124,58,237,.62)]">
        {hero?.banner_url || hero?.cover_url ? <img src={hero.banner_url ?? hero.cover_url ?? ""} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25 blur-[1px] scale-105" /> : null}
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_25%,rgba(139,92,246,.28),transparent_42%),linear-gradient(105deg,#0b0912_12%,rgba(11,9,18,.94)_48%,rgba(11,9,18,.48)_100%)]" />
        <div aria-hidden className="absolute inset-0 opacity-[0.13] [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:42px_42px] [mask-image:linear-gradient(90deg,transparent,black)]" />
        <div className="relative grid min-h-[480px] items-center gap-7 px-5 py-8 sm:px-9 sm:py-10 lg:min-h-[560px] lg:grid-cols-[1.05fr_.95fr] lg:gap-3 lg:px-14">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.22em] text-violet-200"><Sparkles className="h-3.5 w-3.5" /> Eternal Reading</span>
              <span className="text-[11px] font-medium text-white/45">SEU UNIVERSO DE HISTÓRIAS</span>
            </div>
            <p className="mb-3 text-sm font-medium text-violet-200/80">Bem-vindo de volta, {profile?.display_name ?? profile?.username ?? "leitor"}.</p>
            <h1 className="max-w-xl text-[2.65rem] font-black leading-[.98] tracking-[-.065em] text-white sm:text-6xl lg:text-[4.5rem]">Sua próxima <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-white bg-clip-text text-transparent">obsessão</span> começa aqui.</h1>
            <p className="mt-5 max-w-lg text-sm leading-7 text-white/60 sm:text-base">Histórias para maratonar, mundos para explorar e novos capítulos esperando por você.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/explorar"><Button size="lg" className="group gap-2 rounded-xl px-6 shadow-lg shadow-violet-950/40">Explorar catálogo <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Button></Link>
              <Link to="/atualizacoes"><Button size="lg" variant="outline" className="rounded-xl border-white/15 bg-white/[0.04] px-5 text-white hover:bg-white/10">Ver novidades</Button></Link>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs text-white/45">
              <span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4 text-violet-300" /> Continue sua jornada</span>
              <span className="inline-flex items-center gap-2"><Flame className="h-4 w-4 text-orange-300" /> Descubra o que está em alta</span>
            </div>
          </div>
          {hero ? <Link to="/obra/$slug" params={{slug:hero.slug}} className="group relative mx-auto flex w-full max-w-[390px] items-center justify-center lg:min-h-[430px]">
            <div aria-hidden className="absolute h-[78%] w-[78%] rounded-full bg-violet-500/25 blur-[75px] transition-all duration-700 group-hover:bg-fuchsia-500/30" />
            {hero.cover_url ? <img src={hero.cover_url} alt={`Capa de ${hero.title}`} className="relative z-[1] max-h-[360px] w-auto max-w-[68%] rounded-2xl border border-white/20 object-cover shadow-[0_30px_65px_rgba(0,0,0,.65)] transition duration-700 group-hover:-translate-y-2 group-hover:rotate-2 group-hover:scale-[1.03] sm:max-h-[410px] lg:max-h-[440px]" /> : <div className="relative z-[1] grid aspect-[2/3] max-h-[360px] w-52 place-items-center rounded-2xl border border-white/15 bg-white/5 text-violet-200"><BookOpen className="h-12 w-12" /></div>}
            <div className="absolute bottom-2 left-1/2 z-[2] w-[min(92%,340px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#100c19]/90 p-4 shadow-2xl backdrop-blur-xl transition duration-300 group-hover:-translate-y-2">
              <div className="mb-2 flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-[.18em] text-violet-200">Em destaque</span>{hero.status ? <span className="text-[10px] text-white/45">{String(hero.status)}</span> : null}</div>
              <p className="line-clamp-1 text-lg font-extrabold tracking-tight text-white">{hero.title}</p>
              <p className="mt-1 line-clamp-1 text-xs text-white/50">{hero.genres?.slice(0,3).map(g=>g.name).join(" · ") || "Uma história esperando por você"}</p>
              <span className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-violet-200">Conhecer obra <ArrowRight className="h-3.5 w-3.5" /></span>
            </div>
          </Link> : featured.isLoading ? <div className="mx-auto h-72 w-52 animate-pulse rounded-2xl bg-white/10" /> : <div className="mx-auto max-w-xs rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center"><Sparkles className="mx-auto mb-3 h-8 w-8 text-violet-300" /><p className="font-bold text-white">Novas histórias em breve</p><p className="mt-2 text-sm text-white/50">Explore o catálogo para encontrar sua próxima leitura.</p></div>}
        </div>
        <div aria-hidden className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-violet-300/60 to-transparent" />
      </section>

      <section className="home-section mb-14">
        <SectionTitle><span className="inline-flex items-center gap-2"><Flame className="h-5 w-5 text-orange-400" aria-hidden /> Em alta na Eternal</span></SectionTitle>
        {popular.isLoading ? <MangaGridSkeleton count={6} /> : <MangaGrid items={(popular.data ?? []).slice(0, 6)} />}
      </section>

      <section className="home-section mb-14">
        <SectionTitle action={<Link to="/atualizacoes" className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-primary">Ver todas <ArrowRight className="h-4 w-4" /></Link>}>
          <span className="inline-flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" aria-hidden /> Atualizações recentes</span>
        </SectionTitle>
        {updates.isLoading ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({length:4}).map((_,i)=><div key={i} className="h-28 animate-pulse rounded-2xl border border-border bg-card" />)}</div> :
          latest.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{latest.map((u) => {
            const manga = u.manga as { slug: string; title: string; cover_url: string | null; scan: { name: string } | null } | null;
            if (!manga) return null;
            return <Link key={u.id} to="/obra/$slug" params={{ slug: manga.slug }} className="group flex items-center gap-3 rounded-2xl border border-border bg-card/70 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-violet-950/20">
              <img src={manga.cover_url ?? ""} alt={`Capa de ${manga.title}`} loading="lazy" className="h-20 w-14 rounded-xl object-cover shadow-md transition-transform group-hover:scale-[1.03]" />
              <div className="min-w-0"><p className="line-clamp-2 text-sm font-semibold">{manga.title}</p><p className="mt-1 text-xs text-primary">Cap. {formatChapterNumber(Number(u.number))}</p><p className="mt-1 text-xs text-muted-foreground">{formatRelativeDate(u.published_at)}</p><p className="mt-1 truncate text-[11px] text-muted-foreground">{manga.scan?.name}</p></div>
            </Link>;
          })}</div> : <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">Nenhuma atualização recente disponível.</p>}
      </section>

      <section className="home-section mb-14">
        <SectionTitle action={<Link to="/explorar" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">Ver catálogo <ArrowRight className="h-4 w-4" /></Link>}>Descubra novas histórias</SectionTitle>
        {featured.isLoading ? <MangaGridSkeleton count={6} /> : <MangaGrid items={(featured.data ?? []).slice(0, 6)} />}
      </section>

      <section className="mb-10 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="home-glass relative overflow-hidden rounded-3xl border border-white/[0.09] bg-card/70 p-5 shadow-xl shadow-black/10 transition-all duration-300 hover:border-primary/30 sm:p-6">
          <div aria-hidden className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Sua jornada</p>
              <h2 className="mt-2 text-xl font-bold">Bem-vindo de volta, {profile?.display_name ?? profile?.username ?? "leitor"}.</h2>
              <p className="mt-1 text-sm text-muted-foreground">{history.data?.length ?? 0} obra(s) no seu histórico de leitura.</p>
            </div>
            <span className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary"><BookOpen className="h-5 w-5" /></span>
          </div>
          {history.data && history.data.length > 0 ? (
            <ul className="relative mt-5 grid gap-2 sm:grid-cols-2">
              {history.data.slice(0, 4).map((h) => {
                const manga = h.manga as { slug: string; title: string; cover_url: string | null } | null;
                const chapter = h.chapter as { number: number } | null;
                if (!manga) return null;
                return <li key={manga.slug}>
                  <Link to="/obra/$slug" params={{ slug: manga.slug }} className="flex h-full items-center gap-3 rounded-2xl border border-border/80 bg-background/50 p-3 transition-all hover:border-primary/50 hover:bg-primary/5">
                    <img src={manga.cover_url ?? ""} alt="" loading="lazy" className="h-16 w-11 rounded-lg object-cover" />
                    <div className="min-w-0"><p className="truncate text-sm font-semibold">{manga.title}</p><p className="mt-1 text-xs text-muted-foreground">Cap. {chapter ? formatChapterNumber(Number(chapter.number)) : "—"}</p></div>
                    <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>;
              })}
            </ul>
          ) : <p className="relative mt-5 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">Sua próxima leitura começa no catálogo. Escolha uma obra e seu progresso ficará registrado aqui.</p>}
        </div>
        <div className="home-glass relative overflow-hidden rounded-3xl border border-white/[0.09] bg-card/70 p-5 shadow-xl shadow-black/10 transition-all duration-300 hover:border-primary/30 sm:p-6">
          <div aria-hidden className="absolute -bottom-10 -right-8 h-40 w-40 rounded-full bg-fuchsia-500/10 blur-3xl" />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Nível de leitor</p>
          <p className="mt-3 text-4xl font-black text-gradient-eternal">Nv. {profile?.level ?? 1}</p>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-surface-2"><div className="gradient-eternal h-full rounded-full transition-all duration-700" style={{ width: `${progress?.pct ?? 0}%` }} /></div>
          <p className="mt-2 text-xs text-muted-foreground">{profile?.xp ?? 0} XP • faltam {Math.max(0, (progress?.next ?? 100) - (profile?.xp ?? 0))} XP para o próximo nível</p>
          <Link to="/me" className="relative mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:gap-3">Ver meu perfil <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>


      <div className="mx-auto mb-10 max-w-4xl">
        <DragonSequenceWidget compact />
      </div>
      <section className="overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-r from-violet-950/40 via-card to-fuchsia-950/30 p-5 sm:flex sm:items-center sm:justify-between sm:p-7">
        <div className="flex items-start gap-4"><span className="rounded-2xl bg-primary/10 p-3 text-primary"><WandSparkles className="h-6 w-6" /></span><div><h2 className="font-bold">Não sabe o que ler agora?</h2><p className="mt-1 text-sm text-muted-foreground">Deixe a Eternal encontrar uma história que combine com você.</p></div></div>
        <Link to="/me-surpreenda" className="mt-4 inline-block sm:mt-0"><Button className="gap-2 rounded-xl">Me surpreenda <Sparkles className="h-4 w-4" /></Button></Link>
      </section>
    </div>
  );
}
