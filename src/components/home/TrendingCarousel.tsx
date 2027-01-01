import {HomeImage} from "@/components/home/HomeImage";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { usePerformance } from "@/components/PerformanceProvider";
import { useNearViewport } from "@/hooks/use-near-viewport";
import type { HomeTrend } from "@/components/home/HomeScreen";
import { TYPE_LABEL } from "@/lib/types";

const SLIDE_MS = 10_000;
const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const control = "eternal-trending-control grid h-11 w-11 shrink-0 place-items-center rounded-full " + focus;

function TrendArtwork({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  return <span className="eternal-trending-artwork" aria-hidden="true">
    {src && !failed
      ? <HomeImage src={src} alt="" width={360} height={540} loading="lazy" decoding="async" onError={() => setFailed(true)} className="eternal-trending-cover"/>
      : <span className="eternal-trending-placeholder"><BookOpen className="h-12 w-12" aria-hidden/></span>}
  </span>;
}

/** The order and metrics come directly from the existing Radar/catalog selection. */
export function TrendingCarousel({ items, light=false }: { items: HomeTrend[]; light?:boolean }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playback, setPlayback] = useState<"auto" | "playing" | "paused">("auto");
  const [atSeam, setAtSeam] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const { ready, hidden, reducedMotion: reduced, protectedMode } = usePerformance();
  const reducedMotion = reduced || light || protectedMode;
  const { ref, near } = useNearViewport<HTMLDivElement>("0px", false);
  const index = Math.max(0, items.findIndex(({ manga }) => manga.id === selectedId));
  const active = items[index];
  const count = items.length;
  const nextId = items[(index + 1) % Math.max(1, count)]?.manga.id;
  const rolling = ready && count > 1 && !reducedMotion;
  const playbackEnabled = playback === "playing" || (playback === "auto" && !reducedMotion);
  const running = ready && count > 1 && playbackEnabled && !focused && !hidden && near;

  // The compositor moves the strip. Only update React when the dominant cover changes.
  useEffect(() => {
    const row = strip.current;
    if (!rolling || !row || !near || hidden || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < .5) continue;
        setAtSeam(entry.target === row.lastElementChild);
        setSelectedId(entry.target.getAttribute("data-work"));
      }
    }, { root: row.parentElement, threshold: .5 });
    for (const slide of row.children) observer.observe(slide);
    return () => observer.disconnect();
  }, [rolling, near, hidden, count]);

  // An explicit request in reduced-motion mode uses cuts, without sliding.
  useEffect(() => {
    if (rolling || !running || !nextId) return;
    const timer = window.setTimeout(() => setSelectedId(nextId), 5000);
    return () => window.clearTimeout(timer);
  }, [rolling, running, nextId, index]);

  function move(step: number) {
    const next = (index + step + count) % count;
    const motion = strip.current?.getAnimations()[0];
    if (motion) motion.currentTime = next * SLIDE_MS;
    setAtSeam(false);
    setSelectedId(items[next]!.manga.id);
  }

  if (!active) return null;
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
    <div className="min-w-0 overflow-clip rounded-t-2xl" aria-live={running ? "off" : "polite"}>
      <div ref={strip} className={rolling ? "eternal-trending-strip" : undefined}
        style={rolling ? { "--lap": -count * 100 + "%", animationDuration: count * SLIDE_MS + "ms",
          animationPlayState: running ? "running" : "paused" } as React.CSSProperties : undefined}>
      {(rolling ? [...items, items[0]!] : [active]).map(({manga, metric}, i) => {
        const position = rolling ? i % count : index;
        const artwork = manga.cover_url || manga.banner_url;
        const accessible = !rolling || i === (atSeam && index === 0 ? count : index);
        return <div key={i + manga.id} data-work={manga.id} aria-hidden={!accessible || undefined}
          role="group" aria-roledescription="slide" aria-label={`${position + 1} de ${count}`}
          data-motion="off" className="eternal-trending-slide">
        <Link to="/obra/$slug" params={{ slug: manga.slug }} tabIndex={accessible ? 0 : -1} aria-label={"Ver obra em alta: " + manga.title}
          className="eternal-trending-work group relative isolate flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl">
          <TrendArtwork key={artwork ?? "none"} src={artwork}/>
          <span className="eternal-trending-scrim" aria-hidden="true"/>
          <span className="eternal-trending-rank relative z-[1] flex flex-col items-start self-start" data-first={position === 0 ? "true" : "false"}>
            <span className="eternal-trending-rank-label text-xs font-semibold">Posição</span>
            <span className="eternal-trending-position font-display font-bold leading-[.86] tabular-nums" aria-label={`Posição ${position + 1}`}><span aria-hidden="true" className="eternal-trending-hash">#</span>{String(position + 1).padStart(2, "0")}</span>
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
        </div>;
      })}
      </div>
    </div>
    {count > 1 && <div className="eternal-trending-toolbar flex min-w-0 items-center gap-2 px-2 py-2">
      <button type="button" aria-label="Obra anterior" className={control} onClick={() => move(-1)}><ChevronLeft className="h-5 w-5" aria-hidden/></button>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
        <div aria-hidden="true" className="flex min-w-0 items-center gap-1.5">
          {items.map(({ manga: item }, position) => <span key={item.id} data-active={position === index ? "true" : "false"} className="eternal-trending-segment"><span className="eternal-trending-segment-fill"/></span>)}
        </div>
        <span className="eternal-trending-count text-center text-[11px] font-medium tabular-nums" aria-label={`Obra ${index + 1} de ${count}${!playbackEnabled ? ", modo manual" : focused ? ", pausado no teclado" : ""}`}>{index + 1} / {count}{!playbackEnabled ? " · Modo manual" : focused ? " · Pausado no teclado" : ""}</span>
      </div>
      <button type="button" aria-label="Próxima obra" className={control} onClick={() => move(1)}><ChevronRight className="h-5 w-5" aria-hidden/></button>
    </div>}
  </div>;
}
