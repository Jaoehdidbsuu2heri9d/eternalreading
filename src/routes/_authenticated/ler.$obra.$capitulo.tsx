import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { Comments } from "@/components/social/Comments";
import { fetchChapterPages, fetchChapters, fetchMangaBySlug, saveProgress } from "@/lib/api";
import { formatChapterNumber } from "@/lib/format";
import { useSession } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/ler/$obra/$capitulo")({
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

/** Leitor vertical com carregamento sob demanda e progresso salvo. */
function ReaderPage() {
  const { obra, capitulo } = Route.useParams();
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [readingProgress, setReadingProgress] = useState(0);
  const [lootDrop, setLootDrop] = useState<{ name: string; rarity: string } | null>(null);
  const manga = useQuery({ queryKey: ["manga", obra], queryFn: () => fetchMangaBySlug(obra) });
  const chapters = useQuery({
    queryKey: ["chapters", manga.data?.id],
    enabled: !!manga.data,
    queryFn: () => fetchChapters(manga.data!.id),
  });
  const list = [...(chapters.data ?? [])].sort((a, b) => a.number - b.number);
  const idx = list.findIndex((c) => c.number === Number(capitulo));
  const chapter = idx >= 0 ? list[idx] : undefined;
  const prev = idx > 0 ? list[idx - 1] : undefined;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : undefined;

  const pages = useQuery({
    queryKey: ["pages", chapter?.id],
    enabled: !!chapter,
    queryFn: () => fetchChapterPages(chapter!.id),
  });

  // Cada leitura é verificada no servidor e só pode premiar o capítulo uma vez.
  const xpGiven = useRef(false);
  useEffect(() => {
    xpGiven.current = false;
    setLootDrop(null);
    window.scrollTo(0, 0);
  }, [chapter?.id]);
  useEffect(() => {
    if (!user || !manga.data || !chapter || !pages.isSuccess || pages.data.length === 0) return;
    let last = 0;
    let opened = false;
    let reachedEnd = false;
    let inFlight = false;
    let disposed = false;
    let attempts = 0;
    let retryHandle: number | undefined;
    const chapterId = chapter.id;

    const confirmRead = async () => {
      if (!opened || !reachedEnd || xpGiven.current || disposed || inFlight) return;
      inFlight = true;
      const readRpc = supabase.rpc.bind(supabase) as unknown as (
        name: string,
        args: { p_chapter: string },
      ) => Promise<{
        data: { valid: boolean; loot_drop: { name: string; rarity: string } | null } | null;
        error: { message: string; code?: string } | null;
      }>;
      let { data, error } = await readRpc("record_chapter_read_with_rewards", { p_chapter: chapterId });
      // Until migration 0043 reaches Lovable Cloud, keep the current boolean RPC working.
      const newRpcUnavailable = error?.code === "PGRST202"
        || (!!error && /record_chapter_read_with_rewards|function.*not found|schema cache/i.test(error.message));
      if (newRpcUnavailable) {
        const legacy = await supabase.rpc("record_chapter_read", { p_chapter: chapterId });
        error = legacy.error;
        data = legacy.data ? { valid: true, loot_drop: null } : null;
      }
      inFlight = false;
      if (disposed) return;
      if (data?.valid && !error) {
        xpGiven.current = true;
        if (data.loot_drop) setLootDrop(data.loot_drop);
        void queryClient.invalidateQueries({ queryKey: ["catalog"] });
        void queryClient.invalidateQueries({ queryKey: ["manga"] });
        void queryClient.invalidateQueries({ queryKey: ["dragon-sequence-stats", user.id] });
        void queryClient.invalidateQueries({ queryKey: ["profile-stats", user.id] });
        void queryClient.invalidateQueries({ queryKey: ["reading-leaderboard"] });
        void queryClient.invalidateQueries({ queryKey: ["faction-mission-dashboard"] });
        void queryClient.invalidateQueries({ queryKey: ["faction-my-season-rank"] });
        void queryClient.invalidateQueries({ queryKey: ["faction-season-scores"] });
        void queryClient.invalidateQueries({ queryKey: ["faction-season-members-counts"] });
      } else if (!error && ++attempts < 5) {
        // Leitura muito rápida: aguarda o tempo mínimo aferido pelo banco.
        retryHandle = window.setTimeout(() => { void confirmRead(); }, 2500);
      } else {
        xpGiven.current = true;
        if (error) console.error("Falha ao registrar leitura:", error);
      }
    };
    void supabase.rpc("record_chapter_open", { p_chapter: chapterId }).then(({ data, error }) => {
      if (disposed) return;
      opened = !!data && !error;
      if (error) console.error("Falha ao iniciar leitura:", error);
      if (opened && reachedEnd) void confirmRead();
    });
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.round((window.scrollY / max) * 100) : 100;
      setReadingProgress(pct);
      const now = Date.now();
      if (now - last > 3000 || pct >= 98) {
        last = now;
        saveProgress(user.id, manga.data!.id, chapterId, pct).catch(() => {});
      }
      if (pct >= 95) {
        reachedEnd = true;
        void confirmRead();
      }
    };
    saveProgress(user.id, manga.data.id, chapterId, 0).catch(() => {});
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      disposed = true;
      if (retryHandle !== undefined) window.clearTimeout(retryHandle);
      window.removeEventListener("scroll", onScroll);
    };
  }, [user, manga.data, chapter, pages.isSuccess, pages.data, queryClient]);

  const nav = (
    <div className="flex items-center justify-between gap-2">
      {prev ? (
        <Link to="/ler/$obra/$capitulo" params={{ obra, capitulo: String(prev.number) }}>
          <Button variant="secondary" size="sm"><ChevronLeft className="h-4 w-4" />Anterior</Button>
        </Link>
      ) : <span />}
      {next ? (
        <Link to="/ler/$obra/$capitulo" params={{ obra, capitulo: String(next.number) }}>
          <Button size="sm">Próximo<ChevronRight className="h-4 w-4" /></Button>
        </Link>
      ) : (
        <Link to="/obra/$slug" params={{ slug: obra }}><Button variant="secondary" size="sm">Voltar à obra</Button></Link>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Link to="/obra/$slug" params={{ slug: obra }} aria-label="Voltar à obra" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.035] transition hover:bg-white/[0.08]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{manga.data?.title ?? "…"}</p>
            <p className="text-xs text-muted-foreground">Capítulo {formatChapterNumber(capitulo)}</p>
          </div>
          <span className="shrink-0 text-xs font-semibold tabular-nums text-violet-200">{readingProgress}%</span>
        </div>
        <div className="h-[2px] w-full bg-white/[0.06]" role="progressbar" aria-label="Progresso da leitura" aria-valuemin={0} aria-valuemax={100} aria-valuenow={readingProgress}>
          <div className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-violet-300 transition-[width] duration-150" style={{ width: `${readingProgress}%` }} />
        </div>
      </header>
      {lootDrop && (
        <div role="status" className="fixed bottom-5 right-4 z-40 w-[min(22rem,calc(100%-2rem))] rounded-2xl border border-amber-300/25 bg-[#17121f]/95 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-300/10 text-amber-200">🎁</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-white">Você encontrou um baú!</p>
              <p className="text-sm text-white/60">{lootDrop.name}</p>
            </div>
            <button type="button" aria-label="Fechar aviso" onClick={() => setLootDrop(null)} className="rounded-lg px-2 py-1 text-white/50 hover:bg-white/10">×</button>
          </div>
          <Link to="/loja" className="mt-3 inline-flex text-sm font-semibold text-amber-200 hover:underline">Ver meus baús e abrir →</Link>
        </div>
      )}
      <main className="mx-auto max-w-3xl">
        {chapters.isSuccess && !chapter && <p className="p-8 text-center">Capítulo não encontrado.</p>}
        <div className="flex flex-col">
          {(pages.data ?? []).map((p) => (
            <img key={p.id} src={p.image_url} alt={`Página ${p.page_number}`} loading="lazy" decoding="async" className="w-full" />
          ))}
        </div>
        <div className="p-4">{nav}</div>
        {manga.data && chapter && <div className="px-4 pb-10"><Comments mangaId={manga.data.id} chapterId={chapter.id} {...(user ? { me: user.id } : {})} /></div>}
      </main>
    </div>
  );
}
