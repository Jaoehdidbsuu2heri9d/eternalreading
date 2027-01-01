import { snapshot, recoverRead, pollDelay } from "@/lib/optimized-reads";
import { lazy, Suspense, useMemo } from "react";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { homeRadar } from "@/lib/home-lite";
const ReadingRhythm = lazy(()=>import("@/components/ReadingRhythm").then(m=>({default:m.ReadingRhythm})));
import { useHomeTools } from "@/components/home/useHomeTools";
import { readLocalCheckpoint } from "@/lib/reader-progress";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Trophy } from "lucide-react";

import { HomeScreen, type HomeResume, type HomeRelease, type HomeState } from "@/components/home/HomeScreen";
import { AwardsRibbon } from "@/components/awards/AwardsEntry";
const DragonSequenceWidget = lazy(()=>import("@/components/DragonSequenceWidget").then(m=>({default:m.DragonSequenceWidget})));
const InstallAppCard = lazy(()=>import("@/components/InstallAppCard").then(m=>({default:m.InstallAppCard})));
const FactionHomeCard = lazy(()=>import("@/components/FactionHomeCard").then(m=>({default:m.FactionHomeCard})));
import { fetchCatalog, fetchFavorites, fetchHistory, fetchLatestUpdates } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { useProfile, useSession } from "@/hooks/useAuth";
import { levelProgress } from "@/lib/types";
import { useLibrary } from "@/lib/library-api";
import { libraryProgress, libraryStatus } from "@/lib/library";
import { buildTaste, EMPTY_PREFERENCES, hiddenDiscoveries, historyMangaIds, makeResumeItems, matchingGenres, rankRecommendations } from "@/lib/recommendations";
import { useRecommendationSignals } from "@/lib/recommendation-api";
import { radarKey } from "@/lib/radar-api";
import { brazilDay, monthOf } from "@/lib/radar";

export const Route = createFileRoute("/_authenticated/inicio")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Início — Eternal Reading" },
    { name: "description", content: "Continue suas leituras, descubra novas obras e acompanhe as atualizações da Eternal Reading." },
    { property: "og:title", content: "Início — Eternal Reading" },
    { property: "og:description", content: "Sua central personalizada de leitura na comunidade Eternal." },
  ] }),
  component: HomePage,
});
const status = (pending: boolean, error: boolean): HomeState => error ? "error" : pending ? "loading" : "ready";

function HomePage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const tools = useHomeTools(user?.id);
  const catalog = useQuery({ queryKey: ["catalog", "home-v5",user?.id], queryFn: () => fetchCatalog({ sort: "updated" },true), enabled: !!user, staleTime: 60_000 });
  const library = useLibrary(user?.id);
  const resumeReady = library.data?.resume_version === 6;
  // Only pre-0123 databases or a failed shelf need the joined history request.
  const needsHistory = !resumeReady && (library.isSuccess || library.isError);
  const history = useQuery({ queryKey: ["history", user?.id,"home-v5"], enabled: !!user && needsHistory,
    queryFn: () => fetchHistory(user!.id,true), staleTime: 60_000 });
  const favorites = useQuery({ queryKey: ["favorites", user?.id], enabled: !!user && library.isError && !library.data, queryFn: () => fetchFavorites(user!.id) });
  const { publishedChapters, preferences, feedback } = useRecommendationSignals(user?.id, tools.overviewQuery);
  const news=useNearViewport<HTMLDivElement>("650px");
  const readyForNews=!!user && news.near && !tools.layout.hidden.includes("news");
  const month = monthOf(brazilDay());
  const radar = useQuery({
    queryKey: [...radarKey(user?.id), "home-v5",month,!!tools.overview?.trending],
    enabled: readyForNews && !tools.overviewQuery.isPending, queryFn: ({ signal }) => snapshot(request => homeRadar(month,request,!!tools.overview?.trending), signal), staleTime: 60_000, refetchInterval: q => pollDelay(120_000, q.state.status === "error" ? 1 : 0), ...recoverRead,
  });
  const updates = useQuery({ queryKey: ["updates", "home", 8], enabled: readyForNews, queryFn: () => fetchLatestUpdates(8), staleTime: 30_000 });

  const mangas = useMemo(() => catalog.data ?? [], [catalog.data]);
  const byId = useMemo(() => new Map(mangas.map((m) => [m.id, m])), [mangas]);
  const available = publishedChapters.data;
  const readable = useMemo(() => available ? mangas.filter((m) => available.has(m.id)) : [], [available, mangas]);
  const works = useMemo(() => library.data?.works ?? [], [library.data]);
  const recentIds = useMemo(() => resumeReady
    ? works.filter(row => row.last_read_at)
        .sort((a, b) => Date.parse(b.last_read_at!) - Date.parse(a.last_read_at!))
        .map(row => row.manga_id)
    : historyMangaIds(history.data ?? []), [resumeReady, works, history.data]);
  const base = preferences.data ?? EMPTY_PREFERENCES;
  const pref = useMemo(() => ({ ...base, genre_slugs: [...new Set([...base.genre_slugs,...tools.layout.genres])] }), [base, tools.layout.genres]);
  const taste = useMemo(() => buildTaste({ catalog: mangas, favoriteIds: (favorites.data ?? []).map((m) => m.id),
    historyIds: recentIds, preferences: pref, feedback: feedback.data ?? [], library: works }),
    [mangas, favorites.data, recentIds, pref, feedback.data, works]);
  const signalsReady = preferences.isSuccess && feedback.isSuccess && (library.isSuccess || (library.isError && favorites.isSuccess)) && (resumeReady || !history.isPending);
  const recommendations = useMemo(() => signalsReady && available ? rankRecommendations(mangas, available, taste, pref) : [],
    [signalsReady, mangas, available, taste, pref]);
  const personalized = taste.topGenres.length > 0;
  const matching = recommendations.filter((item) => matchingGenres(item.manga, taste).length > 0);
  const heroChoice = readable.find((m) => m.featured) ?? matching[0]?.manga ?? readable[0];
  const hero = heroChoice ?? mangas.find((m) => m.featured) ?? mangas[0];
  const heroPersonal = !!heroChoice && !heroChoice.featured && heroChoice.id === matching[0]?.manga.id;
  const excluded = new Set(hero ? [hero.id] : []);
  const recommended = (matching.length ? matching : recommendations).filter((item) => !excluded.has(item.manga.id)).slice(0, 4);
  recommended.forEach(({ manga }) => excluded.add(manga.id));
  const discoveries = hiddenDiscoveries(recommendations, excluded, 4);
  const resumes = makeResumeItems(mangas, works, available).filter(({manga})=>!tools.layout.dismissed.includes(manga.id)).slice(0, 4);
  const planned = works.flatMap((row) => {
    const manga = byId.get(row.manga_id);
    if (!manga || !available?.has(manga.id) || libraryStatus(row, manga) !== "planned" || row.last_read_at || row.completed_chapters) return [];
    return [manga];
  }).slice(0, 4);
  const trending = (tools.overview?.trending ?? radar.data?.trending ?? []).flatMap((row) => {
    const manga = byId.get(row.manga_id); return manga ? [{ manga, reads: row.reads }] : [];
  }).slice(0, 6);
  const followedUpdates = radar.data?.releases ?? [];
  const popular = [...readable].sort((a, b) => b.views - a.views || a.id.localeCompare(b.id)).slice(0, 4);
  const progress = profile ? levelProgress(profile.xp, profile.level) : null;
  // fetchLatestUpdates already filters by publication time on the server.
  const latest = (updates.data ?? []).filter((u) => u.manga).slice(0, 4);
  const displayName = profile?.display_name ?? profile?.username ?? "leitor";

  const resumeItems: HomeResume[] = resumes.map(({ manga, row, partial }) => ({ key: manga.id, manga, row, chapterNumber: row.last_chapter_number, chapterProgress: row.last_progress, partial }));
  if (needsHistory && library.isError && resumeItems.length === 0) {
    for (const h of history.data ?? []) {
      const manga = h.manga as { slug: string; title: string; cover_url: string | null } | null;
      const chapter = h.chapter as { number: number } | null;
      if (!manga || tools.layout.dismissed.includes(manga.slug) || resumeItems.some(item => item.manga.slug === manga.slug)) continue;
      resumeItems.push({ key: manga.slug, manga, row: null, chapterNumber: chapter ? Number(chapter.number) : null, chapterProgress: h.progress, partial: !!chapter && h.progress < 100 });
      if (resumeItems.length >= 4) break;
    }
  }
  for (const entry of resumeItems) {
    const stats = tools.overview?.works[entry.key];
    entry.fresh = entry.row?.fresh_chapters ?? stats?.fresh ?? 0;
    const next = resumeReady ? entry.row?.next_chapter_number : stats?.next;
    if (!entry.partial && next != null) entry.next = next;
    if (!entry.partial || !user) continue;
    const old = needsHistory ? history.data?.find(h => h.manga && "slug" in h.manga &&
      h.manga.slug === entry.manga.slug && Number(h.chapter?.number) === entry.chapterNumber) : null;
    const chapterId = entry.row?.last_chapter_id ?? old?.chapter?.id;
    const saved = entry.row?.last_read_at ?? old?.read_at;
    const point = chapterId ? readLocalCheckpoint(user.id, chapterId) : null;
    if (saved && point?.pageNumber && point.savedAt >= Date.parse(saved) && point.progress < 100)
      entry.page = point.pageNumber;
  }
  const favoriteIds = new Set([...works.filter(w=>w.favorite).map(w=>w.manga_id),...(library.isSuccess?[]:favorites.data??[]).map(m=>m.id)]);
  const latestItems: HomeRelease[] = latest.flatMap(u => u.manga ? [{ id: u.id, manga: u.manga, number: Number(u.number), publishedAt: u.published_at, direct: false }] : []);
  const followedItems: HomeRelease[] = followedUpdates.map(u => ({ id: u.id, manga: { slug: u.slug, title: u.title, cover_url: u.cover_url }, number: u.number, publishedAt: u.published_at, direct: true }));
  const recommendationError = catalog.isError || publishedChapters.isError || preferences.isError || feedback.isError || (library.isError && favorites.isError);
  const recommendationState = status(!signalsReady || publishedChapters.isPending || catalog.isPending, recommendationError);
  const retryRecommendations = () => { void catalog.refetch(); void publishedChapters.refetch(); void preferences.refetch(); void feedback.refetch(); void library.refetch(); if (needsHistory) void history.refetch(); if (library.isError) void favorites.refetch(); };
  const trendItems = trending.length ? trending.map(({ manga, reads }) => ({ manga, metric: formatNumber(reads) + " leituras validadas em 7 dias" })) : popular.map(manga => ({ manga, metric: formatNumber(manga.views) + " visualizações" }));
  return (
    <HomeScreen
      key={user?.id ?? "loading"}
      newsRef={news.ref}
      displayName={displayName}
      rhythm={user && !tools.layout.hidden.includes("discover") && (
        <Suspense fallback={null}><ReadingRhythm uid={user.id} overview={tools.overview}
          works={[...planned, ...recommendations.slice(0, 12).map(item => item.manga)]
            .filter((m, i, all) => all.findIndex(other => other.id === m.id) === i && !tools.layout.dismissed.includes(m.id))} /></Suspense>
      )}
      tools={{...tools, catalog:readable, last:byId.get(recentIds[0]??""),
        omit:[...excluded,...discoveries.map(c=>c.manga.id),...planned.map(m=>m.id),...resumeItems.map(r=>r.key)],
        favorites:favoriteIds,busy:tools.favorite.isPending||(!library.isSuccess&&!favorites.isSuccess),
        favorite:id=>tools.favorite.mutate({id,on:favoriteIds.has(id)})}}
      hero={hero}
      picks={[...readable.filter((m) => m.featured), ...recommended.map((r) => r.manga), ...popular]
        .filter(
          (m, i, arr) => m.id !== hero?.id && arr.findIndex((other) => other.id === m.id) === i,
        )
        .slice(0, 3)}
      awards={<AwardsRibbon uid={user?.id} />}
      heroLabel={
        heroPersonal
          ? "Escolhido para você"
          : hero?.featured
            ? "Destaque da equipe"
            : "Conheça uma história"
      }
      heroReadable={hero && available ? available.has(hero.id) : undefined}
      catalogState={status(catalog.isPending, catalog.isError)}
      retryCatalog={() => void catalog.refetch()}
      resumes={{
        items: resumeItems,
        state: status(
          library.isPending ||
            (catalog.isPending && !catalog.data) ||
            (needsHistory && library.isError && history.isPending),
          (needsHistory && library.isError && !history.data && history.isError) ||
            (catalog.isError && !catalog.data),
        ),
        retry: () => {
          void library.refetch();
          if (needsHistory) void history.refetch();
          void catalog.refetch();
        },
      }}
      latest={{
        items: latestItems,
        state: status(updates.isPending, updates.isError),
        retry: () => void updates.refetch(),
      }}
      followed={{
        items: followedItems,
        state: status(radar.isPending, radar.isError),
        retry: () => void radar.refetch(),
      }}
      trends={{
        items: trendItems,
        state: status(
          catalog.isPending || publishedChapters.isPending || radar.isPending,
          catalog.isError || publishedChapters.isError,
        ),
        retry: () => {
          void catalog.refetch();
          void publishedChapters.refetch();
          void radar.refetch();
        },
      }}
      trendTitle={trending.length ? "Em alta na semana" : "Mais vistas do catálogo"}
      recommendations={{
        items: recommended,
        state: recommendationState,
        retry: retryRecommendations,
      }}
      planned={{
        items: planned,
        state: status(
          library.isPending || catalog.isPending || publishedChapters.isPending,
          library.isError || catalog.isError || publishedChapters.isError,
        ),
        retry: retryRecommendations,
      }}
      discoveries={{ items: discoveries, state: recommendationState, retry: retryRecommendations }}
      tasteGenres={personalized && matching.length ? taste.topGenres.map((g) => g.name) : []}
      journey={
        <>
          <div className="mb-5 grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl bg-card p-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <BookOpen className="h-4 w-4" aria-hidden /> Sua biblioteca
              </div>
              <p className="mt-2 text-xl font-bold">
                {library.isSuccess
                  ? works
                      .reduce((sum, row) => sum + libraryProgress(row).completed, 0)
                      .toLocaleString("pt-BR") + " capítulos"
                  : "Suas leituras"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {library.isSuccess
                  ? "Validados nas obras da biblioteca"
                  : "Acompanhe suas leituras e coleções"}
              </p>
              <Link
                to="/favoritos"
                className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-foreground hover:underline"
              >
                Minha biblioteca <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <div className="min-w-0 rounded-xl bg-card p-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Trophy className="h-4 w-4" aria-hidden /> Nível de leitor
              </div>
              <p className="mt-2 text-xl font-bold">Nv. {profile?.level ?? "—"}</p>
              {profile && progress && (
                <>
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-background"
                    role="progressbar"
                    aria-label="XP até o próximo nível"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress.pct)}
                  >
                    <div
                      className="eternal-home-progress h-full"
                      style={{ width: progress.pct + "%" }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {profile.xp.toLocaleString("pt-BR")} XP · faltam{" "}
                    {Math.max(0, progress.next - profile.xp).toLocaleString("pt-BR")} XP
                  </p>
                </>
              )}
              <Link
                to="/conquistas"
                className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-foreground hover:underline"
              >
                Missões do Sistema <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
          <Suspense fallback={null}>
          <FactionHomeCard userId={user?.id} />
          <DragonSequenceWidget compact />
          <InstallAppCard />
          </Suspense>
        </>
      }
    />
  );
}
