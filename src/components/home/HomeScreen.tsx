import { HomeImage } from "./HomeImage";
import { useHomeSource } from "./useHomeSource";
import { motionSurface } from "@/hooks/use-near-viewport";
import { DailyReaders } from "./DailyReaders";
import { Customize, Deferred, Favorite, Read, Shelves, type Tools } from "./HomeTools";
import { tone, type Section } from "@/lib/home-v3";
import { usePerformance } from "@/components/PerformanceProvider";
import "./v3.css";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowRight, BookMarked, BookOpen, ChevronRight, Compass, History, Play, Radar, Sparkles, Swords, TrendingUp } from "lucide-react";
import { formatChapterNumber, formatRelativeDate } from "@/lib/format";
import { STATUS_LABEL, TYPE_LABEL, type Manga } from "@/lib/types";
import { libraryProgress, type LibraryWork } from "@/lib/library";
import type { Candidate } from "@/lib/recommendations";
import "./premiere.css";
import { TrendingCarousel } from "@/components/home/TrendingCarousel";

export type HomeState = "loading" | "error" | "ready";
type WorkSummary = Pick<Manga, "slug" | "title" | "cover_url">;
export type HomeResume = { page?:number; fresh?:number; next?:number; key: string; manga: WorkSummary; row: LibraryWork | null; chapterNumber: number | null; chapterProgress: number | null; partial: boolean };
export type HomeRelease = { id: string; manga: WorkSummary; number: number; publishedAt: string; direct: boolean };
export type HomeTrend = { manga: Manga; metric: string };
export type HomeCollection<T> = { items: T[]; state: HomeState; retry: () => void };
export type HomeScreenProps = {
  newsRef?: React.Ref<HTMLDivElement>;
  tools?: Tools;
  displayName: string;
  hero: Manga | undefined;
  heroLabel: string;
  picks?: Manga[];
  awards?: ReactNode;
  rhythm?: ReactNode;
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
  return <span className={"grid h-[72px] w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-2 " + className}>{src ? <HomeImage src={src} alt="" width={96} height={144} loading="lazy" decoding="async" className="h-full w-full object-cover"/> : <BookOpen className="h-5 w-5 text-muted-foreground" aria-hidden/>}</span>;
}
function Spotlight({
  hero,
  label,
  readable,
  state,
  retry,
  picks, tools, light,
}: {
  light:boolean; tools:Tools|undefined;
  hero: Manga | undefined;
  label: string;
  readable: boolean | undefined;
  state: HomeState;
  retry: () => void;
  picks: Manga[];
}) {
  const [choice, setChoice] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const options = hero ? [hero, ...picks.filter((m) => m.id !== hero.id).slice(0, 3)] : [];
  const featured = options.find((m) => m.id === choice) ?? hero;
  const readyCover = useHomeSource(featured?.cover_url);
  const cover = readyCover !== failed ? readyCover : null;
  const banner = useHomeSource(light ? null : featured?.banner_url);
  const media=featured&&tools?.overview?.works[featured.id];
  const [brokenArt,markBroken]=useState<string>();
  const illustration=useHomeSource(light?null:media?.art);
  const art=illustration!==brokenArt?illustration:null;
  const scene = light ? null : banner || cover;
  return (
    <section
      style={{"--v3":tone(featured,tools?.layout.color??"auto")} as CSSProperties}
      ref={motionSurface}
      data-home-section="spotlight"
      aria-label="Obra em destaque"
      className="premiere eternal-home-spotlight relative isolate min-w-0 overflow-hidden rounded-2xl border border-border"
    >
      {featured ? (
        <>
          {!light&&<div aria-hidden className="v3-sparks"/>}
          {scene && (
            <picture key={scene} aria-hidden="true" className="premiere-landscape">
              <source media="(min-width: 640px)" srcSet={scene} />
              <img
                src={cover || scene}
                alt=""
                width={1200}
                height={675}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            </picture>
          )}
          <div className="premiere-body">
            <div className="premiere-copy" aria-live="polite" aria-atomic="true">
              <p className="premiere-eyebrow">
                <Sparkles size={15} aria-hidden />
                {featured === hero
                  ? label
                  : featured.featured
                    ? "Destaque da equipe"
                    : "Para descobrir"}
              </p>
              <h2 className="eternal-home-hero-title">{featured.title}</h2>
              <p className="premiere-details">
                {[
                  TYPE_LABEL[featured.type],
                  STATUS_LABEL[featured.status],
                  ...(featured.genres ?? []).slice(0, 2).map((g) => g.name),
                ].join(" · ")}
              </p>
              {featured === hero && readable === false && (
                <p className="mt-2 text-xs text-amber-200">Capítulos em breve</p>
              )}
            </div>
            <p className="premiere-summary">
              {featured.synopsis || "Conheça esta obra do catálogo."}
            </p>
            <div className={"premiere-art"+(art?" v3-character":"")} key={featured.id}>
              {art || cover ? (
                <img
                  src={art||cover||undefined}
                  alt={"Capa de " + featured.title}
                  width={360}
                  height={540}
                  decoding="async"
                  onError={() => art ? markBroken(art) : setFailed(cover??null)}
                />
              ) : (
                <BookOpen className="h-11 w-11" aria-hidden />
              )}
            </div>
            <div className="premiere-controls">
              <Link
                to="/obra/$slug"
                params={{ slug: featured.slug }}
                className={"premiere-read " + focus}
              >
                Ver obra <ArrowRight size={17} aria-hidden />
              </Link>
              {featured && tools && <><Read m={featured} t={tools}/><Favorite m={featured} t={tools}/></>}
              {media?.trailer&&/^https:\/\//.test(media.trailer)&&<a className="v3-action" href={media.trailer} target="_blank" rel="noopener noreferrer">Trailer ↗</a>}
              {options.length > 1 && (
                <div role="group" aria-label="Escolher destaque" className="premiere-picker">
                  {options.map((item, i) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={"Destacar " + item.title}
                      title={item.title}
                      aria-pressed={featured.id === item.id}
                      onClick={() => setChoice(item.id)}
                    >
                      <span>
                        {i + 1}
                        {!light && item.cover_url && (
                          <HomeImage
                            src={item.cover_url}
                            alt=""
                            width={42}
                            height={63}
                            loading="lazy"
                            onError={(e) => (e.currentTarget.hidden = true)}
                          />
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="p-5 sm:p-8">
          <h2 className="mb-3 text-xl font-bold">Sua próxima leitura</h2>
          <EmptyState
            state={state}
            retry={retry}
            message={
              state === "error"
                ? "Não foi possível carregar o catálogo."
                : "Novas histórias em breve."
            }
          />
          <Link to="/explorar" className={sectionLink + " mt-2 -ml-2"}>
            Explorar catálogo <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      )}
    </section>
  );
}
const quickLinks = [
  { to: "/favoritos", label: "Biblioteca", icon: BookMarked },
  { to: "/atualizacoes", label: "Radar", icon: Radar },
  { to: "/historico", label: "Histórico", icon: History },
  { to: "/me-surpreenda", label: "Me surpreenda", icon: Sparkles },
  { to: "/faccoes", label: "Guildas", icon: Swords },
] as const;
function ResumeItem({ entry }: { entry: HomeResume }) {
  const {device} = usePerformance();
  const progress = entry.row ? libraryProgress(entry.row) : null;
  const chapterPct = entry.chapterProgress == null ? null : Math.round(Math.max(0, Math.min(100, entry.chapterProgress)));
  const direct = (entry.partial && entry.chapterNumber !== null) || entry.next!=null;
  const router = useRouter();
  const warm = () => {
    if (device.saveData) return;
    // Only the JS chunk. Running beforeLoad here would revalidate auth on hover.
    const route = router.routesById[direct ? "/_authenticated/ler/$obra/$capitulo" : "/_authenticated/obra/$slug"];
    if (route) void router.loadRouteChunk(route)?.catch(() => undefined);
  };
  return <Link preload={false} onPointerEnter={warm} onFocus={warm} {...(direct ? { to: "/ler/$obra/$capitulo" as const, params: { obra: entry.manga.slug, capitulo: String(entry.next??entry.chapterNumber) } } : { to: "/obra/$slug" as const, params: { slug: entry.manga.slug } })}
    className={"premiere-resume group flex min-h-24 min-w-0 items-center gap-3 rounded-xl bg-card p-3 hover:bg-secondary " + focus}>
    <SmallCover src={entry.manga.cover_url} className="h-[84px] w-14"/>
    <span className="min-w-0 flex-1">
      <strong className="line-clamp-2 text-sm font-bold sm:text-base">{entry.manga.title}</strong>
      <span className="mt-1 block text-xs text-muted-foreground">{entry.next!=null?"Próximo · Cap. "+formatChapterNumber(entry.next):direct && entry.chapterNumber !== null ? "Cap. " + formatChapterNumber(entry.chapterNumber) + (chapterPct === null ? "" : " · " + chapterPct + "%") : entry.row ? "Próximo capítulo" : entry.chapterNumber !== null ? "Último: cap. " + formatChapterNumber(entry.chapterNumber) : "Ver obra"}</span>
      {entry.page&&<span className="text-xs">Página {entry.page} </span>}
      {!!entry.fresh&&<span className="text-xs font-bold text-primary">+{entry.fresh} {entry.fresh===1?"novo capítulo":"novos capítulos"}</span>}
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
/** A shelf uses only its actual items. Small collections read like an editorial pick,
 * rather than one card stranded in a fixed four-column grid. */
function RecommendationWork({ item, compact, single }: { item: Candidate; compact: boolean; single: boolean }) {
  const { manga } = item;
  const reason = item.reasons[0];
  return <Link to="/obra/$slug" params={{ slug: manga.slug }} aria-label={"Ver obra: " + manga.title}
    className={"eternal-home-work eternal-home-recommendation group flex min-w-0 flex-col rounded-xl " + (compact ? "eternal-home-recommendation-compact " : "") + focus}>
    <span className="eternal-home-recommendation-cover relative block aspect-[2/3] min-w-0 overflow-hidden rounded-lg bg-surface-2">
      {manga.cover_url ? <HomeImage src={manga.cover_url} alt="" width={360} height={540} loading="lazy" decoding="async" className="h-full w-full object-cover"/> : <span className="grid h-full place-items-center"><BookOpen className="h-8 w-8 text-muted-foreground" aria-hidden/></span>}
    </span>
    <span className="eternal-home-recommendation-copy flex min-w-0 flex-1 flex-col">
      <strong title={manga.title} className="break-words text-base font-bold leading-snug group-hover:underline sm:text-lg">{manga.title}</strong>
      <span className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">{manga.genres?.slice(0, 2).map(g => g.name).join(" · ") || TYPE_LABEL[manga.type]}</span>
      {reason && <span className="eternal-home-accent mt-2 break-words text-xs font-medium leading-relaxed">{reason}</span>}
      {single && manga.synopsis && <span className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{manga.synopsis}</span>}
      <span className="mt-auto inline-flex min-h-11 items-center gap-1.5 pt-2 text-sm font-semibold text-foreground">Ver obra <ChevronRight className="eternal-home-accent h-4 w-4 shrink-0" aria-hidden/></span>
    </span>
  </Link>;
}

function SecondaryShelf({ title, items, state, retry, to, action, description, kind }: {
  title: string; items: Manga[]; state: HomeState; retry: () => void;
  to: "/favoritos" | "/explorar"; action: string; description: string; kind: "planned" | "hidden";
}) {
  if (state === "ready" && !items.length) return null;
  return <section aria-label={title} data-discovery-shelf={kind} className="eternal-home-secondary-shelf min-w-0">
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2">
      <h3 className="min-w-0 text-lg font-bold tracking-tight">{title}</h3>
      <Link to={to} className={sectionLink}>{action} <ChevronRight className="h-4 w-4 shrink-0" aria-hidden/></Link>
    </div>
    <p className="mb-2 text-xs leading-relaxed text-muted-foreground">{description}</p>
    {items.length ? <ul className="min-w-0 divide-y divide-border">
      {items.map(manga => <li key={manga.id} className="min-w-0"><Link to="/obra/$slug" params={{ slug: manga.slug }} className={"group flex min-h-16 min-w-0 items-center gap-3 rounded-lg py-2 hover:bg-secondary " + focus}>
        <SmallCover src={manga.cover_url} className="h-[66px] w-11"/>
        <span className="min-w-0 flex-1"><strong className="break-words text-sm font-semibold leading-snug group-hover:underline">{manga.title}</strong><span className="mt-1 block break-words text-xs text-muted-foreground">{manga.genres?.slice(0,2).map(g => g.name).join(" · ") || TYPE_LABEL[manga.type]}</span></span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden/>
      </Link></li>)}
    </ul> : <EmptyState state={state} retry={retry} message="Não foi possível atualizar esta seleção."/>}
  </section>;
}

function DiscoverySection({ recommendations, planned, discoveries, tasteGenres }: Pick<HomeScreenProps, "recommendations" | "planned" | "discoveries" | "tasteGenres">) {
  const picks = recommendations.items;
  const count = picks.length;
  const hasSecondary = planned.items.length > 0 || discoveries.items.length > 0 || planned.state !== "ready" || discoveries.state !== "ready";
  return <section className="eternal-home-discovery mt-8 min-w-0 border-t border-border pt-6 sm:mt-10">
    <div data-discovery-shelf="recommended" className="min-w-0">
      <SectionHeader title={tasteGenres.length > 0 ? "Recomendado para você" : "Descubra novas histórias"}>
        <Link to="/me-surpreenda" className={sectionLink}><Sparkles className="eternal-home-accent h-4 w-4 shrink-0" aria-hidden/> Meus gostos</Link>
      </SectionHeader>
      <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{tasteGenres.length ? "Escolhas inspiradas nas suas leituras e nos seus interesses." : "Encontre sua próxima leitura no catálogo Eternal."}</p>
      {count > 0 ? <div data-recommendation-count={count} className="eternal-home-recommendation-grid min-w-0">
        {picks.map(item => <RecommendationWork key={item.manga.id} item={item} compact={count <= 2} single={count === 1}/>)}
      </div> : recommendations.state === "loading" ? <div role="status" aria-label="Carregando sugestões" className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0,1,2,3].map(i => <div key={i} className="aspect-[2/3] rounded-lg bg-card motion-safe:animate-pulse"/>)}</div>
      : recommendations.state === "error" ? <EmptyState state="error" message="Não foi possível atualizar as recomendações." retry={recommendations.retry}/>
      : <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl bg-card px-4 py-3"><p className="min-w-0 flex-1 basis-40 text-sm text-muted-foreground">Você já conhece as sugestões disponíveis. Explore mais histórias.</p><Link to="/explorar" className={sectionLink}>Ver catálogo <ArrowRight className="h-4 w-4 shrink-0" aria-hidden/></Link></div>}
    </div>
    {hasSecondary && <div className="eternal-home-secondary-grid mt-7 grid min-w-0 gap-5 border-t border-border pt-5 sm:mt-8">
      <SecondaryShelf title="Sua lista para depois" items={planned.items} state={planned.state} retry={planned.retry} to="/favoritos" action="Biblioteca" description="Obras que você guardou para ler." kind="planned"/>
      <SecondaryShelf title="Joias escondidas" items={discoveries.items.map(item => item.manga)} state={discoveries.state} retry={discoveries.retry} to="/explorar" action="Explorar" description="Histórias menos vistas para descobrir." kind="hidden"/>
    </div>}
  </section>;
}

export function HomeScreen(p: HomeScreenProps) {
  const [releaseTab, setReleaseTab] = useState<"latest" | "followed">("latest");
  const releases = releaseTab === "latest" ? p.latest : p.followed;
  const tools=p.tools;
  const perf=usePerformance();
  const light=!!tools?.layout.save||perf.mode==="light"||perf.reducedMotion;
  const parts: Record<Section,ReactNode> = {
    hero: <Spotlight tools={tools} light={light} hero={p.hero} label={p.heroLabel} readable={p.heroReadable} state={p.catalogState} retry={p.retryCatalog} picks={p.picks ?? p.trends.items.map(item => item.manga)}/>,
    resume: <div className={p.resumes.items.length === 1 && p.awards ? "premiere-pair" : ""}>
    {(p.resumes.items.length > 0 || p.resumes.state !== "ready") && <section data-home-section="resume" className="mt-6 sm:mt-8">
      <SectionHeader title="Continue lendo"><Link to="/favoritos" className={sectionLink}>Biblioteca <ArrowRight className="h-4 w-4" aria-hidden/></Link></SectionHeader>
      {p.resumes.items.length ? <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-2">{p.resumes.items.map(entry => <div className="relative min-w-0" key={entry.key}><ResumeItem entry={entry}/>{tools&&<button className="v3-hide" aria-label={"Ocultar "+entry.manga.title} onClick={()=>tools.change({...tools.layout,dismissed:[...tools.layout.dismissed,entry.key]})}>×</button>}</div>)}</div> : p.resumes.state === "loading" ? <div role="status" aria-label="Carregando leituras" className="grid gap-2 sm:grid-cols-2">{[0, 1].map(i => <div key={i} className="h-28 rounded-xl bg-card motion-safe:animate-pulse"/>)}</div> : <EmptyState state={p.resumes.state} message="Não foi possível carregar suas leituras." retry={p.resumes.retry}/>}
    </section>}
    {p.awards}
    </div>,
    readers: <DailyReaders/>,
    links: <nav aria-label="Atalhos da Home" className="eternal-home-shortcuts mt-3 grid grid-cols-5 gap-1 border-y border-border py-1">
      {quickLinks.map(({ to, label, icon: Icon }) => <Link key={to} to={to} className={"group flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground sm:flex-row sm:gap-2 sm:text-sm " + focus}><Icon className="eternal-home-accent h-5 w-5 shrink-0" aria-hidden/><span className="min-w-0 break-words">{to === "/me-surpreenda" ? <><span className="sm:hidden" aria-hidden>Surpresa</span><span className="max-sm:sr-only">{label}</span></> : label}</span></Link>)}
    </nav>,
    news: <div className="eternal-home-news mt-7 grid min-w-0 gap-7 lg:mt-9">
      <section data-home-section="updates" className="min-w-0">
        <SectionHeader title="Últimos capítulos"><Link to="/atualizacoes" className={sectionLink}>Ver Radar <ArrowRight className="h-4 w-4" aria-hidden/></Link></SectionHeader>
        <Switcher<"latest" | "followed"> label="Filtrar lançamentos da Home" value={releaseTab} options={[{ key: "latest", label: "Recentes" }, { key: "followed", label: "Obras que sigo" }]} onChange={setReleaseTab}/>
        {releases.items.length ? <div className="grid min-w-0 divide-y divide-border sm:grid-cols-2 sm:gap-x-3 sm:divide-y-0 lg:grid-cols-1 lg:divide-y xl:grid-cols-2 xl:divide-y-0">{releases.items.map(release => <ReleaseRow key={release.id} release={release}/>)}</div> : <EmptyState state={releases.state} retry={releases.retry} message={releases.state === "error" ? "Não foi possível carregar os lançamentos." : releaseTab === "followed" ? "Nenhum capítulo novo não lido nas obras que você acompanha." : "Nenhuma atualização recente disponível."}/>}
      </section>
      <section data-home-section="trending" className="eternal-home-trending min-w-0">
        <SectionHeader title={p.trendTitle}><TrendingUp className="eternal-home-accent h-5 w-5 shrink-0" aria-hidden/></SectionHeader>
        {p.trends.items.length ? <TrendingCarousel items={p.trends.items} light={!!tools?.layout.save}/> : <EmptyState state={p.trends.state} retry={p.trends.retry} message={p.trends.state === "error" ? "Não foi possível carregar as obras em alta." : "Ainda não há obras disponíveis para esta seleção."}/>}
      </section>
    </div>,
    discover: <div data-home-section="discover"><DiscoverySection recommendations={p.recommendations} planned={p.planned} discoveries={p.discoveries} tasteGenres={p.tasteGenres}/></div>,
    journey: <section data-home-section="journey" className="eternal-home-journey mt-8 min-w-0 border-t border-border pt-6 sm:mt-10">
      <SectionHeader title="Seu universo Eternal"><Link to="/me" className={sectionLink}>Meu perfil <ArrowRight className="h-4 w-4" aria-hidden/></Link></SectionHeader>
      {p.journey}
    </section>,
    shelves: tools&&<Shelves t={tools}/>,
    events: tools?.events,
  };
  const order:Section[]=tools?.layout.order??["hero","resume","links","news","discover","journey"];
  return <div data-light={light} data-compact={tools?.layout.compact} style={{"--v3":tone(p.hero,tools?.layout.color??"auto")} as CSSProperties} className="eternal-home mx-auto w-full min-w-0 max-w-[1360px] px-3 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
    <header className="mb-2 flex min-w-0 items-center gap-2">
      <h1 className="eternal-home-greeting mr-auto min-w-0 truncate text-xl font-bold sm:text-2xl">Olá, {p.displayName}</h1>
      <Link to="/explorar" className={sectionLink+" max-sm:sr-only max-sm:focus:not-sr-only"}><Compass className="h-4 w-4 shrink-0" aria-hidden/> Explorar catálogo <ArrowRight className="h-4 w-4 shrink-0" aria-hidden/></Link>
      {tools&&<Customize tools={tools}/>}
    </header>
    {tools?.message&&<p role="status" className="mb-3">{tools.message}</p>}

    {order.map(k => tools?.layout.hidden.includes(k) ? null : (
      <div key={k} ref={k==="news"?p.newsRef:undefined} className={"v3-section v3-" + k}>
        {k === "discover" && p.rhythm && <Deferred margin="400px">{p.rhythm}</Deferred>}
        {tools && ["events", "journey", "shelves", "discover", "news"].includes(k)
          ? <Deferred margin="100px">{parts[k]}</Deferred>
          : parts[k]}
      </div>
    ))}
  </div>;
}
