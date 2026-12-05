import { MangaCard } from "@/components/MangaCard";
import type { Manga } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Grade responsiva de obras. */
export function MangaGrid({
  items,
  className,
  empty = "Nenhuma obra encontrada.",
}: {
  items: Manga[];
  className?: string;
  empty?: string;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/80 bg-card/35 px-6 py-12 text-center">
        <p className="text-sm font-medium text-foreground">{empty}</p>
        <p className="mt-1 text-xs text-muted-foreground">Tente ajustar os filtros ou explorar outras categorias.</p>
      </div>
    );
  }
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 xl:grid-cols-6 2xl:gap-5",
        className,
      )}
    >
      {items.map((m) => (
        <MangaCard key={m.id} manga={m} />
      ))}
    </div>
  );
}

/** Esqueleto de carregamento com o mesmo formato da grade. */
export function MangaGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-[1.15rem] border border-border/80 bg-card">
          <div className="aspect-[2/3] animate-pulse bg-surface-2" />
          <div className="space-y-2.5 p-3">
            <div className="h-3 w-4/5 animate-pulse rounded-full bg-surface-2" />
            <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-surface-2" />
            <div className="h-2 w-2/3 animate-pulse rounded-full bg-surface-2" />
          </div>
        </div>
      ))}
    </div>
  );
}
