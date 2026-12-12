import { Link } from "@tanstack/react-router";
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
  if (chapters.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum capítulo publicado ainda.</p>;
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
      {chapters.map((chapter) => (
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
  );
}
