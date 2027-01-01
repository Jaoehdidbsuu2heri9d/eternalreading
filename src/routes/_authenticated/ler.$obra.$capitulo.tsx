import { readingRefresh } from "@/lib/reading-refresh";
import {ReaderTools,useReaderTools,ContinueReading} from "@/components/ReaderTools";
import { holdUpdate } from "@/lib/silent-update";
import { Nights } from "@/components/life/Nights";
import { ReadingGoal } from "@/components/ReadingRhythm";
import { signal, useReadingPulse } from "@/lib/reader-health";
import { useDomain } from "@/lib/media";
import { ReadTogether } from "@/components/social/ReadTogether";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, CloudOff, Expand, List, Loader2, Maximize, Minimize, RefreshCw, Settings2, WifiOff } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { Badge } from "@/components/common/EBadge";
import { Comments } from "@/components/social/Comments";
import { fetchChapterPages, fetchChapters, fetchMangaBySlug, fetchReadingCheckpoint, saveProgress } from "@/lib/api";
import { DivineSignal } from "@/components/divinity/World";
import type { Signal } from "@/components/divinity/data";
import { AnomalyImpact, type AnomalyHit } from "@/components/EternalAnomaly";
import { EventReadReward } from "@/components/loot/EventChestPanel";
import { useReaderOptions } from "@/hooks/use-reader-options";
import { MarathonNext, ReaderSwitches } from "@/components/ReaderSession";
import { ReaderImage } from "@/components/ReaderImage";
import { usePerformance } from "@/components/PerformanceProvider";
import { checkpointDue, pendingAnchor, atChapterEnd, samePosition, chooseResume, clamp, locatePage, percentFromPosition, readLocalCheckpoint, writeLocalCheckpoint, type CloudCheckpoint, type ReadingCheckpoint } from "@/lib/reader-progress";
import { isAdultRating, type Chapter, type Manga } from "@/lib/types";
import { formatChapterNumber } from "@/lib/format";
import { useSession } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/ler/$obra/$capitulo")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Leitor — Eternal" },
      { name: "description", content: "Leitura vertical, sem anúncios, com progresso salvo." },
      { property: "og:title", content: "Leitor — Eternal" },
      { property: "og:description", content: "Leia capítulos na Eternal." },
    ],
  }),
  component: ReaderPage,
});

type Page = Awaited<ReturnType<typeof fetchChapterPages>>[number];

function ReaderPage() {
  const { obra, capitulo } = Route.useParams();
  const { user, loading } = useSession();
  const [confirmedWork, setConfirmedWork] = useState<string | null>(null);
  const manga = useQuery({ queryKey: ["manga", obra], queryFn: () => fetchMangaBySlug(obra) });
  const workKey = user && manga.data ? `${user.id}:${manga.data.id}` : null;
  const needsConfirmation =
    isAdultRating(manga.data?.age_rating) && (!workKey || confirmedWork !== workKey);
  const chapters = useQuery({
    queryKey: ["chapters", manga.data?.id], enabled: !!manga.data,
    queryFn: () => fetchChapters(manga.data!.id),
  });
  const list = [...(chapters.data ?? [])].sort((a, b) => a.number - b.number);
  const chapter = list.find((item) => item.number === Number(capitulo));
  const pages = useQuery({
    queryKey: ["pages", chapter?.id],
    enabled: !!chapter && !needsConfirmation,
    queryFn: () => fetchChapterPages(chapter!.id), staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
  const checkpoint = useQuery({
    queryKey: ["reader-checkpoint", user?.id, manga.data?.id, chapter?.id],
    enabled: !!user && !!manga.data && !!chapter && !needsConfirmation,
    queryFn: () => fetchReadingCheckpoint(user!.id, manga.data!.id, chapter!.id),
    retry: 1, networkMode: "always", refetchOnWindowFocus: false,
  });

  const refetchPages = pages.refetch;
  const refreshPage = useCallback(async (pageId: string) => {
    const result = await refetchPages({ cancelRefetch: false });
    if (result.error) throw result.error;
    const page = result.data?.find((item) => item.id === pageId);
    if (!page) throw new Error("Página indisponível.");
    return page.image_url;
  }, [refetchPages]);

  if (needsConfirmation && workKey && chapter && manga.data) {
    return (
      <main className="grid min-h-dvh place-items-center px-4 py-8" aria-labelledby="adult-notice">
        <section className="w-full min-w-0 max-w-md rounded-2xl border border-border bg-card p-6 text-center sm:p-8">
          <Badge tone="danger" className="rounded-xl px-4 py-3 text-2xl">
            18+
          </Badge>
          <h1 id="adult-notice" className="mt-4 text-xl font-bold">
            Conteúdo adulto
          </h1>
          <p className="mt-2 break-words text-sm leading-relaxed text-muted-foreground">
            <strong className="text-foreground">{manga.data.title}</strong> contém material
            destinado a pessoas com 18 anos ou mais.
          </p>
          <Button type="button" className="mt-6 w-full" onClick={() => setConfirmedWork(workKey)}>
            Tenho 18 anos ou mais
          </Button>
          <Link
            to="/explorar"
            replace
            className="mt-2 flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
            Voltar ao catálogo
          </Link>
        </section>
      </main>
    );
  }
  const error = (manga.isError && !manga.data) || (chapters.isError && !chapters.data) || (pages.isError && !pages.data);
  const missing = (manga.isSuccess && !manga.data) || (chapters.isSuccess && !chapter);
  if (error || missing || (pages.isSuccess && !pages.data.length)) {
    return <main className="mx-auto max-w-lg px-5 py-16 text-center">
      <p role="alert" className="text-lg font-bold">{error ? "Não foi possível carregar o capítulo." : missing ? "Capítulo não encontrado." : "Este capítulo ainda não tem páginas."}</p>
      <p className="mt-2 text-sm text-muted-foreground">Você pode voltar à obra ou tentar novamente.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Link to="/obra/$slug" params={{ slug: obra }} className="inline-flex min-h-11 items-center rounded-xl border border-border px-4">Voltar à obra</Link>
        {error && <Button onClick={() => { if (manga.isError) void manga.refetch(); else if (chapters.isError) void chapters.refetch(); else void pages.refetch(); }}>Tentar novamente</Button>}
      </div>
    </main>;
  }
  if (
    loading ||
    !user ||
    !manga.data ||
    !chapter ||
    needsConfirmation ||
    !pages.data ||
    checkpoint.isPending
  ) {
    return <main role="status" className="grid min-h-[65dvh] place-items-center text-sm text-muted-foreground"><span className="flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Preparando leitura...</span></main>;
  }

  return <ChapterReader key={user.id + ":" + chapter.id} user={{ id: user.id }} manga={manga.data} chapter={chapter}
    chapters={list} pages={pages.data} cloudCheckpoint={checkpoint.data ?? null} checkpointUnavailable={checkpoint.isError}
    refreshPage={refreshPage} />;
}

/** One session per user/chapter. Query refetches do not reset reading sessions. */
function ChapterReader({ user, manga, chapter, chapters, pages, cloudCheckpoint, checkpointUnavailable, refreshPage }: {
  user: { id: string }; manga: Manga; chapter: Chapter; chapters: Chapter[]; pages: Page[];
  cloudCheckpoint: CloudCheckpoint | null; checkpointUnavailable: boolean;
  refreshPage: (id: string) => Promise<string>;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { mode, device, reducedMotion, ready: performanceReady } = usePerformance();
  const {quiet, marathon, economy} = useReaderOptions();
  const contentRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const controls = useRef<{ retry: () => void; flush: () => void; finish: () => void; jump: (index: number) => void } | null>(null);
  useReadingPulse(chapter.id);
  const [{resume, retryPoint}] = useState(() => {
    const ids = pages.map(page => page.id);
    const point = readLocalCheckpoint(user.id, chapter.id);
    return {resume: chooseResume(ids, point, cloudCheckpoint),
      retryPoint: pendingAnchor(point, cloudCheckpoint, chapter.id, ids, Date.now())};
  });
  const [readingProgress, setReadingProgress] = useState(() => percentFromPosition(resume, pages.length));
  const [activePage, setActivePage] = useState(resume.index);
  const [lootDrop, setLootDrop] = useState<{ name: string; rarity: string } | null>(null);
  const [confirmation, setConfirmation] = useState<"idle" | "checking" | "confirmed" | "retry">("idle");
  const [bonus, setBonus] = useState<{ xp: number; coins: number; tier: number; evolved: boolean } | null>(null);
  const [divineSignal,setDivineSignal] = useState<Signal|null>(null);
  const [hit, setHit] = useState<AnomalyHit | null>(null);
  const [newRead, setNewRead] = useState(false);
  const [canFinish, setCanFinish] = useState(false);
  const [sync, setSync] = useState<"idle" | "saving" | "saved" | "local" | "error">(checkpointUnavailable ? "local" : "idle");
  const domain = useDomain(user.id);
  const [focusMode, setFocusMode] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [nightPanel,setNightPanel]=useState<HTMLDivElement|null>(null);
  const [settings, setSettings] = useState(false);
  const [width, setWidth] = useState<"compact" | "normal" | "wide">(() => {
    try {
      const saved = window.localStorage.getItem("eternal-reader-width");
      return saved === "compact" || saved === "wide" ? saved : "normal";
    } catch { return "normal"; }
  });
  const xpGiven = useRef(false);
  const idx = chapters.findIndex((item) => item.id === chapter.id);
  const prev = chapters[idx - 1];
  const next = chapters[idx + 1];
  const tools=useReaderTools(user.id,chapter.id,pages,contentRef,settings,economy,activePage,next,marathon);
  const autoReading = useRef(false);
  useEffect(() => { autoReading.current = tools.running; }, [tools.running]);
  const {continuous}=tools;
  const [openedAt] = useState(() => Date.now());
  const flushProgress = useCallback(() => controls.current?.flush(), []);

  useEffect(() => {
    const listener = () => setFullScreen(document.fullscreenElement === document.documentElement);
    document.addEventListener("fullscreenchange", listener);
    return () => {
      document.removeEventListener("fullscreenchange", listener);
      if (document.fullscreenElement === document.documentElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else setFocusMode((value) => !value);
    } catch { setFocusMode((value) => !value); }
  }

  function changeWidth(value: typeof width) {
    setWidth(value);
    try { window.localStorage.setItem("eternal-reader-width", value); } catch { /* preference is optional */ }
  }

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const elements = Array.from(content.querySelectorAll<HTMLElement>("[data-reader-page]"));
    if (!elements.length) return;
    const chapterId = chapter.id;
    let disposed = false;
    let opened = false;
    let opening: Promise<boolean> | null = null;
    let reachedEnd = false;
    let inFlight = false;
    let attempts = 0;
    let retryHandle: number | undefined;
    let frame = 0;
    let interacted = false;
    let restoring = resume.index > 0 || resume.offset > 0;
    let pending: ReadingCheckpoint | null = retryPoint;
    let savedLocally = !!retryPoint;
    let unsaved: ReturnType<typeof holdUpdate> | undefined;
    let lastPoint: ReadingCheckpoint | null = null;
    let lastWrite = 0;
    let writes = 0;
    let confirmed: ReadingCheckpoint | null = null;
    let failures = 0;
    let retryAfter = 0;

    const viewTop = () => Math.max(0, headerRef.current?.getBoundingClientRect().bottom ?? 0);
    // Avoid decoding intermediate pages as their measured heights change during a jump.
    const restore = () => {
      if (!restoring || interacted || disposed) return;
      const target = elements[resume.index];
      if (!target) return;
      const rect = target.getBoundingClientRect();
      window.scrollTo({ top: Math.max(0, window.scrollY + rect.top + rect.height * resume.offset - viewTop()), behavior: "instant" });
    };
    if (restoring) restore(); else window.scrollTo({ top: 0, behavior: "instant" });

    const remember = (point: ReadingCheckpoint) => {
      lastPoint = point;
      pending = point;
      savedLocally = writeLocalCheckpoint(user.id, chapterId, point);
      if (!savedLocally) unsaved ??= holdUpdate();
      else { unsaved?.(); unsaved = undefined; }
      if (!disposed && !navigator.onLine) setSync(savedLocally ? "local" : "error");
    };

    const flush = (force = false) => {
      if (!pending || (!force && (writes || Date.now() < retryAfter))) return;
      if (!writes && samePosition(confirmed, pending)) {
        pending = null;
        unsaved?.(); unsaved = undefined;
        if (!disposed) setSync("saved");
        return;
      }
      if (!navigator.onLine) { if (!disposed) setSync(savedLocally ? "local" : "error"); return; }
      const point = pending;
      pending = null;
      const release = holdUpdate();
      writes++;
      lastWrite = Date.now();
      if (!disposed) setSync("saving");
      void saveProgress(user.id, manga.id, chapterId, point.progress, new Date(point.savedAt).toISOString(), point)
        .then(() => {
          confirmed = point;
          if (point === lastPoint) { unsaved?.(); unsaved = undefined; }
          failures = retryAfter = 0;
          void queryClient.invalidateQueries({ queryKey: ["history", user.id], refetchType: disposed ? "active" : "none" });
          void queryClient.invalidateQueries({ queryKey: ["home-overview", user.id], refetchType: "none" });
          void queryClient.invalidateQueries({ queryKey: ["work-reading-history", user.id, manga.id], refetchType: disposed ? "active" : "none" });
          void queryClient.invalidateQueries({ queryKey: ["library", user.id], refetchType: disposed ? "active" : "none" });
          void queryClient.invalidateQueries({ queryKey: ["reader-checkpoint", user.id, manga.id], refetchType: "none" });
          if (!disposed && !pending && writes === 1) setSync("saved");
        })
        .catch((error: unknown) => {
          confirmed = null;
          retryAfter = Date.now() + Math.min(30000, 3000 * 2 ** Math.min(failures++, 4));
          if (writes > 1) return;
          signal("sync", chapter.id);
          console.warn("Falha ao sincronizar progresso:", error);
          if ((!lastPoint || lastPoint.savedAt <= point.savedAt) && (!pending || pending.savedAt < point.savedAt)) pending = point;
          if (!disposed) setSync(savedLocally ? "local" : "error");
        }).finally(() => { writes--; release(); });
    };

    const openSession = (): Promise<boolean> => {
      if (opened) return Promise.resolve(true);
      if (opening) return opening;
      opening = (async () => {
        try {
          const { data, error } = await supabase.rpc("record_chapter_open", { p_chapter: chapterId });
          opened = !!data && !error;
          if (error) console.warn("Falha ao iniciar leitura:", error);
          return opened;
        } catch (error) {
          console.warn("Falha ao iniciar leitura:", error);
          return false;
        }
      })().finally(() => { opening = null; });
      return opening;
    };

    const retryLater = () => {
      if (disposed || xpGiven.current) return;
      if (navigator.onLine && ++attempts < 6) {
        window.clearTimeout(retryHandle);
        retryHandle = window.setTimeout(() => { void confirmRead(); }, 2500);
      } else setConfirmation("retry");
    };

    const confirmRead = async () => {
      if (!reachedEnd || xpGiven.current || disposed || inFlight) return;
      if (!navigator.onLine) { setConfirmation("retry"); return; }
      inFlight = true;
      setConfirmation("checking");
      if (!(await openSession()) || disposed) { inFlight = false; retryLater(); return; }
      const readRpc = supabase.rpc.bind(supabase) as unknown as (
        name: string, args: { p_chapter: string },
      ) => Promise<{
        data: { valid: boolean; chapter_added?: boolean; anomaly_hit?: AnomalyHit; divinity?: Signal; pact_sign?: import("@/components/DivinePacts").PactSign; system_omen?: string; reading_drop?: import("@/components/ReadingDropDialog").ReadingDrop; class_bonus?: NonNullable<typeof bonus>; awakening?: string; awakenings?: string[]; loot_drop: { name: string; rarity: string } | null } | null;
        error: { message: string; code?: string } | null;
      }>;
      const release = holdUpdate();
      try {
        let { data, error } = await readRpc("record_chapter_read_with_rewards", { p_chapter: chapterId });
        const newRpcUnavailable = error?.code === "PGRST202"
          || (!!error && /could not find the function|function.*not found|schema cache/i.test(error.message));
        if (newRpcUnavailable) {
          const legacy = await supabase.rpc("record_chapter_read", { p_chapter: chapterId });
          error = legacy.error;
          data = legacy.data ? { valid: true, loot_drop: null } : null;
        }
        if (data?.valid && !error) {
          xpGiven.current = true;
          const refresh = readingRefresh(queryClient);
          if (data.class_bonus) {
            for (const key of ["class-progress", "wallet", "coin-history", "xp-history"]) {
              refresh.invalidateQueries({ queryKey: [key, user.id] });
            }
            if (data.class_bonus.evolved) refresh.invalidateQueries({ queryKey: ["class-badges"] });
          }
          refresh.invalidateQueries({ queryKey: ["catalog"] });
          refresh.invalidateQueries({ queryKey: ["manga"] });
          if (data.chapter_added) refresh.invalidateQueries({ queryKey: ["reading-goal", user.id] });
          refresh.invalidateQueries({ queryKey: ["dragon-sequence-stats", user.id] });
          refresh.invalidateQueries({ queryKey: ["profile-stats", user.id] });
          refresh.invalidateQueries({ queryKey: ["reading-leaderboard"] });
          refresh.invalidateQueries({ queryKey: ["eternal-my-faction", user.id] });
          refresh.invalidateQueries({ queryKey: ["eternal-faction-overview"] });
          refresh.invalidateQueries({ queryKey: ["eternal-factions-v2"] });
          refresh.invalidateQueries({ queryKey: ["guild-center"] });
          refresh.invalidateQueries({ queryKey: ["guild-war"] });
          refresh.invalidateQueries({ queryKey: ["eternal-faction-top-members"] });
          refresh.invalidateQueries({ queryKey: ["profile-faction", user.id] });
          refresh.invalidateQueries({ queryKey: ["faction-mission-dashboard"] });
          refresh.invalidateQueries({ queryKey: ["faction-my-season-rank"] });
          refresh.invalidateQueries({ queryKey: ["faction-season-scores"] });
          refresh.invalidateQueries({ queryKey: ["faction-season-members-counts"] });
          refresh.invalidateQueries({ queryKey: ["profile", user.id] });
          refresh.invalidateQueries({ queryKey: ["profile-public-stats", user.id] });
          refresh.invalidateQueries({ queryKey: ["achievements", user.id] });
          refresh.invalidateQueries({ queryKey: ["achievement-reward-totals", user.id] });
          refresh.invalidateQueries({ queryKey: ["profile-achievements", user.id] });
          refresh.invalidateQueries({ queryKey: ["chapter-reads", user.id, manga.id] });
          refresh.invalidateQueries({ queryKey: ["atelier", user.id] });
          refresh.invalidateQueries({ queryKey: ["work-frame", user.id, manga.id] });
          refresh.invalidateQueries({ queryKey: ["equipped", user.id] });
          refresh.invalidateQueries({ queryKey: ["radar", user.id] });
          refresh.invalidateQueries({ queryKey: ["library", user.id] });
          refresh.invalidateQueries({ queryKey: ["notifications", user.id] });
          if (data.chapter_added)
            refresh.invalidateQueries({ queryKey: ["season-pass", user.id] });
          refresh.invalidateQueries({ queryKey: ["event-chest", user.id] });
          if (data.loot_drop || data.chapter_added)
            refresh.invalidateQueries({ queryKey: ["loot-center", user.id] });
          if (data.chapter_added) {
            refresh.invalidateQueries({ queryKey: ["system-v2", user.id] });
            refresh.invalidateQueries({ queryKey: ["rpg", user.id] });
          }
          void refresh.flush();
          if (data.chapter_added) {
            if (data.divinity) {
              if (!disposed) setDivineSignal(data.divinity);
              const letter = data.divinity.living?.creator;
              if (letter) {
                void queryClient.invalidateQueries({queryKey:["creator",user.id],refetchType:"none"});
                if (!disposed) window.dispatchEvent(new CustomEvent("eternal:awakening", { detail: { userId: user.id, creator: letter } }));
              }
              void queryClient.invalidateQueries({queryKey:["divinity",user.id],refetchType:"none"});
              void queryClient.invalidateQueries({queryKey:["divine-marks"],refetchType:"none"});
            }
            if (data.anomaly_hit) {
              if (!disposed) setHit(data.anomaly_hit);
              void queryClient.invalidateQueries({ queryKey: ["eternal-anomaly", user.id], refetchType: data.anomaly_hit.hp === 0 || data.anomaly_hit.spear ? "active" : "none" });
            }
            void queryClient.invalidateQueries({queryKey:["system-pacts",user.id], refetchType:"none"});
            if (!disposed && data.reading_drop) {
              window.dispatchEvent(new CustomEvent("eternal:awakening", { detail: { userId: user.id, drop: data.reading_drop } }));
            } else if (!disposed && data.system_omen) {
              window.dispatchEvent(new CustomEvent("eternal:awakening", { detail: { userId: user.id, omen: data.system_omen } }));
            }
            if (!disposed && data.divinity?.secret) {
              window.dispatchEvent(new CustomEvent("eternal:awakening", { detail: { userId: user.id, drop: data.divinity.secret } }));
            }
            if (!disposed && data.divinity?.encounter) {
              window.dispatchEvent(new CustomEvent("eternal:awakening", { detail: { userId: user.id, encounter: data.divinity.encounter } }));
            }
            if (!disposed && data.pact_sign) {
              window.dispatchEvent(new CustomEvent("eternal:awakening", {detail:{userId:user.id,pact:data.pact_sign}}));
            }
          }
          if (!disposed) {
            for (const code of data.awakenings ?? (data.awakening ? [data.awakening] : [])) {
              window.dispatchEvent(new CustomEvent("eternal:awakening", { detail: { userId: user.id, code } }));
            }
            setConfirmation("confirmed");
            setNewRead(data.chapter_added === true);
            setBonus(data.class_bonus ?? null);
            setReadingProgress(100);
            if (data.loot_drop) setLootDrop(data.loot_drop);
            const lastPage = elements[elements.length - 1]!;
            remember({ pageId: lastPage.dataset["readerPage"]!, offset: 1, progress: 100, savedAt: Date.now() });
            flush(true);
          }
        } else if (!disposed) {
          if (error) console.warn("Falha ao registrar leitura:", error);
          retryLater();
        }
      } catch (error) {
        console.warn("Falha ao registrar leitura:", error);
        retryLater();
      } finally { inFlight = false; release(); }
    };

    const measure = () => {
      frame = 0;
      if (disposed) return;
      if (autoReading.current) {
        restoring = false;
        interacted = false;
      }
      if (restoring && !interacted) restore();
      const top = viewTop();
      const index = locatePage(elements.length, (i) => elements[i]!.getBoundingClientRect().bottom, top);
      const element = elements[index]!;
      const rect = element.getBoundingClientRect();
      const offset = clamp((top - rect.top) / Math.max(1, rect.height), 0, 1);
      const lastPage = elements[elements.length - 1]!;
      const atEnd = atChapterEnd(lastPage.dataset["readerLoaded"] === "true", lastPage.getBoundingClientRect().bottom, window.innerHeight);
      setCanFinish(atEnd);
      setActivePage(index);
      if ((!interacted && !autoReading.current) || xpGiven.current) return;
      const percent = atEnd ? 99 : percentFromPosition({ index, offset }, elements.length);
      setReadingProgress(percent);
      const point = { pageNumber: index + 1, pageId: element.dataset["readerPage"]!, offset, progress: percent, savedAt: Date.now() };
      if (!lastPoint || point.pageId !== lastPoint.pageId || point.progress !== lastPoint.progress || Math.abs(point.offset - lastPoint.offset) >= 0.02) {
        remember(point);
      }
      if (pending && checkpointDue(Date.now(), lastWrite, pending.savedAt, savedLocally)) flush();
      // Auto-scroll saves the position. Only the reader can confirm completion.
      if (atEnd && interacted && !autoReading.current && !reachedEnd) {
        reachedEnd = true;
        void confirmRead();
      }
    };
    const schedule = () => { if (!frame && !disposed) frame = window.requestAnimationFrame(measure); };
    const engage = (event?: Event) => {
      if (event?.target instanceof Element && event.target.closest('[role="dialog"]')) return;
      interacted = true; restoring = false; schedule();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("input,textarea,select,button,[contenteditable=true]")) return;
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) engage(event);
    };
    const onOnline = () => { attempts = 0; retryAfter = 0; flush(); if (reachedEnd) void confirmRead(); };
    const onOffline = () => { if (pending) setSync(savedLocally ? "local" : "error"); };
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(true); };
    const onPageHide = () => flush(true);
    controls.current = {
      jump: (index) => {
        const target = elements[index];
        if (!target) return;
        flush(true);
        // Acompanhar a dupla não confirma uma leitura.
        restoring = false;
        interacted = false;
        window.scrollTo({ top: Math.max(0, window.scrollY + target.getBoundingClientRect().top - viewTop()), behavior: "instant" });
        schedule();
      },
      retry: () => { if (inFlight || xpGiven.current || !reachedEnd) return; attempts = 0; window.clearTimeout(retryHandle); opened = false; void confirmRead(); },
      flush: () => flush(true),
      finish: () => {
        const last = elements[elements.length - 1]!;
        if (!atChapterEnd(last.dataset["readerLoaded"] === "true", last.getBoundingClientRect().bottom, window.innerHeight)) return;
        interacted = true; restoring = false; reachedEnd = true; attempts = 0;
        void confirmRead();
      },
    };
    void openSession();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    observer?.observe(content);
    // Each page can change size independently as the protected image arrives.
    elements.forEach((element) => observer?.observe(element));
    // Loading can finish without changing dimensions (e.g. a matching placeholder).
    const imageObserver = new MutationObserver(schedule);
    imageObserver.observe(content, { subtree: true, attributes: true, attributeFilter: ["data-reader-loaded"] });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("wheel", engage, { passive: true });
    window.addEventListener("touchmove", engage, { passive: true });
    const onPointer = (event: PointerEvent) => { if (event.clientX >= document.documentElement.clientWidth) engage(); };
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibility);
    const timer = window.setInterval(() => { if (pending && checkpointDue(Date.now(), lastWrite, pending.savedAt, savedLocally)) flush(); }, 1000);
    schedule();
    return () => {
      // Local checkpoint is already written. Enqueue the last unsynced position before the next chapter.
      disposed = true;
      flush(true);
      controls.current = null;
      observer?.disconnect();
      imageObserver.disconnect();
      window.clearInterval(timer);
      window.clearTimeout(retryHandle);
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("wheel", engage);
      window.removeEventListener("touchmove", engage);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [user.id, manga.id, chapter.id, resume, retryPoint, queryClient, pages.length]);

  const nav = (
    <div className="grid grid-cols-2 gap-2">
      {prev ? <Link to="/ler/$obra/$capitulo" params={{ obra: manga.slug, capitulo: String(prev.number) }} onClick={() => controls.current?.flush()}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-secondary px-3 text-sm font-semibold"><ChevronLeft className="h-4 w-4" aria-hidden /> Anterior</Link> : <span />}
      {next ? <Link to="/ler/$obra/$capitulo" params={{ obra: manga.slug, capitulo: String(next.number) }} onClick={() => controls.current?.flush()}
        className="gradient-eternal inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold text-primary-foreground">Próximo <ChevronRight className="h-4 w-4" aria-hidden /></Link>
        : <Link to="/obra/$slug" params={{ slug: manga.slug }} onClick={() => controls.current?.flush()} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-secondary px-3 text-sm font-semibold">Voltar à obra</Link>}
    </div>
  );

  return (
    <div
      data-amoled={tools.amoled || undefined}
      data-domain={focusMode || tools.amoled ? undefined : domain}
      className="domain-reader min-h-screen bg-[#08080b] text-foreground"
    >
      {tools.running&&<Button variant="secondary" className="fixed bottom-6 right-4 z-50" onClick={()=>tools.play(false)}>Pausar rolagem</Button>}
      <Nights panel={nightPanel} />
      {!focusMode ? (
        <header ref={headerRef} className="sticky top-0 z-30 border-b border-white/10 bg-background/95 pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex max-w-5xl items-center gap-2 px-3 py-2.5 sm:gap-3">
            <Link to="/obra/$slug" params={{ slug: manga.slug }} onClick={() => controls.current?.flush()} aria-label="Voltar à obra" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border hover:bg-secondary"><ArrowLeft className="h-5 w-5" /></Link>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{manga.title}</p>
              <p className="text-xs text-muted-foreground">Cap. {formatChapterNumber(chapter.number)} · {readingProgress}%</p>
              {(sync === "local" || sync === "error") && <span className="flex items-center gap-1 text-[10px] text-amber-300"><CloudOff className="h-3 w-3" aria-hidden />{sync === "local" ? "Sincronização pendente" : "Falha ao salvar"}</span>}
            </div>
            <ReadTogether me={user.id} chapter={chapter.id} activePage={activePage} onJump={(index) => controls.current?.jump(index)} />
            <Button type="button" size="icon" variant="ghost" className="h-11 w-11 shrink-0" aria-label="Modo imersivo" title="Modo imersivo" onClick={() => { setSettings(false); setFocusMode(true); }}><Expand className="h-5 w-5" /></Button>
            <Button type="button" size="icon" variant="ghost" className="h-11 w-11 shrink-0" aria-expanded={settings} aria-label="Configurações do leitor" onClick={() => setSettings((value) => !value)}><Settings2 className="h-5 w-5" /></Button>
          </div>
          <div className="h-0.5 bg-white/10" role="progressbar" aria-label="Progresso da leitura" aria-valuemin={0} aria-valuemax={100} aria-valuenow={readingProgress}>
            <div className="gradient-eternal h-full motion-safe:transition-[width] duration-150" style={{ width: readingProgress + "%" }} />
          </div>
          {settings && <div className="mx-auto max-h-[65dvh] max-w-5xl space-y-3 overflow-y-auto overscroll-contain border-t border-border p-3 sm:p-4">
            <ReaderSwitches />
            <ReaderTools tools={tools} pages={pages} num={chapter.number} slug={manga.slug} close={()=>setSettings(false)} jump={(index)=>controls.current?.jump(index)} />
            <div ref={setNightPanel}/>
            <label className="flex items-center gap-2 text-sm"><List className="h-4 w-4 shrink-0" aria-hidden /><span className="shrink-0">Capítulo</span>
              <select aria-label="Ir para capítulo" className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-input px-3" value={chapter.id} onChange={(event) => {
                const target = chapters.find((item) => item.id === event.target.value);
                if (target) { controls.current?.flush(); void navigate({ to: "/ler/$obra/$capitulo", params: { obra: manga.slug, capitulo: String(target.number) } }); }
              }}>{chapters.map((item) => <option key={item.id} value={item.id}>Capítulo {formatChapterNumber(item.number)}</option>)}</select>
            </label>
            <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-semibold text-muted-foreground">Largura</span>
              {(["compact", "normal", "wide"] as const).map((value) => <Button key={value} type="button" size="sm" variant={width === value ? "primary" : "secondary"} aria-pressed={width === value} onClick={() => changeWidth(value)}>{value === "compact" ? "Estreita" : value === "normal" ? "Padrão" : "Ampla"}</Button>)}
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={() => void toggleFullscreen()}>{fullScreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}{fullScreen ? "Sair da tela cheia" : "Tela cheia"}</Button>
          </div>}
        </header>
      ) : <button type="button" onClick={() => setFocusMode(false)} aria-label="Mostrar controles do leitor" className="fixed right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-40 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-black/85 px-3 text-xs font-semibold text-white"><Minimize className="h-4 w-4" /> {readingProgress}%</button>}

      {!quiet && lootDrop && (
        <div role="status" className="fixed bottom-5 right-4 z-40 w-[min(22rem,calc(100%-2rem))] rounded-2xl border border-amber-300/25 bg-[#17121f]/95 p-4 shadow-2xl">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-300/10 text-amber-200">🎁</span>
            <div className="min-w-0 flex-1"><p className="font-semibold text-white">Você encontrou um baú!</p><p className="text-sm text-white/60">{lootDrop.name}</p></div>
            <button type="button" aria-label="Fechar aviso" onClick={() => setLootDrop(null)} className="min-h-11 rounded-lg px-3 text-white/70">×</button>
          </div>
          <Link
            to="/loja"
            search={{ aba: "baus" }}
            className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-amber-200 hover:underline"
          >
            Ver meus baús e abrir →
          </Link>
        </div>
      )}
      <main className={`mx-auto w-full min-w-0 ${width === "compact" ? "max-w-xl" : width === "wide" ? "max-w-5xl" : "max-w-3xl"}`}>
        {!focusMode && (resume.index > 0 || resume.offset > 0) && <p className="border-b border-border bg-card p-2 text-center text-xs text-muted-foreground">Retomando sua leitura salva.</p>}
        <div ref={contentRef} className="flex flex-col" aria-label="Páginas do capítulo">
          {pages.map((page, index) => (
            <ReaderImage
              chapterId={chapter.id}
              light={mode === "light"}
              economy={economy}
              compact={tools.compact}
              key={page.id}
              page={page}
              compactMemory={tools.compact || economy || !performanceReady || mode !== "full" || device.mobile || pages.length > 24}
              eager={economy ? index === activePage : index >= activePage - 1 && index <= activePage + (mode === "light" ? 1 : 2)}
              refreshPage={refreshPage}
            />
          ))}
        </div>
        <div className="space-y-4 border-t border-white/10 bg-card p-4 pb-6 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Página {Math.min(activePage + 1, pages.length)} de {pages.length}</span>
            <span role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {sync === "saved" ? <><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Progresso sincronizado</> : sync === "saving" ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvando...</> : sync === "local" ? <><CloudOff className="h-3.5 w-3.5 text-amber-300" /> Sincronização pendente</> : sync === "error" ? <><WifiOff className="h-3.5 w-3.5 text-amber-300" /> Progresso não sincronizado</> : "Progresso automático"}
            </span>
          </div>
          {confirmation==="confirmed" && continuous && next && Date.parse(next.published_at)<=openedAt && (
            <ContinueReading uid={user.id} slug={manga.slug} current={chapter.id} next={next} flush={flushProgress}/>
          )}
          {confirmation === "confirmed" && !continuous && marathon && next && Date.parse(next.published_at) <= openedAt && (
            <MarathonNext uid={user.id} slug={manga.slug} current={chapter.id} next={next} flush={flushProgress} />
          )}
          <div data-chapter-confirmed={confirmation === "confirmed" || undefined} className="rounded-2xl border border-primary/20 bg-primary/5 p-4" aria-live="polite">
            {confirmation === "confirmed" ? (
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-bold">Leitura registrada!</p>
                  {!quiet && <p className="text-xs text-muted-foreground">
                    {newRead
                      ? "+10 XP · capítulo contabilizado no ranking."
                      : "Capítulo validado pelo servidor."}
                  </p>}
                  {!quiet && newRead && divineSignal && <DivineSignal signal={divineSignal} />}
                  {!quiet && newRead && hit && <AnomalyImpact hit={hit} />}
                  {!quiet && newRead && bonus && <p className={bonus.evolved&&performanceReady&&mode==="full"&&!reducedMotion?"pulse-prism pulse-burst relative mt-2 overflow-hidden rounded-xl border border-cyan-300/40 bg-cyan-500/10 p-3 text-sm font-bold text-cyan-200":"mt-1 text-xs font-semibold text-cyan-200"}>
                    {bonus.evolved && <span className="block uppercase tracking-widest">✦ Evolução de classe</span>}
                    {bonus.xp ? "Classe · +" + bonus.xp + " XP · +" + bonus.coins + " Eternal Coins" : "Missão atualizada · limite diário de bônus atingido"}
                    {bonus.evolved && (bonus.tier === 1 ? " · Escolha sua subclasse no RPG!" : " · Maestria máxima!")}
                  </p>}
                  {!quiet && newRead && (
                    <Link
                      to="/passe"
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-violet-300 hover:underline"
                    >
                      Ver passe de temporada →
                    </Link>
                  )}
                </div>
              </div>
            ) : confirmation === "checking" ? <p className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Confirmando leitura com o servidor...</p>
              : confirmation === "retry" ? <div><p className="text-sm text-amber-300">A leitura ainda não foi confirmada.</p><Button type="button" size="sm" variant="secondary" className="mt-2" onClick={() => controls.current?.retry()}><RefreshCw className="h-4 w-4" /> Tentar confirmar</Button></div>
              : <div><p className="text-sm font-semibold">Fim do capítulo</p><p className="mt-1 text-xs text-muted-foreground">A confirmação acontece ao chegar ao fim das páginas.</p>{canFinish && <Button type="button" size="sm" className="mt-3" onClick={() => controls.current?.finish()}>Confirmar leitura</Button>}</div>}
          </div>
          {confirmation === "confirmed" && (
            <div className="space-y-3 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 to-card p-4">
              {!quiet && <ReadingGoal uid={user.id} />}
              {next ? <div>
                <p className="text-xs font-semibold text-primary">A seguir · {chapters.length - idx - 1} {chapters.length - idx === 2 ? "capítulo disponível" : "capítulos disponíveis"}</p>
                <p className="mt-1 break-words font-bold">Capítulo {formatChapterNumber(next.number)}{next.title && " · " + next.title}</p>
              </div> : <div>
                <p className="font-bold">Você chegou ao último capítulo disponível!</p>
                <p className="mt-1 text-sm text-muted-foreground">Encontre sua próxima história</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {manga.genres?.slice(0, 3).map(g => <Link key={g.slug} to="/explorar" search={{ genero: g.slug }} onClick={() => controls.current?.flush()} className="inline-flex min-h-11 items-center rounded-xl bg-secondary px-3 text-sm font-semibold hover:text-primary">{g.name} →</Link>)}
                  <Link to="/inicio" onClick={() => controls.current?.flush()} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary">Sugestões do início →</Link>
                </div>
              </div>}
            </div>
          )}
          {!quiet && confirmation === "confirmed" && newRead && (
            <EventReadReward userId={user.id} chapterId={chapter.id} />
          )}
          {(sync === "local" || sync === "error") && <Button type="button" size="sm" variant="outline" onClick={() => controls.current?.flush()}>Sincronizar progresso</Button>}
          {confirmation === "checking" ? <p role="status" className="rounded-xl border border-border p-3 text-center text-xs text-muted-foreground">Aguarde a confirmação para avançar. A leitura está sendo registrada.</p> : nav}
        </div>
        <div className="bg-background px-4 pb-10"><Comments mangaId={manga.id} chapterId={chapter.id} me={user.id} /></div>
      </main>
    </div>
  );
}
