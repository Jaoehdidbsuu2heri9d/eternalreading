import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookMarked, BookOpen, ChevronRight, Compass, History, Play, Radar, Sparkles, Swords, TrendingUp } from "lucide-react";
import { formatChapterNumber, formatRelativeDate } from "@/lib/format";
import { STATUS_LABEL, TYPE_LABEL, type Manga } from "@/lib/types";
import { libraryProgress, type LibraryWork } from "@/lib/library";
import type { Candidate } from "@/lib/recommendations";

export type HomeState = "loading" | "error" | "ready";
type WorkSummary = Pick<Manga, "slug" | "title" | "cover_url">;
export type HomeResume = { key: string; manga: WorkSummary; row: LibraryWork | null; chapterNumber: number | null; chapterProgress: number | null; partial: boolean };
export type HomeRelease = { id: string; manga: WorkSummary; number: number; publishedAt: string; direct: boolean };
export type HomeTrend = { manga: Manga; metric: string };
export type HomeCollection<T> = { items: T[]; state: HomeState; retry: () => void };
export type HomeScreenProps = {
  displayName: string;
  hero: Manga | undefined;
  heroLabel: string;
  heroReadable: boolean | undefined;
  catalogState: HomeState;
  retryCatalog: () => void;
  resumes: HomeCollection<HomeResume>;
  latest: HomeCollection<HomeRelease>;
  followed: HomeCollection<HomeRelease>;
  trends: HomeCollection<HomeTrend>;
  trendTitle: string;
  recommendations: HomeCollection<Candidate>;
  planned: HomeCollection<Manga>;
  discoveries: HomeCollection<Candidate>;
  tasteGenres: string[];
  journey: ReactNode;
};
const nav = "eternal-home-link inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-foreground hover:bg-secondary";
const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const sectionLink = nav + " " + focus;
function EmptyState({ state, message, retry }: { state: HomeState; message: string; retry: () => void }) {
  return state === "loading" ? <div role="status" aria-label="Carregando conteúdo" className="space-y-3 py-2"><div className="h-4 w-3/5 rounded bg-secondary motion-safe:animate-pulse"/><div className="h-4 w-4/5 rounded bg-secondary motion-safe:animate-pulse"/><div className="h-4 w-1/2 rounded bg-secondary motion-safe:animate-pulse"/></div>
    : <div role={state === "error" ? "alert" : undefined} className="rounded-xl border border-dashed border-border px-4 py-5 text-sm leading-relaxed text-muted-foreground"><p>{message}</p>{state === "error" && <button type="button" onClick={retry} className={sectionLink + " mt-1 -ml-2"}>Tentar novamente <ArrowRight className="h-4 w-4" aria-hidden/></button>}</div>;
}
function SectionHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1"><h2 className="min-w-0 text-xl font-bold leading-tight tracking-tight sm:text-2xl">{title}</h2>{children}</div>;
}
function SmallCover({ src, className = "" }: { src: string | null; className?: string }) {
  return <span className={"grid h-[72px] w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-2 " + className}>{src ? <img src={src} alt="" width={96} height={144} loading="lazy" decoding="async" className="h-full w-full object-cover"/> : <BookOpen className="h-5 w-5 text-muted-foreground" aria-hidden/>}</span>;
}
function Spotlight({ hero, label, readable, state, retry }: { hero: Manga | undefined; label: string; readable: boolean | undefined; state: HomeState; retry: () => void }) {
  return <section data-home-section="spotlight" aria-label="Obra em destaque" className="eternal-home-spotlight relative isolate min-w-0 overflow-hidden rounded-2xl border border-border">
    {hero ? <div className="eternal-home-spotlight-grid relative grid min-w-0 items-center gap-3 p-4 sm:gap-6 sm:p-7 lg:p-9">
      <div className="min-w-0">
        <p className="eternal-home-accent mb-2 flex items-center gap-1.5 text-xs font-semibold sm:text-sm"><span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-current" aria-hidden/>{label}</p>
        <h2 className="eternal-home-hero-title break-words text-2xl font-bold leading-[1.12] tracking-tight sm:text-4xl lg:text-5xl">{hero.title}</h2>
        <p className="mt-2 line-clamp-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:mt-3 sm:line-clamp-4 sm:text-base">{hero.synopsis || "Conheça esta obra do catálogo."}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted-foreground sm:text-sm"><span className="text-foreground">{TYPE_LABEL[hero.type]}</span><span aria-hidden>•</span><span>{STATUS_LABEL[hero.status]}</span>{hero.genres?.slice(0, 2).map(g => <span key={g.id} className="hidden sm:inline">· {g.name}</span>)}</div>
        {readable === false && <p className="eternal-home-accent mt-2 text-xs">Capítulos em breve</p>}
        <Link to="/obra/$slug" params={{ slug: hero.slug }} className={"mt-4 inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg bg-foreground px-4 py-2.5 text-sm font-bold text-background hover:opacity-90 sm:mt-5 sm:px-6 " + focus}>Ver obra <ArrowRight className="h-4 w-4 shrink-0" aria-hidden/></Link>
      </div>
      <div className="eternal-home-spotlight-art flex min-w-0 items-center justify-center self-stretch">
        <div className="eternal-home-poster relative aspect-[2/3] w-full max-w-[230px] overflow-hidden rounded-md border border-white/15 bg-secondary sm:max-w-[250px]">
          {hero.cover_url ? <img src={hero.cover_url} alt={"Capa de " + hero.title} width={360} height={540} fetchPriority="high" decoding="async" className="h-full w-full object-cover"/> : <div className="grid h-full place-items-center"><BookOpen className="h-9 w-9 text-muted-foreground" aria-hidden/></div>}
        </div>
      </div>
    </div> : <div className="p-5 sm:p-8"><h2 className="mb-3 text-xl font-bold">Sua próxima leitura</h2><EmptyState state={state} retry={retry} message={state === "error" ? "Não foi possível carregar o catálogo." : "Novas histórias em breve."}/><Link to="/explorar" className={sectionLink + " mt-2 -ml-2"}>Explorar catálogo <ArrowRight className="h-4 w-4" aria-hidden/></Link></div>}
  </section>;
}
const quickLinks = [
  { to: "/favoritos", label: "Biblioteca", icon: BookMarked },
  { to: "/atualizacoes", label: "Radar", icon: Radar },
  { to: "/historico", label: "Histórico", icon: History },
  { to: "/me-surpreenda", label: "Me surpreenda", icon: Sparkles },
  { to: "/faccoes", label: "Facções", icon: Swords },
] as const;
function ResumeItem({ entry }: { entry: HomeResume }) {
  const progress = entry.row ? libraryProgress(entry.row) : null;
  const chapterPct = entry.chapterProgress == null ? null : Math.round(Math.max(0, Math.min(100, entry.chapterProgress)));
  const direct = entry.partial && entry.chapterNumber !== null;
  return <Link {...(direct ? { to: "/ler/$obra/$capitulo" as const, params: { obra: entry.manga.slug, capitulo: String(entry.chapterNumber) } } : { to: "/obra/$slug" as const, params: { slug: entry.manga.slug } })}
    className={"group flex min-h-24 min-w-0 items-center gap-3 rounded-xl bg-card p-3 hover:bg-secondary " + focus}>
    <SmallCover src={entry.manga.cover_url} className="h-[84px] w-14"/>
    <span className="min-w-0 flex-1">
      <strong className="line-clamp-2 text-sm font-bold sm:text-base">{entry.manga.title}</strong>
      <span className="mt-1 block text-xs text-muted-foreground">{direct && entry.chapterNumber !== null ? "Cap. " + formatChapterNumber(entry.chapterNumber) + (chapterPct === null ? "" : " · " + chapterPct + "%") : entry.row ? "Próximo capítulo" : entry.chapterNumber !== null ? "Último: cap. " + formatChapterNumber(entry.chapterNumber) : "Ver obra"}</span>
      {progress && <><span role="progressbar" aria-label={"Progresso de " + entry.manga.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} className="mt-2 block h-1.5 overflow-hidden rounded-full bg-background"><span className="eternal-home-progress block h-full rounded-full" style={{ width: progress.percent + "%" }}/></span><span className="mt-1 block text-xs text-muted-foreground">{progress.completed}/{progress.total} capítulos</span></>}
    </span>
    <span className="eternal-home-accent grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border bg-background/60 group-hover:bg-background"><Play className="h-4 w-4 fill-current" aria-hidden/><span className="sr-only">{direct ? "Retomar leitura" : "Continuar obra"}</span></span>
  </Link>;
}
function ReleaseRow({ release }: { release: HomeRelease }) {
  return <Link {...(release.direct ? { to: "/ler/$obra/$capitulo" as const, params: { obra: release.manga.slug, capitulo: String(release.number) } } : { to: "/obra/$slug" as const, params: { slug: release.manga.slug } })}
    className={"group flex min-w-0 items-center gap-3 rounded-lg px-2 py-2 hover:bg-secondary " + focus}>
    <SmallCover src={release.manga.cover_url}/>
    <span className="min-w-0 flex-1"><strong className="line-clamp-2 text-sm font-semibold sm:text-base">{release.manga.title}</strong><span className="eternal-home-accent mt-1 block text-xs font-semibold">Cap. {formatChapterNumber(release.number)}{release.direct ? " · Não lido" : ""}</span><span className="mt-0.5 block text-xs text-muted-foreground">{formatRelativeDate(release.publishedAt)}</span></span>
    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden/>
  </Link>;
}
function Switcher<K extends string>({ label, value, options, onChange }: { label: string; value: K; options: readonly { key: K; label: string }[]; onChange: (value: K) => void }) {
  return <div role="group" aria-label={label} className="mb-3 flex min-w-0 flex-wrap gap-2 border-b border-border pb-2">{options.map(option => <button key={option.key} type="button" aria-pressed={value === option.key} onClick={() => onChange(option.key)} className={"eternal-home-switch min-h-11 rounded-lg px-3 text-sm font-semibold " + focus + (value === option.key ? " bg-secondary text-foreground" : " text-muted-foreground hover:bg-card")}>{option.label}</button>)}</div>;
}
function ShelfWork({ manga, reason }: { manga: Manga; reason?: string }) {
  return <Link to="/obra/$slug" params={{ slug: manga.slug }} className={"eternal-home-work group flex min-w-0 flex-col rounded-lg " + focus}>
    <span className="relative block aspect-[2/3] overflow-hidden rounded-lg bg-surface-2">
      {manga.cover_url ? <img src={manga.cover_url} alt="" width={360} height={540} loading="lazy" decoding="async" className="h-full w-full object-cover"/> : <span className="grid h-full place-items-center"><BookOpen className="h-8 w-8 text-muted-foreground" aria-hidden/></span>}
    </span>
    <strong title={manga.title} className="mt-2 line-clamp-2 text-sm font-bold leading-snug group-hover:underline sm:text-base">{manga.title}</strong>
    <span className="mt-1 line-clamp-1 text-xs text-muted-foreground">{manga.genres?.slice(0, 2).map(g => g.name).join(" · ") || TYPE_LABEL[manga.type]}</span>
    {reason && <span className="eternal-home-accent mt-1.5 line-clamp-2 text-xs leading-snug">{reason}</span>}
  </Link>;
}
type DiscoveryTab = "recommended" | "planned" | "discoveries";
export function HomeScreen(p: HomeScreenProps) {
  const [releaseTab, setReleaseTab] = useState<"latest" | "followed">("latest");
  const [discoveryTab, setDiscoveryTab] = useState<DiscoveryTab>("recommended");
  const releases = releaseTab === "latest" ? p.latest : p.followed;
  const collection = discoveryTab === "recommended" ? p.recommendations : discoveryTab === "planned" ? p.planned : p.discoveries;
  const shelfItems = discoveryTab === "planned" ? p.planned.items.map(manga => ({ manga, reason: "" })) : (discoveryTab === "recommended" ? p.recommendations.items : p.discoveries.items).map(item => ({ manga: item.manga, reason: discoveryTab === "recommended" ? item.reasons[0] ?? "" : "" }));
  return <div className="eternal-home mx-auto w-full min-w-0 max-w-[1360px] px-3 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
    <header className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
      <h1 className="eternal-home-greeting min-w-0 break-words text-xl font-bold sm:text-2xl">Olá, {p.displayName}</h1>
      <Link to="/explorar" className={sectionLink}><Compass className="h-4 w-4 shrink-0" aria-hidden/> Explorar catálogo <ArrowRight className="h-4 w-4 shrink-0" aria-hidden/></Link>
    </header>
    <Spotlight hero={p.hero} label={p.heroLabel} readable={p.heroReadable} state={p.catalogState} retry={p.retryCatalog}/>
    {(p.resumes.items.length > 0 || p.resumes.state !== "ready") && <section data-home-section="resume" className="mt-6 sm:mt-8">
      <SectionHeader title="Continue lendo"><Link to="/favoritos" className={sectionLink}>Biblioteca <ArrowRight className="h-4 w-4" aria-hidden/></Link></SectionHeader>
      {p.resumes.items.length ? <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-2">{p.resumes.items.map(entry => <ResumeItem key={entry.key} entry={entry}/>)}</div> : p.resumes.state === "loading" ? <div role="status" aria-label="Carregando leituras" className="grid gap-2 sm:grid-cols-2">{[0, 1].map(i => <div key={i} className="h-28 rounded-xl bg-card motion-safe:animate-pulse"/>)}</div> : <EmptyState state={p.resumes.state} message="Não foi possível carregar suas leituras." retry={p.resumes.retry}/>}
    </section>}
    <nav aria-label="Atalhos da Home" className="eternal-home-shortcuts mt-5 grid grid-cols-3 gap-2 border-y border-border py-2 sm:grid-cols-5">
      {quickLinks.map(({ to, label, icon: Icon }) => <Link key={to} to={to} className={"group flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground sm:flex-row sm:gap-2 sm:text-sm " + focus}><Icon className="eternal-home-accent h-5 w-5 shrink-0" aria-hidden/><span className="min-w-0 break-words">{label}</span></Link>)}
    </nav>
    <div className="eternal-home-news mt-7 grid min-w-0 gap-7 lg:mt-9">
      <section data-home-section="updates" className="min-w-0">
        <SectionHeader title="Últimos capítulos"><Link to="/atualizacoes" className={sectionLink}>Ver Radar <ArrowRight className="h-4 w-4" aria-hidden/></Link></SectionHeader>
        <Switcher<"latest" | "followed"> label="Filtrar lançamentos da Home" value={releaseTab} options={[{ key: "latest", label: "Recentes" }, { key: "followed", label: "Obras que sigo" }]} onChange={setReleaseTab}/>
        {releases.items.length ? <div className="grid min-w-0 divide-y divide-border sm:grid-cols-2 sm:gap-x-3 sm:divide-y-0 lg:grid-cols-1 lg:divide-y xl:grid-cols-2 xl:divide-y-0">{releases.items.map(release => <ReleaseRow key={release.id} release={release}/>)}</div> : <EmptyState state={releases.state} retry={releases.retry} message={releases.state === "error" ? "Não foi possível carregar os lançamentos." : releaseTab === "followed" ? "Nenhum capítulo novo não lido nas obras que você acompanha." : "Nenhuma atualização recente disponível."}/>}
      </section>
      <section data-home-section="trending" className="eternal-home-trending min-w-0">
        <SectionHeader title={p.trendTitle}><TrendingUp className="eternal-home-accent h-5 w-5 shrink-0" aria-hidden/></SectionHeader>
        {p.trends.items.length ? <ol className="min-w-0 divide-y divide-border">{p.trends.items.map(({ manga, metric }, index) => <li key={manga.id}><Link to="/obra/$slug" params={{ slug: manga.slug }} className={"group flex min-w-0 items-center gap-3 rounded-lg py-2.5 hover:bg-secondary " + focus}><span className="eternal-home-rank w-8 shrink-0 text-center font-display text-2xl font-bold tabular-nums text-muted-foreground">{index + 1}</span><SmallCover src={manga.cover_url} className="h-16 w-[43px]"/><span className="min-w-0 flex-1"><strong className="line-clamp-2 text-sm font-semibold leading-snug">{manga.title}</strong><span className="mt-1 block text-xs leading-snug text-muted-foreground">{metric}</span></span></Link></li>)}</ol> : <EmptyState state={p.trends.state} retry={p.trends.retry} message={p.trends.state === "error" ? "Não foi possível carregar as obras em alta." : "Ainda não há obras disponíveis para esta seleção."}/>}
      </section>
    </div>
    <section data-home-section="discover" className="mt-8 min-w-0 border-t border-border pt-6 sm:mt-10">
      <SectionHeader title="Descubra sua próxima história"><Link to="/me-surpreenda" className={sectionLink}>Meus gostos <ArrowRight className="h-4 w-4" aria-hidden/></Link></SectionHeader>
      <Switcher<DiscoveryTab> label="Coleções de descoberta" value={discoveryTab} options={[{ key: "recommended", label: p.tasteGenres.length ? "Para você" : "Sugestões" }, { key: "planned", label: "Quero ler" }, { key: "discoveries", label: "Fora dos holofotes" }]} onChange={setDiscoveryTab}/>
      <div className="eternal-home-discovery grid min-w-0 gap-4">
        <div className="min-w-0 self-start">
          <p className="text-sm leading-relaxed text-muted-foreground">{discoveryTab === "recommended" ? p.tasteGenres.length ? "Sugestões inspiradas nos seus interesses:" : "Histórias disponíveis para conhecer. Seus gostos e leituras refinam esta seleção." : discoveryTab === "planned" ? "Obras disponíveis que você guardou para ler depois." : "Histórias menos vistas entre suas sugestões, ainda inéditas para você."}</p>
          {discoveryTab === "recommended" && p.tasteGenres.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{p.tasteGenres.map(genre => <span key={genre} className="rounded-md bg-secondary px-2 py-1 text-xs font-medium text-foreground">{genre}</span>)}</div>}
          <Link to={discoveryTab === "planned" ? "/favoritos" : discoveryTab === "discoveries" ? "/explorar" : "/me-surpreenda"} className={sectionLink + " -ml-2 mt-1"}>{discoveryTab === "planned" ? "Abrir biblioteca" : discoveryTab === "discoveries" ? "Explorar catálogo" : "Ajustar gostos"} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden/></Link>
        </div>
        <div className="min-w-0">
          {shelfItems.length ? <div className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">{shelfItems.map(item => <ShelfWork key={item.manga.id} manga={item.manga} reason={item.reason}/>)}</div> : collection.state === "loading" ? <div role="status" aria-label="Carregando sugestões" className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0,1,2,3].map(i => <div key={i} className="aspect-[2/3] rounded-lg bg-card motion-safe:animate-pulse"/>)}</div> : <EmptyState state={collection.state} retry={collection.retry} message={collection.state === "error" ? "Não foi possível atualizar esta seleção." : discoveryTab === "planned" ? "Guarde obras na biblioteca para encontrá-las aqui." : "Não há novas sugestões nesta seleção agora. Explore o catálogo completo."}/>}
        </div>
      </div>
    </section>
    <section data-home-section="journey" className="eternal-home-journey mt-8 min-w-0 border-t border-border pt-6 sm:mt-10">
      <SectionHeader title="Seu universo Eternal"><Link to="/me" className={sectionLink}>Meu perfil <ArrowRight className="h-4 w-4" aria-hidden/></Link></SectionHeader>
      {p.journey}
    </section>
  </div>;
}
