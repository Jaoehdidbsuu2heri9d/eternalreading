import {HomeImage} from "@/components/home/HomeImage";
import { Fragment, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Pause,
  Play,
  ArrowDown,
  ArrowUp,
  Heart,
  Info,
  SlidersHorizontal,
  BookOpen,
} from "lucide-react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { colors, defaults, sections, shelves, type Layout, type Overview } from "@/lib/home-v3";
import type { Manga } from "@/lib/types";
import { usePerformance } from "@/components/PerformanceProvider";
import { observeNearViewport, useNearViewport } from "@/hooks/use-near-viewport";
import { useEffect, useLayoutEffect, useRef } from "react";

export type Tools = {
  catalog: Manga[];
  overview: Overview | undefined;
  last: Manga | undefined;
  layout: Layout;
  change: (next: Layout) => void;
  favorite: (id: string) => void;
  favorites: Set<string>;
  busy: boolean;
  share: () => void;
  sharingBusy: boolean;
  events: ReactNode;
  message: string;
  omit: string[];
};
export function Deferred({ children, margin = "500px" }: { children: ReactNode; margin?: string }) {
  const [ready, set] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ready && ref.current)
      return observeNearViewport(ref.current, margin, (visible) => {
        if (visible) set(true);
      });
    return undefined;
  }, [ready, margin]);
  return (
    <div ref={ref} style={{ minHeight: ready ? undefined : 230 }}>
      {ready && children}
    </div>
  );
}
function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((k) => k !== value) : [...list, value];
}
export function Customize({ tools: t }: { tools: Tools }) {
  const { layout: l, change } = t;
  const genres = new Map(
    t.catalog.flatMap((m) => m.genres?.map((g) => [g.slug, g.name] as const) ?? []),
  );
  function move(i: number, dir: number) {
    const order = [...l.order];
    order.splice(i + dir, 0, ...order.splice(i, 1));
    change({ ...l, order });
  }
  return (
    <Dialog>
      <DialogTrigger className="v3-action">
        <SlidersHorizontal size={16} />
        <span className="max-sm:sr-only">Personalizar</span>
      </DialogTrigger>
      <DialogContent className="max-h-[86dvh] overflow-y-auto">
        <DialogTitle>Seu início</DialogTitle>
        <DialogDescription>As preferências de tela ficam neste dispositivo.</DialogDescription>
        <label>
          <input
            type="checkbox"
            checked={l.compact}
            onChange={() => change({ ...l, compact: !l.compact })}
          />{" "}
          Visual compacto
        </label>
        <label>
          <input
            type="checkbox"
            checked={l.save}
            onChange={() => change({ ...l, save: !l.save })}
          />{" "}
          Economizar dados e reduzir efeitos
        </label>
        <label>
          Cor de destaque{" "}
          <select
            className="rounded-lg bg-secondary p-2"
            value={l.color}
            onChange={(e) => change({ ...l, color: e.target.value as Layout["color"] })}
          >
            {Object.entries(colors).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        {t.overview && (
          <label>
            <input
              type="checkbox"
              disabled={t.sharingBusy}
              checked={t.overview.sharing}
              onChange={t.share}
            />{" "}
            Compartilhar a última obra lida com amigos{" "}
            <small className="block text-muted-foreground">
              Só leituras validadas após ativar, por até 7 dias. Vale em todos os dispositivos.
            </small>
          </label>
        )}
        {t.message && <p role="status">{t.message}</p>}
        <details>
          <summary className="cursor-pointer font-bold">
            Gêneros favoritos ({l.genres.length})
          </summary>
          <div className="mt-2 flex flex-wrap gap-1">
            {[...genres].map(([k, v]) => (
              <button
                className="v3-action"
                key={k}
                aria-pressed={l.genres.includes(k)}
                onClick={() => change({ ...l, genres: toggle(l.genres, k) })}
              >
                {v}
              </button>
            ))}
          </div>
        </details>
        <div>
          {l.order.map((key, i) => (
            <div key={key} className="flex items-center gap-1 border-b border-border text-sm">
              <label className="flex min-h-11 flex-1 items-center gap-2">
                <input
                  type="checkbox"
                  checked={!l.hidden.includes(key)}
                  onChange={() => change({ ...l, hidden: toggle(l.hidden, key) })}
                />
                {sections[key]}
              </label>
              <button
                className="p-3 disabled:opacity-30"
                aria-label={"Subir " + sections[key]}
                disabled={!i}
                onClick={() => move(i, -1)}
              >
                <ArrowUp size={17} />
              </button>
              <button
                className="p-3 disabled:opacity-30"
                aria-label={"Descer " + sections[key]}
                disabled={i === l.order.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown size={17} />
              </button>
            </div>
          ))}
        </div>
        {l.dismissed.length > 0 && (
          <button className="v3-action" onClick={() => change({ ...l, dismissed: [] })}>
            Restaurar leituras ocultas ({l.dismissed.length})
          </button>
        )}
        <button className="v3-action" onClick={() => change(defaults)}>
          Restaurar layout padrão
        </button>
      </DialogContent>
    </Dialog>
  );
}
export function Favorite({ m, t, clone }: { m: Manga; t: Tools; clone?: boolean }) {
  const on = t.favorites.has(m.id);
  return (
    <button
      className="v3-action"
      tabIndex={clone ? -1 : undefined}
      disabled={t.busy}
      aria-label={(on ? "Remover dos favoritos: " : "Favoritar: ") + m.title}
      aria-pressed={on}
      onClick={() => t.favorite(m.id)}
    >
      <Heart size={18} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
export function Read({ m, t }: { m: Manga; t: Tools }) {
  const first = t.overview?.works[m.id]?.first;
  if (first == null) return null;
  return (
    <Link
      className="v3-action"
      to="/ler/$obra/$capitulo"
      params={{ obra: m.slug, capitulo: String(first) }}
    >
      <BookOpen size={16} />
      Ler do início
    </Link>
  );
}
function ShelfTrack({ top, count, blocked, children }: {
  top: boolean;
  count: number;
  blocked: boolean;
  children: (index: number, clone: boolean) => ReactNode;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>("0px", false, top);
  const track = useRef<HTMLDivElement>(null);
  const { ready, hidden, reducedMotion, protectedMode } = usePerformance();
  const touch = useRef({ x: 0, y: 0 });
  const [paused, pause] = useState(false);
  const [layout, measure] = useState({ stride: 0, extra: 0 });
  const auto = top && count > 1 && ready && !reducedMotion && !protectedMode;
  useEffect(() => {
    const box = ref.current, row = track.current;
    const first = row?.children[0], second = row?.children[1];
    if (!auto || !box || !first || !second) return;
    const observer = new ResizeObserver(() => {
      const stride = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
      if (stride > 0) measure({ stride, extra: Math.ceil(box.clientWidth / stride) });
    });
    observer.observe(box);
    observer.observe(first);
    return () => observer.disconnect();
  }, [auto, count, ref]);
  const rolling = auto && !paused && layout.stride > 0;
  const distance = count * layout.stride;
  const offset = useRef(0);
  function toggleMotion() {
    const row = track.current;
    if (!row) return;
    offset.current = paused ? row.scrollLeft : Math.max(0, row.parentElement!.getBoundingClientRect().left - row.getBoundingClientRect().left);
    pause(!paused);
  }
  useLayoutEffect(() => {
    const row = track.current;
    if (!row || !auto) return;
    if (paused) row.scrollLeft = offset.current;
    else if (rolling) {
      row.scrollLeft = 0;
      const motion = row.getAnimations()[0];
      if (motion) motion.currentTime = offset.current / 32 * 1000;
    }
  }, [auto, paused, rolling]);
  return (
    <>
      {auto && (
        <button type="button" className="ml-auto flex min-h-11 items-center gap-2 px-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
          onClick={toggleMotion}>
          {paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
          {paused ? "Retomar Top 10" : "Pausar Top 10"}
        </button>
      )}
      <div ref={ref} className="min-w-0 overflow-clip">
        <div ref={track} className="v3-scroll" data-rolling={rolling || undefined}
          style={rolling ? {
            "--lap": -distance + "px", animationDuration: distance / 32 + "s",
            animationPlayState: near && !hidden && !blocked ? "running" : "paused",
          } as React.CSSProperties : undefined}
          onFocus={e => { if (rolling && e.target.matches(":focus-visible")) pause(true); }}
          onTouchStart={e => {
            const point = e.touches[0];
            if (point) touch.current = { x: point.clientX, y: point.clientY };
          }}
          onTouchMove={e => {
            const point = e.touches[0];
            if (!rolling || !point) return;
            const dx = Math.abs(point.clientX - touch.current.x);
            if (dx > 8 && dx > Math.abs(point.clientY - touch.current.y)) toggleMotion();
          }}>
          {Array.from({ length: count + (rolling ? layout.extra : 0) },
            (_, i) => <Fragment key={i}>{children(i % count, i >= count)}</Fragment>)}
        </div>
      </div>
    </>
  );
}
export function Shelves({ t }: { t: Tools }) {
  const [selected, select] = useState<Manga | null>(null);
  const [tab, setTab] = useState("top");
  const [now] = useState(Date.now);
  const hour = new Date(now).getHours();
  const rows = shelves(t.catalog, t.overview, t.last, t.omit, hour < 6, t.layout.genres);
  const friends = t.overview?.friends ?? [];
  const shared = t.catalog.filter((m) => friends.some((f) => f.manga_id === m.id));
  if (shared.length) rows.push({ id: "friends", title: "Seus amigos estão lendo", items: shared });
  const row = rows.find((r) => r.id === tab) ?? rows[0];
  if (!row) return null;
  return (
    <section className="mt-7 min-w-0" aria-label="Estantes Eternal">
      <div className="v3-scroll mb-4">
        {rows.map((r) => (
          <button
            className="v3-action"
            key={r.id}
            aria-pressed={r.id === row.id}
            onClick={() => setTab(r.id)}
          >
            {r.title}
          </button>
        ))}
      </div>
      <ShelfTrack
        key={row.id}
        top={row.id === "top" && !t.layout.save}
        blocked={!!selected}
        count={row.items.length}
      >
        {(i, clone) => {
          const m = row.items[i]!;
          const s = t.overview?.works[m.id];
          const label = s?.exclusive
            ? "EXCLUSIVO"
            : s && s.gain > 0
              ? "HOT"
              : s && Date.parse(s.debut) > now - 7 * 86400000
                ? "NOVO"
                : null;
          return (
            <article className="v3-book" key={m.id} aria-hidden={clone || undefined}>
              {row.id === "top" && <b className="v3-place" data-rank={i+1}>{i + 1}</b>}
              <div className="v3-cover">
                <button
                  className="block size-full"
                  tabIndex={clone ? -1 : undefined}
                  aria-label={"Sinopse de " + m.title}
                  onClick={() => select(m)}
                >
                  {m.cover_url ? (
                    <HomeImage
                      className="size-full object-cover"
                      src={m.cover_url}
                      loading="lazy"
                      decoding="async"
                      alt=""
                    />
                  ) : (
                    <BookOpen className="mx-auto" />
                  )}
                  <Info
                    aria-hidden
                    size={18}
                    className="absolute bottom-2 left-2 rounded-full bg-black/75 text-white"
                  />
                </button>
                {label && <small>{label}</small>}
                <Favorite m={m} t={t} clone={clone} />
              </div>
              <Link
                to="/obra/$slug"
                params={{ slug: m.slug }}
                tabIndex={clone ? -1 : undefined}
                className="mt-2 line-clamp-2 text-sm font-bold"
              >
                {m.title}
              </Link>
              <p className="text-xs text-muted-foreground">
                {s && s.total + " caps. "}
                {row.id === "top"
                  ? m.views.toLocaleString("pt-BR") + " views"
                  : row.id === "hot"
                    ? "+" + s?.gain + " leituras em 24h"
                    : row.id === "gems"
                      ? "★ " + s?.score
                      : row.id === "friends"
                        ? friends
                            .filter((f) => f.manga_id === m.id)
                            .map((f) => "@" + f.username)
                            .join(", ")
                        : ""}
              </p>
            </article>
          );
        }}
      </ShelfTrack>
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) select(null);
        }}
      >
        {selected && (
          <DialogContent className="max-h-[85dvh] overflow-auto">
            <DialogTitle>{selected.title}</DialogTitle>
            <DialogDescription>
              {selected.synopsis || "Sinopse ainda não disponível."}
            </DialogDescription>
            <div className="flex flex-wrap gap-2">
              <Link className="v3-action" to="/obra/$slug" params={{ slug: selected.slug }}>
                Ver obra
              </Link>
              <Read m={selected} t={t} />
              <Favorite m={selected} t={t} />
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
