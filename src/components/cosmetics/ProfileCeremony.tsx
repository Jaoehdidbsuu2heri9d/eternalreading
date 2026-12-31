import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { Pause, Play, RotateCcw } from "lucide-react";
import { type Entrance, type SetInfo } from "@/lib/frame-style";
import { GoldCinema } from "./GoldCinema";
import { isBallHouse, isFilm, isGold } from "@/lib/supreme";
import { ProfileImpact, type ImpactOrigin } from "./ProfileImpact";
import "./ceremony.css";

// Mount above the profile (or the preview card), outside the clipped cover.
// Sample the portrait once at launch. Scrolling then moves the whole composition together.
function impactOrigin(cover: HTMLElement | null): ImpactOrigin | null {
  const host = cover?.closest<HTMLElement>(".reader-profile, .cosmetic-studio__profile");
  const avatar = host?.querySelector<HTMLElement>(
    "[data-arrival-anchor], .cosmetic-studio__avatar",
  );
  if (!host || !avatar) return null;
  const bounds = host.getBoundingClientRect();
  const portrait = avatar.getBoundingClientRect();
  return {
    host,
    x: portrait.left + portrait.width / 2 - bounds.left,
    y: portrait.top + portrait.height / 2 - bounds.top,
    size: portrait.width,
  };
}

// Profile entrances repeat while visible. Studio previews stay on demand.
export function ProfileCeremony({
  set,
  enter = false,
  visitorKey,
  edition,
  kind,
  paused = false,
  onFinish,
  color,
}: {
  set?: SetInfo | undefined;
  enter?: boolean;
  edition?: number | null | undefined;
  visitorKey?: string | undefined;
  kind?: Entrance | undefined;
  paused?: boolean;
  onFinish?: (() => void) | undefined;
  color?: string | undefined;
}) {
  const { mode, preference, hidden, reducedMotion, ready, frameMotion } = usePerformance();
  const { ref, near } = useNearViewport<HTMLDivElement>("0px", false, enter || !!set);
  const pausedClass = near && !hidden && !reducedMotion ? "" : "cos-paused";
  const motion =
    ready && !paused && !hidden && !reducedMotion && mode !== "light" && frameMotion !== "off";
  // Automatic economy mode uses fewer particles and a longer rest.
  const allowEntry =
    motion ||
    (ready &&
      !paused &&
      !hidden &&
      !reducedMotion &&
      preference === "auto" &&
      mode === "light" &&
      frameMotion !== "off");
  const [loop, setLoop] = useState(true);
  const last = useRef(0);
  const [play, setPlay] = useState<{ origin: ImpactOrigin; id: number } | null>(null);
  const finish = useCallback(() => {
    setPlay(null);
    onFinish?.();
  }, [onFinish]);
  const launch = useCallback(() => {
    const origin = impactOrigin(ref.current);
    if (!origin) return;
    last.current = performance.now();
    setPlay({ origin, id: last.current });
  }, [ref]);
  useEffect(() => {
    if (!enter || !allowEntry || !near || !loop || play) return;
    if ((!visitorKey || isGold(kind)) && last.current) return;
    const interval = isFilm(kind) ? 15000 : mode === "light" ? 12000 : 7000;
    const delay = last.current ? Math.max(0, interval - (performance.now() - last.current)) : 0;
    const timer = window.setTimeout(launch, delay);
    return () => window.clearTimeout(timer);
  }, [allowEntry, near, enter, loop, play, visitorKey, mode, kind, launch]);
  useEffect(() => {
    if (!play) return;
    // GoldCinema closes itself. Expire an interrupted screening even while the tab is hidden.
    const supreme = isBallHouse(kind) || kind === "sol" || kind === "lua" || kind === "nox";
    const timer = setTimeout(
      finish,
      isGold(kind) ? 9000 : isFilm(kind) ? 2600 : supreme ? 1650 : 1150,
    );
    return () => clearTimeout(timer);
  }, [play, kind, finish]);
  if (!set && !enter) return null;
  const motif =
    set?.slug === "baile-do-eclipse"
      ? "wings"
      : set?.slug === "mare-lunar"
        ? "moon"
        : set?.slug === "santuario-rubro"
          ? "maple"
          : "star";
  return (
    <>
      <div
        ref={ref}
        aria-hidden
        className={"profile-ceremony " + pausedClass}
        style={{ color: set?.accent ?? color }}
        data-set={set?.slug}
        data-play={motion}
        data-entrance={allowEntry}
        data-screening={play && allowEntry ? "true" : undefined}
        data-lite={mode === "light"}
      >
        {set?.slug === "ascensao-das-auras" && (
          <svg viewBox="0 0 150 48" className="ceremony-crown">
            <path
              d="M4 7L38 22 49 6 62 22 75 1 88 22 101 6 112 22 146 7 119 35 75 44 31 35ZM24 20L75 36 126 20"
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
            />
            <path d="M75 12L81 24 75 31 69 24Z" fill="#fff6bc" />
          </svg>
        )}
        {set && (
          <>
            <div className="ceremony-arc" />
            <div className="ceremony-arc ceremony-arc--second" />
            {Array.from({ length: mode === "full" ? 9 : 5 }, (_, i) => (
              <svg
                className="ceremony-token"
                key={i}
                viewBox="-16 -16 32 32"
                style={
                  {
                    left: 5 + i * (mode === "full" ? 11 : 21) + "%",
                    bottom: 6 + ((i * 13) % 32) + "%",
                    animationDelay: -i * 1.42 + "s",
                    "--turn": ((i % 3) - 1) * 27 + "deg",
                  } as CSSProperties
                }
              >
                {motif === "wings" ? (
                  <path d="M0 0C-8-15-19-12-10-1L-5 1Q-13 5-8 9Q-2 13 0 1Q3 13 8 9Q13 5 5 1L10-1C19-12 8-15 0 0M0-4V6" />
                ) : motif === "moon" ? (
                  <path d="M6-11A12 12 0 1 0 12 6A11 11 0 0 1 6-11" />
                ) : motif === "maple" ? (
                  <path d="M0-13 3-5 8-9 7-1 13-2 10 4 12 6 2 7 0 14-1 7-12 7-10 3-13-2-7-1-8-9-3-5Z" />
                ) : (
                  <path d="M0-13 3-3 13 0 3 3 0 13-3 3-13 0-3-3Z" />
                )}
              </svg>
            ))}
          </>
        )}
      </div>
      {play && allowEntry && isGold(kind) && (
        <GoldCinema house={kind} edition={edition} close={finish} />
      )}
      {play && allowEntry && near && !isGold(kind) && (
        <ProfileImpact
          key={play.id}
          origin={play.origin}
          color={color ?? set?.accent}
          kind={kind}
          lite={mode === "light"}
        />
      )}
      {enter && visitorKey && allowEntry && (
        <div className="absolute left-3 top-3 z-10 flex items-center rounded-full border border-white/20 bg-black/70 text-xs font-medium text-white">
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 hover:bg-white/10"
            onClick={launch}
          >
            <RotateCcw size={14} aria-hidden />
            Rever entrada
          </button>
          {!isGold(kind) && (
            <button
              type="button"
              className="grid size-11 place-items-center rounded-full hover:bg-white/10"
              aria-label={loop ? "Pausar repetição" : "Retomar repetição"}
              title={loop ? "Pausar repetição" : "Retomar repetição"}
              onClick={() => {
                if (loop) setPlay(null);
                else launch();
                setLoop(!loop);
              }}
            >
              {loop ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            </button>
          )}
        </div>
      )}
    </>
  );
}
