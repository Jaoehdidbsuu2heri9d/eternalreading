import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { usePerformance } from "@/components/PerformanceProvider";
import { useNearViewport } from "@/hooks/use-near-viewport";
import type { HomeTrend } from "@/components/home/HomeScreen";
import { TYPE_LABEL } from "@/lib/types";

const ROTATION_MS = 5_000;
const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const control = "eternal-trending-control grid h-11 w-11 shrink-0 place-items-center rounded-full " + focus;

function TrendArtwork({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  return <span className="eternal-trending-artwork" aria-hidden="true">
    {src && !failed
      ? <img src={src} alt="" width={360} height={540} loading="lazy" decoding="async" onError={() => setFailed(true)} className="eternal-trending-cover"/>
      : <span className="eternal-trending-placeholder"><BookOpen className="h-12 w-12" aria-hidden/></span>}
  </span>;
}

/** The order and metrics come directly from the existing Radar/catalog selection. */
export function TrendingCarousel({ items, light=false }: { items: HomeTrend[]; light?:boolean }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playback, setPlayback] = useState<"auto" | "playing" | "paused">("auto");
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const { ready, hidden, reducedMotion: reduced, mode } = usePerformance();
  const reducedMotion = reduced || light;
  const { ref, near } = useNearViewport<HTMLDivElement>("0px", false);
  const index = Math.max(0, items.findIndex(({ manga }) => manga.id === selectedId));
  const active = items[index];
  const count = items.length;
  const nextId = items[(index + 1) % Math.max(1, count)]?.manga.id;
  const allowMotion = ready && !reducedMotion && mode !== "light";
  // The lightweight profile disables animation, not the inexpensive slide timer.
  // Reduced motion starts in manual mode; a reader can still explicitly start it.
  const playbackEnabled = playback === "playing" || (playback === "auto" && !reducedMotion);
  const running = ready && count > 1 && playbackEnabled && !hovered && !focused && !hidden && near;

  useEffect(() => {
    if (!running || !nextId) return;
    const timer = window.setTimeout(() => setSelectedId(nextId), ROTATION_MS);
    return () => window.clearTimeout(timer);
  }, [running, nextId, index, selectedId]);

  function move(step: number) {
    if (count < 2) return;
    const target = items[(index + step + count) % count];
    if (target) setSelectedId(target.manga.id);
  }

  if (!active) return null;
  const { manga, metric } = active;
  const artwork = manga.cover_url || manga.banner_url;
  return <div ref={ref} role="region" aria-roledescription="carrossel" aria-label="Obras em alta"
    data-testid="trending-carousel" data-active-rank={index + 1} data-autoplay={running ? "running" : "paused"}
    className="eternal-trending-carousel relative isolate min-w-0 rounded-2xl"
    onPointerDownCapture={() => setFocused(false)}
    onFocusCapture={e => setFocused(e.target instanceof HTMLElement && e.target.matches(":focus-visible"))}
    onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}>
    {count > 1 && <div className="eternal-trending-playback absolute right-3 top-3 z-20">
      <button type="button" onClick={() => {
        setPlayback(playbackEnabled ? "paused" : "playing");
        // Explicit playback must not be blocked by focus left on its own button.
        setFocused(false);
      }}
        aria-label={playbackEnabled ? "Pausar rotação automática" : "Retomar rotação automática"}
        title={playbackEnabled ? "Pausar rotação automática" : "Retomar rotação automática"}
        className={control + " eternal-trending-playback-button"}>
        {playbackEnabled ? <Pause className="h-[18px] w-[18px]" aria-hidden/> : <Play className="h-[18px] w-[18px] fill-current" aria-hidden/>}
      </button>
    </div>}
    <div className="min-w-0" aria-live={running ? "off" : "polite"} aria-atomic="true"
      onPointerEnter={e => { if (e.pointerType === "mouse" || e.pointerType === "pen") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}>
      <div key={manga.id} role="group" aria-roledescription="slide" aria-label={`${index + 1} de ${count}`}
        data-motion={allowMotion ? "on" : "off"} className="eternal-trending-slide">
        <Link to="/obra/$slug" params={{ slug: manga.slug }} aria-label={"Ver obra em alta: " + manga.title}
          className="eternal-trending-work group relative isolate flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl">
          <TrendArtwork key={artwork ?? "none"} src={artwork}/>
          <span className="eternal-trending-scrim" aria-hidden="true"/>
          <span className="eternal-trending-rank relative z-[1] flex flex-col items-start self-start" data-first={index === 0 ? "true" : "false"}>
            <span className="eternal-trending-rank-label text-xs font-semibold">Posição</span>
            <span className="eternal-trending-position font-display font-bold leading-[.86] tabular-nums" aria-label={`Posição ${index + 1}`}><span aria-hidden="true" className="eternal-trending-hash">#</span>{String(index + 1).padStart(2, "0")}</span>
          </span>
          <span className="eternal-trending-copy relative z-[1] flex min-w-0 items-end gap-3">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="eternal-trending-genres line-clamp-1 text-xs font-medium">{manga.genres?.slice(0, 2).map(genre => genre.name).join(" · ") || TYPE_LABEL[manga.type]}</span>
              <strong title={manga.title} className="eternal-trending-title mt-1 line-clamp-3 break-words font-display text-xl font-bold leading-tight">{manga.title}</strong>
              <span className="eternal-trending-metric mt-2 block break-words text-xs font-medium leading-relaxed">{metric}</span>
            </span>
            <span aria-hidden="true" className="eternal-trending-open grid h-11 w-11 shrink-0 place-items-center rounded-full"><ArrowUpRight className="h-5 w-5"/></span>
          </span>
        </Link>
      </div>
    </div>
    {count > 1 && <div className="eternal-trending-toolbar flex min-w-0 items-center gap-2 px-2 py-2">
      <button type="button" aria-label="Obra anterior" className={control} onClick={() => move(-1)}><ChevronLeft className="h-5 w-5" aria-hidden/></button>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
        <div aria-hidden="true" className="flex min-w-0 items-center gap-1.5">
          {items.map(({ manga: item }, position) => <span key={item.id} data-active={position === index ? "true" : "false"} className="eternal-trending-segment"><span className="eternal-trending-segment-fill"/></span>)}
        </div>
        <span className="eternal-trending-count text-center text-[11px] font-medium tabular-nums" aria-label={`Obra ${index + 1} de ${count}${!playbackEnabled ? ", modo manual" : hovered ? ", pausado na obra" : focused ? ", pausado no teclado" : ""}`}>{index + 1} / {count}{!playbackEnabled ? " · Modo manual" : hovered ? " · Pausado na obra" : focused ? " · Pausado no teclado" : ""}</span>
      </div>
      <button type="button" aria-label="Próxima obra" className={control} onClick={() => move(1)}><ChevronRight className="h-5 w-5" aria-hidden/></button>
    </div>}
  </div>;
}
