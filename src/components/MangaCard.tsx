import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, Eye } from "lucide-react";

import { Badge } from "@/components/common/EBadge";
import { isAdultRating, STATUS_LABEL, TYPE_LABEL, type Manga } from "@/lib/types";
import { formatChapterNumber, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface MangaCardProps {
  manga: Manga;
  latestChapter?: number | null;
  className?: string;
}

/**
 * Card de obra reutilizável.
 * Mantém as informações essenciais visíveis em telas touch e adiciona
 * camadas visuais progressivas em dispositivos com hover.
 */
export function MangaCard({ manga, latestChapter, className }: MangaCardProps) {
  return (
    <Link
      to="/obra/$slug"
      params={{ slug: manga.slug }}
      className={cn(
        "eternal-manga-card group relative isolate flex min-w-0 flex-col overflow-hidden rounded-[1.15rem] border border-border/80 bg-card/95",
        "shadow-[0_8px_24px_-18px_rgba(0,0,0,0.7)] transition-[transform,border-color,box-shadow] duration-300 ease-out",
        "hover:-translate-y-1 hover:border-primary/55 hover:shadow-[0_18px_38px_-20px_hsl(var(--primary)/0.42)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-surface-2">
        {manga.cover_url ? (
          <img
            src={manga.cover_url}
            alt={`Capa de ${manga.title}`}
            width={360}
            height={540}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.075]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-surface-2 via-card to-primary/10">
            <BookOpen className="h-9 w-9 text-muted-foreground/40" aria-hidden />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/25 opacity-90" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent" />
        <div className="pointer-events-none absolute -inset-x-8 bottom-[-35%] h-1/2 rounded-full bg-primary/20 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />

        <div className="absolute inset-x-2.5 top-2.5 z-10 flex min-w-0 items-center justify-between gap-1.5">
          <span className="max-w-[65%] truncate rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white shadow-lg backdrop-blur-md">
            {STATUS_LABEL[manga.status]}
          </span>
          <span className="shrink-0 rounded-full border border-white/10 bg-black/45 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-white/90 backdrop-blur-md">
            {TYPE_LABEL[manga.type]}
          </span>
        </div>

        {latestChapter != null ? (
          <span className="absolute bottom-2.5 right-2.5 z-10 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md">
            Cap. {formatChapterNumber(latestChapter)}
          </span>
        ) : null}

        <div className="pointer-events-none absolute inset-0 hidden flex-col justify-end gap-2.5 bg-gradient-to-t from-black/95 via-black/75 to-black/20 p-3.5 opacity-0 transition-all duration-300 group-hover:opacity-100 md:flex">
          <p className="line-clamp-5 text-xs leading-relaxed text-white/80">
            {manga.synopsis || "Uma nova leitura espera por você."}
          </p>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground">
              <BookOpen className="h-3.5 w-3.5" aria-hidden />
            </span>
            Explorar obra
            <ArrowUpRight className="ml-auto h-3.5 w-3.5" aria-hidden />
          </span>
        </div>
      </div>

      <div className="relative flex min-h-[6.1rem] flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 text-[13px] font-bold leading-snug tracking-[-0.015em] text-foreground transition-colors duration-200 group-hover:text-primary sm:text-sm">
          {isAdultRating(manga.age_rating) && (
            <Badge tone="danger" className="mr-1.5 px-1.5 py-0.5 align-middle">
              18+
            </Badge>
          )}
          {manga.title}
        </h3>
        <p className="line-clamp-1 text-[11px] font-medium text-muted-foreground">
          {manga.genres?.slice(0, 2).map((g) => g.name).join(" · ") || TYPE_LABEL[manga.type]}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1.5 text-[10px] text-muted-foreground/85">
          <span className="min-w-0 truncate">{manga.scan?.name ?? "Eternal"}</span>
          <div className="flex shrink-0 items-center gap-2">
            {latestChapter != null ? (
              <span className="rounded-md bg-surface-2 px-1.5 py-0.5 font-semibold tabular-nums">
                Cap. {formatChapterNumber(latestChapter)}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1 tabular-nums" title={`${formatNumber(manga.views)} leituras`}>
              <Eye className="h-3 w-3" aria-hidden />{formatNumber(manga.views)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
