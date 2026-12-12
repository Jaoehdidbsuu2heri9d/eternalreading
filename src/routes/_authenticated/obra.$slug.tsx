import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Eye, Heart, Sparkles } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { Badge } from "@/components/common/EBadge";
import { ChapterList } from "@/components/ChapterList";
import { LibraryWorkEditor } from "@/components/LibraryWorkEditor";
import { RadarWatchButton } from "@/components/RadarWatchButton";
import { Comments } from "@/components/social/Comments";
import { fetchChapters, fetchCompletedChapterIds, fetchWorkReadingHistory, fetchMangaBySlug, isFavorite, toggleFavorite } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { STATUS_LABEL, TYPE_LABEL } from "@/lib/types";
import { useSession } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/obra/$slug")({
  head: () => ({
    meta: [
      { title: "Obra — Eternal" },
      { name: "description", content: "Sinopse, gêneros e capítulos da obra na Eternal." },
      { property: "og:title", content: "Obra — Eternal" },
      { property: "og:description", content: "Leia os capítulos desta obra na Eternal." },
    ],
  }),
  component: MangaPage,
});

/** Página de detalhes de uma obra. */
function MangaPage() {
  const { slug } = Route.useParams();
  const { user } = useSession();
  const qc = useQueryClient();

  const manga = useQuery({ queryKey: ["manga", slug], queryFn: () => fetchMangaBySlug(slug) });
  const m = manga.data;
  const chapters = useQuery({
    queryKey: ["chapters", m?.id],
    enabled: !!m,
    queryFn: () => fetchChapters(m!.id),
  });
  const fav = useQuery({
    queryKey: ["fav", user?.id, m?.id],
    enabled: !!user && !!m,
    queryFn: () => isFavorite(user!.id, m!.id),
  });
  const history = useQuery({
    queryKey: ["work-reading-history", user?.id, m?.id],
    enabled: !!user && !!m,
    queryFn: () => fetchWorkReadingHistory(user!.id, m!.id),
  });

  const completed = useQuery({
    queryKey: ["chapter-reads", user?.id, m?.id],
    enabled: !!user && !!m,
    queryFn: () => fetchCompletedChapterIds(user!.id, m!.id),
  });

  const toggle = useMutation({
    mutationFn: () => toggleFavorite(user!.id, m!.id, !!fav.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fav"] });
      qc.invalidateQueries({ queryKey: ["favorites"] });
      qc.invalidateQueries({ queryKey: ["library", user?.id] });
      qc.invalidateQueries({ queryKey: ["radar", user?.id] });
    },
  });

  if (manga.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8" aria-label="Carregando obra">
        <div className="grid gap-6 sm:grid-cols-[220px_minmax(0,1fr)]">
          <div className="mx-auto aspect-[2/3] w-40 animate-pulse rounded-2xl bg-surface-2 sm:mx-0 sm:w-full" />
          <div className="space-y-4 pt-6"><div className="h-4 w-32 animate-pulse rounded bg-surface-2" /><div className="h-10 w-3/4 animate-pulse rounded bg-surface-2" /><div className="h-4 w-1/2 animate-pulse rounded bg-surface-2" /><div className="h-12 w-48 animate-pulse rounded-xl bg-surface-2" /></div>
        </div>
      </div>
    );
  }
  if (manga.isError && !m) {
    return (
      <div role="alert" className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-bold">Não foi possível carregar esta obra.</p>
        <p className="mt-2 text-sm text-muted-foreground">Confira sua conexão e tente novamente.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button variant="outline" onClick={() => manga.refetch()}>Tentar novamente</Button>
          <Link to="/explorar"><Button>Voltar ao catálogo</Button></Link>
        </div>
      </div>
    );
  }
  if (!m) return <div className="mx-auto max-w-5xl p-8 text-center">Obra não encontrada. <Link to="/explorar" className="font-semibold text-primary hover:underline">Voltar ao catálogo</Link></div>;

  const list = chapters.data ?? [];
  const latest = list[0];
  const first = list[list.length - 1];
  const lastNum = history.data?.chapter?.number;
  const completedIds = new Set(completed.data ?? []);
  const currentChapter = list.find((item) => item.number === Number(lastNum));
  const nextUnread = currentChapter && completedIds.has(currentChapter.id)
    ? [...list].reverse().find((item) => item.number > currentChapter.number && !completedIds.has(item.id))
    : undefined;
  const readParam = nextUnread ? String(nextUnread.number) : currentChapter ? String(currentChapter.number) : first ? String(first.number) : null;

  return (
    <div className="w-full min-w-0 overflow-x-clip">
      <section className="eternal-work-hero relative isolate min-h-[250px] overflow-hidden sm:min-h-[340px]">
        {m.banner_url || m.cover_url ? (
          <picture className="absolute inset-0 hidden h-full w-full sm:block" aria-hidden="true">
            <source media="(min-width: 640px)" srcSet={m.banner_url ?? m.cover_url ?? ""} />
            <img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt="" loading="lazy" decoding="async"
              className="h-full w-full scale-105 object-cover opacity-35 blur-[2px]" />
          </picture>
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/15" />
        <div className="eternal-decorative-glow pointer-events-none absolute -right-20 top-0 h-72 w-72 rounded-full bg-violet-500/15 blur-[100px]" />
        <div className="relative mx-auto flex min-h-[250px] max-w-6xl items-start px-4 pb-24 pt-6 sm:min-h-[340px] sm:pt-8">
          <Link to="/explorar" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 text-xs font-semibold text-white/75 backdrop-blur-xl transition hover:border-violet-300/30 hover:bg-black/35 hover:text-white">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Voltar ao catálogo
          </Link>
        </div>
      </section>

      <div className="mx-auto -mt-32 w-full min-w-0 max-w-6xl px-4 pb-10 sm:-mt-44">
        <section className="relative grid min-w-0 gap-6 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="mx-auto w-40 max-w-[58vw] sm:mx-0 sm:w-full">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-card shadow-[0_24px_70px_-24px_rgba(0,0,0,.9)] ring-1 ring-black/20">
              {m.cover_url ? (
                <img src={m.cover_url} alt={`Capa de ${m.title}`} width={520} height={780} fetchPriority="high" decoding="async" className="aspect-[2/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[2/3] items-center justify-center bg-gradient-to-br from-violet-500/15 to-card">
                  <BookOpen className="h-12 w-12 text-muted-foreground/50" aria-hidden />
                </div>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/[0.07] bg-card/75 px-2 py-2.5 text-center">
                <BookOpen className="mx-auto mb-1 h-4 w-4 text-violet-300" aria-hidden />
                <p className="text-sm font-bold tabular-nums">{list.length}</p>
                <p className="text-[10px] text-muted-foreground">Capítulos</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-card/75 px-2 py-2.5 text-center">
                <Eye className="mx-auto mb-1 h-4 w-4 text-sky-300" aria-hidden />
                <p className="text-sm font-bold tabular-nums">{formatNumber(m.views)}</p>
                <p className="text-[10px] text-muted-foreground">Leituras</p>
              </div>
            </div>
          </div>

          <div className="min-w-0 pt-1 sm:pt-16 lg:pt-20">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone="primary">{TYPE_LABEL[m.type]}</Badge>
              <Badge>{STATUS_LABEL[m.status]}</Badge>
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-300/15 bg-violet-400/[0.07] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-violet-200">
                <Sparkles className="h-3 w-3" aria-hidden /> Biblioteca Eternal
              </span>
            </div>
            <h1 className="break-words text-3xl font-black leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">{m.title}</h1>
            {m.alt_title && <p className="mt-2 break-words text-sm text-muted-foreground">{m.alt_title}</p>}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {m.author && <>Autor: <span className="text-foreground/85">{m.author}</span> <span className="px-1 text-white/20">·</span> </>}
              {m.artist && <>Arte: <span className="text-foreground/85">{m.artist}</span> <span className="px-1 text-white/20">·</span> </>}
              {m.scan && <>Scan: <span className="text-violet-200">{m.scan.name}</span></>}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {m.genres?.map((g) => <Badge key={g.id} tone="muted">{g.name}</Badge>)}
            </div>
            {latest && (
              <p className="mt-3 text-xs text-muted-foreground">
                Capítulo mais recente: <span className="font-semibold text-foreground">#{formatNumber(latest.number)}</span>
              </p>
            )}
            {history.isError && user && <p className="mt-3 text-xs text-amber-200/80">Seu histórico não pôde ser consultado; você ainda pode começar pela lista de capítulos.</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              {readParam && (
                <Link to="/ler/$obra/$capitulo" params={{ obra: slug, capitulo: readParam }}>
                  <Button className="min-h-11 rounded-xl px-5 shadow-[0_10px_30px_-12px_hsl(var(--primary)/.8)]">
                    <BookOpen className="h-4 w-4" aria-hidden />{nextUnread ? "Próximo capítulo" : currentChapter ? "Continuar leitura" : "Começar a ler"}
                  </Button>
                </Link>
              )}
              <Button variant="outline" className="min-h-11 rounded-xl border-white/10 bg-white/[0.035] px-4" onClick={() => toggle.mutate()} disabled={!user || fav.isPending || fav.isError || toggle.isPending} aria-pressed={!!fav.data}>
                <Heart className={fav.data ? "h-4 w-4 fill-primary text-primary" : "h-4 w-4"} aria-hidden />
                {fav.isLoading ? "Verificando…" : fav.data ? "Nos favoritos" : "Adicionar aos favoritos"}
              </Button>
              {user && <LibraryWorkEditor manga={m} userId={user.id} />}
              {user && <RadarWatchButton userId={user.id} mangaId={m.id} favorite={!!fav.data} favoriteLoading={fav.isPending || fav.isError || toggle.isPending} />}
            </div>
            {toggle.isError && <p role="alert" className="mt-3 text-xs text-destructive">Não foi possível atualizar seus favoritos. Tente novamente.</p>}
            {fav.isError && <p role="status" className="mt-3 text-xs text-muted-foreground">Não foi possível verificar o estado dos favoritos agora.</p>}
          </div>
        </section>

        {m.synopsis && (
          <section className="mt-9 rounded-2xl border border-white/[0.07] bg-gradient-to-br from-card/95 via-card/75 to-violet-500/[0.045] p-5 shadow-[0_18px_50px_-36px_rgba(0,0,0,.9)] sm:mt-12 sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="h-5 w-1 rounded-full bg-gradient-to-b from-violet-300 to-fuchsia-500" />
              <h2 className="text-base font-bold sm:text-lg">Sobre a obra</h2>
            </div>
            <p className="max-w-4xl whitespace-pre-line break-words text-sm leading-7 text-muted-foreground sm:text-[15px]">{m.synopsis}</p>
          </section>
        )}

        <section className="mt-9 sm:mt-12">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300/75">Sua próxima página</p>
              <h2 className="text-xl font-bold sm:text-2xl">Capítulos</h2>
              <p className="mt-1 text-xs text-muted-foreground">{list.length} capítulos disponíveis{completed.isSuccess && completedIds.size > 0 ? " · " + list.filter((item) => completedIds.has(item.id)).length + " lidos" : ""}</p>
            </div>
          </div>
          {chapters.isLoading ? (
            <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-card/55 p-4" aria-label="Carregando capítulos">
              {Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-surface-2" />)}
            </div>
          ) : chapters.isError ? (
            <div role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 p-5 text-sm">
              <p className="font-semibold">Não foi possível carregar os capítulos.</p>
              <p className="mt-1 text-muted-foreground">Tente novamente sem sair da página da obra.</p>
              <Button className="mt-3" size="sm" variant="outline" onClick={() => chapters.refetch()}>Recarregar capítulos</Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-card/55">
              <ChapterList key={m.id} chapters={list} mangaSlug={slug} completedIds={completedIds} {...(currentChapter ? { currentChapterId: currentChapter.id } : {})} />
            </div>
          )}
        </section>

        <section className="mt-10 border-t border-white/[0.07] pt-8">
          <Comments mangaId={m.id} chapterId={null} {...(user ? { me: user.id } : {})} />
        </section>
      </div>
    </div>
  );
}
