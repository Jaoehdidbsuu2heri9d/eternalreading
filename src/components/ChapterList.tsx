import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/common/EButton";
import { usePerformance } from "@/components/PerformanceProvider";
import { CheckCircle2, Play } from "lucide-react";

import type { Chapter } from "@/lib/types";
import { formatChapterNumber, formatRelativeDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Lista de capítulos de uma obra. */
export function ChapterList({
  chapters,
  mangaSlug,
  currentChapterId,
  completedIds,
}: {
  chapters: Chapter[];
  mangaSlug: string;
  currentChapterId?: string;
  completedIds?: ReadonlySet<string>;
}) {
  const { mode } = usePerformance();
  const [limit, setLimit] = useState(40);
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR").replace(",", ".");
    return term ? chapters.filter((chapter) => String(chapter.number).includes(term) || (chapter.title ?? "").toLocaleLowerCase("pt-BR").includes(term)) : chapters;
  }, [chapters, search]);
  const visible = mode === "full" ? filtered : filtered.slice(0, limit);
  if (chapters.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum capítulo publicado ainda.</p>;
  }

  return (
    <div className="space-y-3">
      {chapters.length > 40 && <label className="block space-y-1 p-3 text-sm"><span className="font-medium">Buscar capítulo</span><input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setLimit(40); }} placeholder="Número ou título" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 text-base" /></label>}
      {!visible.length && <p className="p-4 text-sm text-muted-foreground">Nenhum capítulo corresponde à busca.</p>}
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
      {visible.map((chapter) => (
        <li key={chapter.id}>
          <Link
            to="/ler/$obra/$capitulo"
            params={{ obra: mangaSlug, capitulo: formatChapterNumber(chapter.number).replace(",", ".") }}
            className={cn(
              "flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-2",
              currentChapterId === chapter.id && "bg-primary/10",
            )}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                Capítulo {formatChapterNumber(chapter.number)}
                {chapter.title ? <span className="text-muted-foreground"> — {chapter.title}</span> : null}
              </p>
              <p className="flex flex-wrap gap-2 text-xs text-muted-foreground">{formatRelativeDate(chapter.published_at)}{completedIds?.has(chapter.id) ? <span className="font-medium text-emerald-400">Lido</span> : currentChapterId === chapter.id ? <span className="text-primary">Em leitura</span> : null}</p>
            </div>
            {completedIds?.has(chapter.id) ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-label="Leitura validada" /> : <Play className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
          </Link>
        </li>
      ))}
    </ul>
      {visible.length < filtered.length && <div className="space-y-2 p-3 text-center"><p className="text-xs text-muted-foreground">Mostrando {visible.length} de {filtered.length} capítulos</p><Button type="button" variant="secondary" className="min-h-11 w-full sm:w-auto" onClick={() => setLimit((count) => count + 40)}>Mostrar mais capítulos</Button></div>}
    </div>
  );
}
