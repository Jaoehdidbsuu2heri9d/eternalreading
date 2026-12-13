import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { usePerformance } from "@/components/PerformanceProvider";
import { useNearViewport } from "@/hooks/use-near-viewport";
import type { HomeTrend } from "@/components/home/HomeScreen";
import { TYPE_LABEL } from "@/lib/types";

const ROTATION_MS = 5_000;
const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const control = "grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border bg-background/50 text-foreground hover:bg-secondary " + focus;

/** The order and metrics come directly from the existing Radar/catalog selection. */
export function TrendingCarousel({ items }: { items: HomeTrend[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const { ready, hidden, reducedMotion, mode } = usePerformance();
  const { ref, near } = useNearViewport<HTMLDivElement>("0px", false);
  const index = Math.max(0, items.findIndex(({ manga }) => manga.id === selectedId));
  const active = items[index];
  const count = items.length;
  const nextId = items[(index + 1) % Math.max(1, count)]?.manga.id;
  const allowMotion = ready && !reducedMotion && mode !== "light";
  const running = allowMotion && count > 1 && !paused && !hovered && !focused && !hidden && near;

  useEffect(() => {
    if (!running || !nextId) return;
    const timer = window.setTimeout(() => setSelectedId(nextId), ROTATION_MS);
    return () => window.clearTimeout(timer);
  }, [running, nextId, index]);

  function move(step: number) {
    if (count < 2) return;
    const target = items[(index + step + count) % count];
    if (target) setSelectedId(target.manga.id);
  }

  if (!active) return null;
  const { manga, metric } = active;
  return <div ref={ref} role="region" aria-roledescription="carrossel" aria-label="Obras em alta"
    data-testid="trending-carousel" data-active-rank={index + 1} data-autoplay={running ? "running" : "paused"}
    className="eternal-trending-carousel min-w-0 overflow-hidden rounded-xl border border-border bg-card"
    onPointerEnter={e => { if (e.pointerType === "mouse" || e.pointerType === "pen") setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)}
    onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}>
    {count > 1 && <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
      <span className="text-xs font-medium tabular-nums text-muted-foreground" aria-label={`Obra ${index + 1} de ${count}`}>{index + 1} de {count}</span>
      {allowMotion ? <button type="button" onClick={() => setPaused(value => !value)} aria-label={paused ? "Retomar rotação automática" : "Pausar rotação automática"} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring">
        {paused ? <Play className="h-4 w-4" aria-hidden/> : <Pause className="h-4 w-4" aria-hidden/>}{paused ? "Reproduzir" : "Pausar"}
      </button> : <span className="text-xs text-muted-foreground">Modo manual</span>}
    </div>}
    <div className="min-w-0" aria-live={running ? "off" : "polite"} aria-atomic="true">
      <div key={manga.id} role="group" aria-roledescription="slide" aria-label={`${index + 1} de ${count}`}
        data-motion={allowMotion ? "on" : "off"} className="eternal-trending-slide">
        <Link to="/obra/$slug" params={{ slug: manga.slug }} aria-label={"Ver obra em alta: " + manga.title}
          className={"eternal-trending-work group grid min-w-0 items-center gap-3 rounded-lg p-3 sm:p-4 " + focus}>
          <span className="relative block min-w-0 overflow-hidden rounded-lg border border-border bg-surface-2">
            <span className="block aspect-[2/3]">
              {manga.cover_url ? <img src={manga.cover_url} alt="" width={240} height={360} loading="lazy" decoding="async" className="h-full w-full object-cover"/> : <span className="grid h-full place-items-center"><BookOpen className="h-8 w-8 text-muted-foreground" aria-hidden/></span>}
            </span>
          </span>
          <span className="flex min-w-0 flex-col self-stretch">
            <span className="eternal-trending-position eternal-home-accent font-display text-3xl font-bold leading-none tabular-nums">#{String(index + 1).padStart(2, "0")}</span>
            <strong title={manga.title} className="mt-2 line-clamp-3 break-words font-display text-base font-bold leading-tight group-hover:underline sm:text-lg">{manga.title}</strong>
            <span className="mt-1 line-clamp-1 text-xs text-muted-foreground">{manga.genres?.slice(0, 2).map(genre => genre.name).join(" · ") || TYPE_LABEL[manga.type]}</span>
            <span className="mt-2 break-words text-xs font-medium leading-relaxed text-muted-foreground">{metric}</span>
            <span className="mt-auto flex min-h-11 items-center gap-1 text-sm font-semibold text-foreground">Ver obra <ChevronRight className="eternal-home-accent h-4 w-4 shrink-0" aria-hidden/></span>
          </span>
        </Link>
      </div>
    </div>
    {count > 1 && <div className="flex min-w-0 items-center gap-3 border-t border-border px-3 py-2.5">
      <button type="button" aria-label="Obra anterior" className={control} onClick={() => move(-1)}><ChevronLeft className="h-5 w-5" aria-hidden/></button>
      <div aria-hidden="true" className="flex min-w-0 flex-1 items-center gap-1.5">
        {items.map(({ manga: item }, position) => <span key={item.id} className={"h-1.5 min-w-0 flex-1 rounded-full " + (position === index ? "eternal-home-progress" : "bg-secondary")}/>)}
      </div>
      <button type="button" aria-label="Próxima obra" className={control} onClick={() => move(1)}><ChevronRight className="h-5 w-5" aria-hidden/></button>
    </div>}
  </div>;
}
