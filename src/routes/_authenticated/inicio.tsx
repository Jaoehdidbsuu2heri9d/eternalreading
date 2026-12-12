import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookMarked, BookOpen, Compass, Flame, Radar, Sparkles, WandSparkles } from "lucide-react";

import { MangaCard } from "@/components/MangaCard";
import { MangaGrid, MangaGridSkeleton } from "@/components/MangaGrid";
import { SectionTitle } from "@/components/PageHeader";
import { DragonSequenceWidget } from "@/components/DragonSequenceWidget";
import { InstallAppCard } from "@/components/InstallAppCard";
import { FactionHomeCard } from "@/components/FactionHomeCard";
import { fetchCatalog, fetchFavorites, fetchHistory, fetchLatestUpdates } from "@/lib/api";
import { formatChapterNumber, formatRelativeDate } from "@/lib/format";
import { useProfile, useSession } from "@/hooks/useAuth";
import { levelProgress, STATUS_LABEL, type Manga } from "@/lib/types";
import { useLibrary } from "@/lib/library-api";
import { libraryProgress, libraryStatus, type LibraryWork } from "@/lib/library";
import { buildTaste, EMPTY_PREFERENCES, hiddenDiscoveries, historyMangaIds, makeResumeItems, matchingGenres, rankRecommendations, type Candidate } from "@/lib/recommendations";
import { useRecommendationSignals } from "@/lib/recommendation-api";
import { fetchRadar, radarKey } from "@/lib/radar-api";
import { brazilDay, monthOf } from "@/lib/radar";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({ meta: [
    { title: "Início — Eternal Reading" },
    { name: "description", content: "Continue suas leituras, descubra novas obras e acompanhe as atualizações da Eternal Reading." },
    { property: "og:title", content: "Início — Eternal Reading" },
    { property: "og:description", content: "Sua central personalizada de leitura na comunidade Eternal." },
  ] }),
  component: HomePage,
});
const action = "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary/10 sm:text-sm";
const shelf = "grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4";

function HomePage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const catalog = useQuery({ queryKey: ["catalog", "featured"], queryFn: () => fetchCatalog({ sort: "updated" }), enabled: !!user, staleTime: 60_000 });
  const history = useQuery({ queryKey: ["history", user?.id], enabled: !!user, queryFn: () => fetchHistory(user!.id) });
  const library = useLibrary(user?.id);
  const favorites = useQuery({ queryKey: ["favorites", user?.id], enabled: !!user && library.isError && !library.data, queryFn: () => fetchFavorites(user!.id) });
  const { publishedChapters, preferences, feedback } = useRecommendationSignals(user?.id);
  const month = monthOf(brazilDay());
  const radar = useQuery({
    queryKey: [...radarKey(user?.id), month, null, true, false, 0],
    enabled: !!user, queryFn: () => fetchRadar(month, null, true, false, 0), staleTime: 30_000, refetchInterval: 60_000, retry: 1,
  });
  const updates = useQuery({ queryKey: ["updates", "home", 8], enabled: !!user, queryFn: () => fetchLatestUpdates(8), staleTime: 30_000 });

  const mangas = catalog.data ?? [];
  const byId = new Map(mangas.map((m) => [m.id, m]));
  const available = publishedChapters.data;
  const readable = available ? mangas.filter((m) => available.has(m.id)) : [];
  const works = library.data?.works ?? [];
  const pref = preferences.data ?? EMPTY_PREFERENCES;
  const taste = buildTaste({ catalog: mangas, favoriteIds: (favorites.data ?? []).map((m) => m.id),
    historyIds: historyMangaIds(history.data ?? []), preferences: pref, feedback: feedback.data ?? [], library: works });
  const signalsReady = preferences.isSuccess && feedback.isSuccess && (library.isSuccess || (library.isError && !favorites.isPending)) && !history.isPending;
  const recommendations = signalsReady && available ? rankRecommendations(mangas, available, taste, pref) : [];
  const personalized = taste.topGenres.length > 0;
  const matching = recommendations.filter((item) => matchingGenres(item.manga, taste).length > 0);
  const heroChoice = readable.find((m) => m.featured) ?? matching[0]?.manga ?? readable[0];
  const hero = heroChoice ?? mangas.find((m) => m.featured) ?? mangas[0];
  const heroPersonal = !!heroChoice && !heroChoice.featured && heroChoice.id === matching[0]?.manga.id;
  const excluded = new Set(hero ? [hero.id] : []);
  const recommended = (matching.length ? matching : recommendations).filter((item) => !excluded.has(item.manga.id)).slice(0, 4);
  recommended.forEach(({ manga }) => excluded.add(manga.id));
  const discoveries = hiddenDiscoveries(recommendations, excluded, 4);
  const resumes = makeResumeItems(mangas, works, available).slice(0, 4);
  const planned = works.flatMap((row) => {
    const manga = byId.get(row.manga_id);
    if (!manga || !available?.has(manga.id) || libraryStatus(row, manga) !== "planned" || row.last_read_at || row.completed_chapters) return [];
    return [manga];
  }).slice(0, 4);
  const trending = (radar.data?.trending ?? []).flatMap((row) => {
    const manga = byId.get(row.manga_id); return manga ? [{ manga, reads: row.reads }] : [];
  }).slice(0, 6);
  const followedUpdates = (radar.data?.releases ?? []).filter((row) => row.followed && !row.scheduled && !row.is_read).slice(0, 4);
  const popular = [...readable].sort((a, b) => b.views - a.views || a.id.localeCompare(b.id)).slice(0, 4);
  const progress = profile ? levelProgress(profile.xp, profile.level) : null;
  const latest = (updates.data ?? []).filter((u) => u.manga && new Date(u.published_at).getTime() <= Date.now()).slice(0, 4);
  const displayName = profile?.display_name ?? profile?.username ?? "leitor";

  return <div className="mx-auto w-full min-w-0 max-w-[1440px] px-3 pb-12 pt-5 sm:px-6 lg:px-8 lg:pt-8">
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0"><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><Sparkles className="h-4 w-4" aria-hidden /> Seu universo Eternal</p>
        <h1 className="mt-1 break-words text-2xl font-black tracking-tight sm:text-4xl">Olá, {displayName}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Uma nova história. Um novo mundo. Sua próxima jornada começa aqui.</p></div>
      <Link to="/explorar" className={action}>Explorar catálogo <ArrowRight className="h-4 w-4" /></Link>
    </header>

    <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <QuickLink icon={<BookMarked className="h-5 w-5" />} label="Minha biblioteca" detail={library.isSuccess ? works.length + " obras" : "Suas coleções"} to="/favoritos" />
      <QuickLink icon={<Radar className="h-5 w-5" />} label="Eternal Radar" detail={followedUpdates.length ? "Novidades para você" : "Lançamentos"} to="/atualizacoes" />
      <QuickLink icon={<BookOpen className="h-5 w-5" />} label="Histórico" detail="Retomar leitura" to="/historico" />
      <QuickLink icon={<WandSparkles className="h-5 w-5" />} label="Me surpreenda" detail="Novas descobertas" to="/me-surpreenda" />
    </div>

    <FactionHomeCard userId={user?.id} />
    <InstallAppCard />

    {(library.isPending || (catalog.isPending && !catalog.data)) ? <section className="mb-8"><SectionTitle>Continue sua jornada</SectionTitle><div role="status" aria-label="Carregando leituras" className="grid gap-2 sm:grid-cols-2">{[0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-card" />)}</div></section>
      : resumes.length ? <section className="mb-8">
        <SectionTitle action={<Link to="/favoritos" className={action}>Minha biblioteca <ArrowRight className="h-4 w-4" /></Link>}>Continue sua jornada</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {resumes.map(({ manga, row, partial }) => <ResumeCard key={manga.id} manga={manga} row={row} partial={partial} />)}
        </div>
      </section>
      : library.isError && history.data?.length ? <section className="mb-8"><SectionTitle action={<Link to="/historico" className={action}>Ver histórico</Link>}>Continue lendo</SectionTitle><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {history.data.slice(0, 4).map((h) => {
          const manga = h.manga as { slug: string; title: string; cover_url: string | null } | null;
          const chapter = h.chapter as { number: number } | null;
          if (!manga) return null;
          return <Link key={manga.slug} {...(chapter && h.progress < 100 ? { to: "/ler/$obra/$capitulo" as const, params: { obra: manga.slug, capitulo: String(Number(chapter.number)) } } : { to: "/obra/$slug" as const, params: { slug: manga.slug } })} className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3"><Cover src={manga.cover_url} /><span className="min-w-0 flex-1"><strong className="line-clamp-2 text-sm">{manga.title}</strong><span className="block text-xs text-muted-foreground">Cap. {chapter ? formatChapterNumber(Number(chapter.number)) : "—"} · {Math.max(0, Math.min(100, h.progress))}%</span></span><ArrowRight className="h-4 w-4 shrink-0" /></Link>;
        })}
      </div></section> : null}

    <section className="mb-8 overflow-hidden rounded-[1.5rem] border border-primary/20 bg-gradient-to-br from-card via-card to-primary/10">
      {hero ? <div className="grid items-center gap-5 p-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-7 sm:p-7 lg:grid-cols-[185px_minmax(0,1fr)]">
        <Link to="/obra/$slug" params={{ slug: hero.slug }} className="mx-auto block w-28 shrink-0 rounded-xl shadow-xl sm:w-[150px] lg:w-[175px]">
          {hero.cover_url ? <img src={hero.cover_url} alt={`Capa de ${hero.title}`} width={350} height={525} fetchPriority="high" decoding="async" className="aspect-[2/3] w-full rounded-xl object-cover" /> : <div className="grid aspect-[2/3] place-items-center rounded-xl bg-secondary"><BookOpen className="h-10 w-10 text-muted-foreground" /></div>}
        </Link>
        <div className="min-w-0 text-center sm:text-left">
          <p className="mb-2 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-primary"><Sparkles className="h-4 w-4" /> {heroPersonal ? "Escolhido para você" : hero.featured ? "Destaque da equipe" : "Conheça uma história"}</p>
          <h2 className="break-words text-xl font-black leading-tight sm:text-3xl">{hero.title}</h2>
          <p className="mt-2 line-clamp-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{hero.synopsis || "Conheça esta obra do catálogo Eternal."}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            {hero.genres?.slice(0, 3).map((g) => <span key={g.id} className="rounded-full border border-border bg-background/50 px-2.5 py-1 text-xs text-muted-foreground">{g.name}</span>)}
            <span className="rounded-full border border-border bg-background/50 px-2.5 py-1 text-xs text-muted-foreground">{STATUS_LABEL[hero.status]}</span>
            {available && !available.has(hero.id) && <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">Capítulos em breve</span>}
          </div>
          <Link to="/obra/$slug" params={{ slug: hero.slug }} className="gradient-eternal mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-primary-foreground">Ver obra <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div> : catalog.isPending ? <div role="status" className="h-56 animate-pulse bg-card" /> : <div className="p-6 text-center"><BookOpen className="mx-auto mb-3 h-8 w-8 text-muted-foreground" /><p className="font-semibold">{catalog.isError ? "Não foi possível carregar o catálogo" : "Novas histórias em breve"}</p>{catalog.isError && <button type="button" className="mt-3 text-sm text-primary underline" onClick={() => void catalog.refetch()}>Tentar novamente</button>}</div>}
    </section>

    <section className="mb-8">
      <SectionTitle action={<Link to="/me-surpreenda" className={action}>Meus gostos <ArrowRight className="h-4 w-4" /></Link>}><span className="flex items-center gap-2"><Sparkles className="h-5 w-5 shrink-0 text-primary" /> {personalized && matching.length ? "Para você" : "Encontre sua próxima história"}</span></SectionTitle>
      {signalsReady && personalized && matching.length > 0 ? <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span>Baseado nos seus interesses:</span>{taste.topGenres.map((g) => <span key={g.slug} className="rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1.5 font-medium text-primary">{g.name}</span>)}</div>
        : <p className="mb-3 text-sm text-muted-foreground">Favoritos, leituras, notas e preferências ajudam a refinar suas sugestões. <Link to="/me-surpreenda" className="font-semibold text-primary hover:underline">Personalize seus gostos.</Link></p>}
      {catalog.isError || publishedChapters.isError || preferences.isError || feedback.isError ? <div role="status" className="rounded-xl border border-border p-4 text-sm text-muted-foreground">Não foi possível atualizar as recomendações. <button type="button" className="font-semibold text-primary underline" onClick={() => { void catalog.refetch(); void publishedChapters.refetch(); void preferences.refetch(); void feedback.refetch(); }}>Tentar novamente</button></div>
        : !signalsReady || publishedChapters.isPending || catalog.isPending ? <MangaGridSkeleton count={4} />
        : recommended.length ? <RecommendationShelf items={recommended} />
        : <div className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Você já conhece as sugestões disponíveis para este momento. <Link to="/explorar" className="font-semibold text-primary hover:underline">Explore o catálogo completo.</Link></div>}
    </section>

    {followedUpdates.length > 0 && <section className="mb-8">
      <SectionTitle action={<Link to="/atualizacoes" className={action}>Ver Radar <ArrowRight className="h-4 w-4" /></Link>}><span className="flex items-center gap-2"><Radar className="h-5 w-5 text-primary" /> Novidades das suas obras</span></SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{followedUpdates.map((u) => <Link key={u.id} to="/ler/$obra/$capitulo" params={{ obra: u.slug, capitulo: String(u.number) }} className="flex min-w-0 items-center gap-3 rounded-xl border border-primary/15 bg-card p-3 hover:border-primary/50">
        <Cover src={u.cover_url} /><span className="min-w-0 flex-1"><strong className="line-clamp-2 text-sm">{u.title}</strong><span className="mt-1 block text-xs text-primary">Cap. {formatChapterNumber(u.number)} · Não lido</span><span className="text-xs text-muted-foreground">{formatRelativeDate(u.published_at)}</span></span>
      </Link>)}</div>
    </section>}

    {planned.length > 0 && <section className="mb-8"><SectionTitle action={<Link to="/favoritos" className={action}>Ver biblioteca</Link>}>Da sua lista de desejos</SectionTitle><MangaGrid className={shelf} items={planned} /></section>}

    <section className="mb-8">
      <SectionTitle action={<Link to="/atualizacoes" className={action}>Ver Radar <ArrowRight className="h-4 w-4" /></Link>}><span className="flex items-center gap-2"><Flame className="h-5 w-5 text-orange-400" /> {trending.length ? "Em alta na semana" : "Mais vistas do catálogo"}</span></SectionTitle>
      {trending.length ? <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{trending.map(({ manga, reads }, index) => <Link key={manga.id} to="/obra/$slug" params={{ slug: manga.slug }} className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-primary/40"><span className="w-5 shrink-0 text-center text-xl font-black text-primary">{index + 1}</span><Cover src={manga.cover_url} /><span className="min-w-0"><strong className="line-clamp-2 text-sm">{manga.title}</strong><span className="mt-1 block text-xs text-muted-foreground">{reads} leituras validadas em 7 dias</span></span></Link>)}</div>
        : catalog.isPending || publishedChapters.isPending ? <MangaGridSkeleton count={4} /> : <MangaGrid className={shelf} items={popular} empty="Ainda não há obras disponíveis para esta seleção." />}
    </section>

    <section className="mb-8">
      <SectionTitle action={<Link to="/atualizacoes" className={action}>Ver todas <ArrowRight className="h-4 w-4" /></Link>}>Atualizações recentes</SectionTitle>
      {updates.isPending ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[0,1,2,3].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-card" />)}</div>
        : updates.isError ? <p role="alert" className="text-sm text-muted-foreground">Não foi possível carregar atualizações. <button type="button" className="text-primary underline" onClick={() => void updates.refetch()}>Tentar novamente</button></p>
        : latest.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{latest.map((u) => {
          const manga = u.manga; if (!manga) return null;
          return <Link key={u.id} to="/obra/$slug" params={{ slug: manga.slug }} className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-primary/40"><Cover src={manga.cover_url} /><span className="min-w-0"><strong className="line-clamp-2 text-sm">{manga.title}</strong><span className="mt-1 block text-xs text-primary">Cap. {formatChapterNumber(Number(u.number))}</span><span className="text-xs text-muted-foreground">{formatRelativeDate(u.published_at)}</span></span></Link>;
        })}</div> : <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">Nenhuma atualização recente disponível.</p>}
    </section>

    {discoveries.length > 0 && <section className="mb-8"><SectionTitle action={<Link to="/explorar" className={action}>Explorar <ArrowRight className="h-4 w-4" /></Link>}><span className="flex items-center gap-2"><Compass className="h-5 w-5 text-primary" /> Fora dos holofotes</span></SectionTitle><p className="mb-3 text-sm text-muted-foreground">Histórias disponíveis menos vistas entre suas sugestões ainda inéditas.</p><MangaGrid className={shelf} items={discoveries.map((d) => d.manga)} /></section>}

    <section className="mb-8 grid gap-3 lg:grid-cols-2">
      <div className="rounded-2xl border border-border bg-card p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Sua jornada</p><h2 className="mt-2 text-lg font-bold">Biblioteca de leitura</h2><p className="mt-1 text-sm text-muted-foreground">{library.isSuccess ? works.reduce((sum, row) => sum + libraryProgress(row).completed, 0) + " capítulos validados nas obras da biblioteca." : "Acompanhe suas leituras e coleções."}</p><Link to="/favoritos" className={action + " mt-2 -ml-2"}>Minha biblioteca <ArrowRight className="h-4 w-4" /></Link></div>
      <div className="rounded-2xl border border-border bg-card p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Nível de leitor</p><p className="mt-2 text-3xl font-black">Nv. {profile?.level ?? "—"}</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"><div className="gradient-eternal h-full" style={{ width: (progress?.pct ?? 0) + "%" }} /></div><p className="mt-2 text-xs text-muted-foreground">{profile && progress ? profile.xp + " XP · faltam " + Math.max(0, progress.next - profile.xp) + " XP para o próximo nível" : "Carregando progresso da conta..."}</p><Link to="/me" className={action + " mt-2 -ml-2"}>Ver meu espaço <ArrowRight className="h-4 w-4" /></Link></div>
    </section>
    <div className="mx-auto mb-8 max-w-4xl"><DragonSequenceWidget compact /></div>
    <section className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-gradient-to-br from-card to-primary/5 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold">Deixe a Eternal surpreender você</h2><p className="mt-1 text-sm text-muted-foreground">Ajuste seus gostos ou descubra uma história inesperada.</p></div><Link to="/me-surpreenda" className="gradient-eternal inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-primary-foreground">Me surpreenda <Sparkles className="h-4 w-4" /></Link></section>
  </div>;
}

function QuickLink({ icon, label, detail, to }: { icon: React.ReactNode; label: string; detail: string; to: "/favoritos" | "/atualizacoes" | "/historico" | "/me-surpreenda" }) {
  return <Link to={to} className="flex min-h-20 min-w-0 items-center gap-2 rounded-xl border border-border bg-card p-2.5 transition hover:border-primary/40 sm:p-3">
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">{icon}</span><span className="min-w-0"><strong className="block break-words text-xs sm:text-sm">{label}</strong><span className="mt-1 block break-words text-[10px] text-muted-foreground sm:text-xs">{detail}</span></span>
  </Link>;
}

function Cover({ src }: { src: string | null }) {
  return <span className="grid h-[72px] w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary">
    {src ? <img src={src} alt="" width={96} height={144} loading="lazy" decoding="async" className="h-full w-full object-cover" /> : <BookOpen className="h-5 w-5 text-muted-foreground" />}
  </span>;
}

function ResumeCard({ manga, row, partial }: { manga: Manga; row: LibraryWork; partial: boolean }) {
  const progress = libraryProgress(row);
  const pct = Math.max(0, Math.min(100, row.last_progress ?? 0));
  return <Link {...(partial && row.last_chapter_number !== null ? { to: "/ler/$obra/$capitulo" as const, params: { obra: manga.slug, capitulo: String(row.last_chapter_number) } } : { to: "/obra/$slug" as const, params: { slug: manga.slug } })}
    className="group flex min-w-0 items-start gap-3 rounded-xl border border-border bg-card p-3 hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring">
    <Cover src={manga.cover_url} /><span className="min-w-0 flex-1"><strong className="line-clamp-2 text-sm group-hover:text-primary">{manga.title}</strong>
      <span className="mt-1 block text-xs text-muted-foreground">{partial ? "Cap. " + formatChapterNumber(row.last_chapter_number!) + " · " + pct + "%" : "Próximo capítulo"}</span>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Progresso da obra" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}><span className="gradient-eternal block h-full" style={{ width: progress.percent + "%" }} /></span>
      <span className="mt-1 block text-[10px] text-muted-foreground">{progress.completed}/{progress.total} capítulos · faltam {progress.remaining}</span>
      <span className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary">{partial ? "Retomar leitura" : "Continuar obra"} <ArrowRight className="h-3 w-3" /></span>
    </span>
  </Link>;
}

function RecommendationShelf({ items }: { items: Candidate[] }) {
  return <div className={shelf}>{items.map((item) => <div key={item.manga.id} className="flex min-w-0 flex-col gap-2">
    <MangaCard manga={item.manga} className="flex-1" />
    <p className="flex min-h-10 items-start gap-1.5 break-words rounded-lg border border-border bg-card/70 p-2 text-[11px] leading-relaxed text-muted-foreground"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />{item.reasons[0]}</p>
  </div>)}</div>;
}
