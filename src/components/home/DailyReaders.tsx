import { sharedQuery } from "@/lib/cache/client";
import { snapshot, recoverRead, pollDelay } from "@/lib/optimized-reads";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ArrowUpRight, Pause, Play, Trophy } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import { UserAvatar, type FrameLike } from "@/components/UserAvatar";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { avatarStill } from "@/lib/media";
import { supabase } from "@/integrations/supabase/client";

type Reader = {
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_path: string | null;
  avatar_url: string | null;
  chapters_read: number;
  frame: FrameLike | null;
};

async function sign(bucket: string, paths: (string | null | undefined)[]) {
  const unique = [...new Set(paths.filter((path): path is string => !!path))];
  if (!unique.length) return new Map<string, string>();
  const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, 3600);
  return new Map((data ?? []).map((item) => [item.path, item.signedUrl]));
}

async function loadReaders(still: boolean, signal: AbortSignal) {
  const { data, error } = await sharedQuery(
    { kind: "daily" },
    (supabase as SupabaseClient).rpc("daily_reading_leaders").abortSignal(signal),
    signal,
  );
  if (error) throw error;
  const rows = ((data ?? []) as Reader[]).map(r =>
    still && r.avatar_path ? { ...r, avatar_path: avatarStill(r.avatar_path) } : r);
  const [avatars, frames] = await Promise.all([
    sign(
      "avatars",
      rows.map((r) => r.avatar_path),
    ),
    sign(
      "cosmetic-media",
      rows.map((r) => r.frame?.media_path),
    ),
  ]);
  return rows.map((r) => ({
    ...r,
    photo: avatars.get(r.avatar_path ?? "") || r.avatar_url,
    frame: r.frame?.media_path
      ? { ...r.frame, media_path: null, media_url: frames.get(r.frame.media_path) ?? null }
      : r.frame,
  }));
}

function Portrait({
  reader,
  active,
}: {
  reader: Awaited<ReturnType<typeof loadReaders>>[number];
  active: boolean;
}) {
  const { ref, near } = useNearViewport<HTMLSpanElement>("72px");
  return (
    <span ref={ref} className="inline-flex size-[42px] shrink-0">
      {near && (
        <UserAvatar
          username={reader.username}
          avatarUrl={reader.photo}
          size={42}
          showFrame={false}
          previewFrame={reader.frame}
          motionPaused={!active}
        />
      )}
    </span>
  );
}

const step = 176;
const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });

export function DailyReaders() {
  const { hidden, reducedMotion, protectedMode, device } = usePerformance();
  const still = reducedMotion || protectedMode || device.saveData;
  const { ref, near } = useNearViewport<HTMLElement>("150px");
  const [width, setWidth] = useState(0);
  const [paused, setPaused] = useState(false);
  const [day, setDay] = useState(() => date.format(new Date()));
  const active = near && !hidden;
  useEffect(() => {
    if (!active) return;
    const update = () => setDay(date.format(new Date()));
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, [active]);

  const { data: rows = [] } = useQuery({
    queryKey: ["daily-reading-leaders", day, still],
    queryFn: ({ signal }) => snapshot(request => loadReaders(still, request), signal),
    enabled: active,
    staleTime: 120000,
    refetchInterval: q => active ? pollDelay(180000, q.state.status === "error" ? 1 : 0) : false,
    ...recoverRead,
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const resize = () => setWidth(el.clientWidth);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  const moving = !reducedMotion && !protectedMode && rows.length > 0;
  // One extra viewport of links covers the seam. Only originals are keyboard targets.
  const extra = moving && !paused ? Math.ceil(width / step) : 0;
  const distance = step * rows.length;
  return (
    <section ref={ref} aria-label="Leitores do dia" className="daily-readers">
      {rows.length > 0 && (
        <>
          <div className="flex items-center gap-2">
            <Trophy size={17} className="text-amber-300" aria-hidden />
            <h2 className="mr-auto text-base font-bold tracking-tight sm:text-lg">
              Leitores do dia
            </h2>
            {moving && (
              <button
                className="grid size-11 place-items-center rounded-full hover:bg-secondary"
                aria-label={paused ? "Retomar leitores do dia" : "Pausar leitores do dia"}
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>
            )}
            <Link
              to="/ranking"
              className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              Ranking geral <ArrowUpRight size={15} aria-hidden />
            </Link>
          </div>
          <div className="daily-window" data-moving={extra > 0}>
            <div
              className="daily-track"
              style={
                {
                  "--reader-step": step + "px",
                  "--lap": -distance + "px",
                  animationDuration: distance / 32 + "s",
                  animationPlayState: active ? "running" : "paused",
                } as CSSProperties
              }
            >
              {Array.from({ length: rows.length + extra }, (_, index) => {
                const place = index % rows.length;
                const reader = rows[place]!;
                const clone = index >= rows.length;
                return (
                  <Link
                    key={index + reader.user_id}
                    to="/perfil/$username"
                    params={{ username: reader.username }}
                    tabIndex={clone ? -1 : 0}
                    aria-hidden={clone || undefined}
                    onFocus={(e) => {
                      if (moving && e.target.matches(":focus-visible")) setPaused(true);
                    }}
                    className="daily-reader"
                    data-rank={place + 1}
                  >
                    <Portrait reader={reader} active={active} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {reader.display_name || reader.username}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        <b>#{place + 1}</b> · {reader.chapters_read}{" "}
                        {reader.chapters_read === 1 ? "cap." : "caps."}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
