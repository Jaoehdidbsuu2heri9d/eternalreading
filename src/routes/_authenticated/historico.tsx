import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { brazilDay, previousDay, dayLabel } from "@/lib/radar";
import { clamp, readLocalCheckpoint } from "@/lib/reader-progress";
import { PageHeader } from "@/components/PageHeader";
import { fetchHistory } from "@/lib/api";
import { formatChapterNumber, formatRelativeDate } from "@/lib/format";
import { useSession } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/historico")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Histórico de leitura — Eternal" },
      {
        name: "description",
        content: "Retome de onde parou: seu histórico de capítulos lidos na Eternal.",
      },
      { property: "og:title", content: "Histórico de leitura — Eternal" },
      { property: "og:description", content: "Continue lendo de onde você parou." },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const { user } = useSession();
  const uid = user?.id;
  const history = useQuery({
    queryKey: ["history", user?.id],
    enabled: !!user,
    queryFn: () => fetchHistory(user!.id),
  });

  const [filter, setFilter] = useState("Tudo");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(24);
  const today = brazilDay();
  const yesterday = previousDay(today);
  const items = useMemo(
    () =>
      (history.data ?? [])
        .flatMap((h) => {
          const manga = h.manga as { slug: string; title: string; cover_url: string | null } | null;
          if (!manga || !uid) return [];
          const saved = h.chapter?.id ? readLocalCheckpoint(uid, h.chapter.id) : null;
          const local =
            saved && saved.savedAt <= 8640000000000000 && saved.savedAt >= Date.parse(h.read_at)
              ? saved
              : null;
          const progress = clamp(local?.progress ?? h.progress, 0, 100);
          const time = local ? new Date(local.savedAt).toISOString() : h.read_at;
          return [{ ...h, manga, progress, time, page: local?.pageNumber }];
        })
        .sort((a, b) => Date.parse(b.time) - Date.parse(a.time)),
    [history.data, uid],
  );
  const normalize = (text: string) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const term = normalize(search);
  const filtered = items.filter(
    (h) =>
      (filter === "Tudo" || (filter === "Em leitura" ? h.progress < 100 : h.progress === 100)) &&
      normalize(h.manga.title).includes(term),
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <PageHeader
        title="Histórico"
        subtitle="A última leitura de cada obra, da mais recente à mais antiga."
      />

      {history.isPending ? (
        <p role="status">Carregando histórico…</p>
      ) : history.isError && !history.data ? (
        <div role="alert">
          Não foi possível carregar o histórico.{" "}
          <button
            className="min-h-11 px-2 font-bold text-primary"
            onClick={() => void history.refetch()}
          >
            Tentar novamente
          </button>
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Você ainda não leu nenhum capítulo.
        </p>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex max-w-full flex-wrap gap-1"
              role="group"
              aria-label="Filtrar por progresso"
            >
              {["Tudo", "Em leitura", "Capítulo lido"].map((value) => (
                <button
                  key={value}
                  className="min-h-11 rounded-xl px-3 text-xs font-semibold text-muted-foreground hover:bg-secondary aria-pressed:bg-primary/10 aria-pressed:text-primary sm:text-sm"
                  aria-pressed={value === filter}
                  onClick={() => {
                    setFilter(value);
                    setLimit(24);
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
            <label className="relative w-full sm:w-72">
              <Search
                size={16}
                className="absolute left-3 top-3.5 text-muted-foreground"
                aria-hidden
              />
              <input
                className="min-h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-base sm:text-sm"
                type="search"
                placeholder="Buscar obra"
                aria-label="Buscar no histórico"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setLimit(24);
                }}
              />
            </label>
          </div>
          {!filtered.length && (
            <p role="status" className="py-6 text-center text-muted-foreground">
              Nenhuma leitura encontrada com esses filtros.
            </p>
          )}
          <ul className="space-y-3">
            {filtered.slice(0, limit).map((h, index) => {
              const { manga, chapter } = h;
              const date = brazilDay(new Date(h.time));
              const showDate =
                index === 0 || brazilDay(new Date(filtered[index - 1]!.time)) !== date;
              const chapterParam = chapter ? String(Number(chapter.number)) : "1";
              return (
                <li key={manga.slug}>
                  {showDate && (
                    <h2 className="mb-3 pt-3 text-sm font-bold first-letter:uppercase">
                      {date === today
                        ? "Hoje"
                        : date === yesterday
                          ? "Ontem"
                          : dayLabel(date) + " de " + date.slice(0, 4)}
                    </h2>
                  )}
                  <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 sm:gap-4">
                    {manga.cover_url ? (
                      <img
                        src={manga.cover_url}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-20 w-14 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <BookOpen
                        aria-hidden
                        className="mx-3 size-8 shrink-0 text-muted-foreground"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <Link
                        to="/obra/$slug"
                        params={{ slug: manga.slug }}
                        className="line-clamp-2 break-words font-semibold hover:text-primary"
                      >
                        {manga.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {chapter
                          ? "Cap. " + formatChapterNumber(Number(chapter.number))
                          : "Capítulo indisponível"}{" "}
                        ·{" "}
                        {h.progress === 100
                          ? "Lido"
                          : (h.page ? "Pág. " + h.page + " · " : "") + h.progress + "%"}
                        <span className="block text-xs">{formatRelativeDate(h.time)}</span>
                      </p>
                      <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface-2">
                        <div
                          className="gradient-eternal h-full"
                          style={{ width: `${Math.min(100, h.progress)}%` }}
                        />
                      </div>
                    </div>
                    <Link
                      {...(chapter && h.progress < 100
                        ? {
                            to: "/ler/$obra/$capitulo" as const,
                            params: { obra: manga.slug, capitulo: chapterParam },
                          }
                        : { to: "/obra/$slug" as const, params: { slug: manga.slug } })}
                      className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground"
                    >
                      {!chapter || h.progress >= 100 ? "Ver obra" : "Continuar"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
          {filtered.length > limit && (
            <button
              className="mt-4 min-h-11 w-full rounded-xl bg-secondary font-bold"
              onClick={() => setLimit((n) => n + 24)}
            >
              Mostrar mais leituras
            </button>
          )}
        </>
      )}
    </div>
  );
}
