import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { RotateCcw } from "lucide-react";
import { type Aura, type SetInfo } from "@/lib/frame-style";
import "./ceremony.css";

// The entrance plays once per profile mount. Only the completed set loops.
export function ProfileCeremony({
  set,
  enter = false,
  visitorKey,
  kind,
  paused = false,
  color,
}: {
  set?: SetInfo | undefined;
  enter?: boolean;
  visitorKey?: string | undefined;
  kind?: Aura | undefined;
  paused?: boolean;
  color?: string | undefined;
}) {
  const { mode, preference, hidden, reducedMotion, ready, frameMotion } = usePerformance();
  const { ref, near } = useNearViewport<HTMLDivElement>("0px", false, enter || !!set);
  const pausedClass = near && !hidden && !reducedMotion ? "" : "cos-paused";
  const motion =
    ready && !paused && !hidden && !reducedMotion && mode !== "light" && frameMotion !== "off";
  // Automatic economy mode can afford a brief CSS entrance without enabling loops.
  const allowEntry =
    motion ||
    (ready &&
      !paused &&
      !hidden &&
      !reducedMotion &&
      preference === "auto" &&
      mode === "light" &&
      frameMotion !== "off");
  const arrivalKey = visitorKey && "aura:arrival:" + visitorKey;
  const claimed = useRef(false);
  const [play, setPlay] = useState(0);
  useEffect(() => {
    if (!enter || !allowEntry || !near || claimed.current) return;
    const frame = requestAnimationFrame(() => {
      claimed.current = true;
      if (arrivalKey) {
        try {
          const last = Number(sessionStorage.getItem(arrivalKey));
          if (last > 0 && Date.now() - last < 60000) return;
          sessionStorage.setItem(arrivalKey, String(Date.now()));
        } catch {
          /* Private browsing still plays once per mount. */
        }
      }
      setPlay(1);
    });
    return () => cancelAnimationFrame(frame);
  }, [allowEntry, near, enter, arrivalKey]);
  useEffect(() => {
    if (!play) return;
    const timer = setTimeout(() => setPlay(0), 1950);
    return () => clearTimeout(timer);
  }, [play]);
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
        data-lite={mode === "light"}
      >
        {play > 0 && (
          <div key={play} className="ceremony-entrance" data-arrival={kind ?? "star"}>
            <b />
            <b />
            <span />
            {Array.from({ length: mode === "full" ? 12 : mode === "light" ? 0 : 6 }, (_, i) => (
              <i
                key={i}
                style={{ left: ((i * 37) % 93) + 3 + "%", animationDelay: i * 0.022 + "s" }}
              />
            ))}
          </div>
        )}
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
      {enter && visitorKey && allowEntry && (
        <button
          type="button"
          className="absolute left-3 top-3 z-10 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-black/65 px-3 text-xs font-medium text-white hover:bg-black/85 focus-visible:ring-2 focus-visible:ring-white"
          onClick={() => {
            claimed.current = true;
            setPlay((n) => n + 1);
          }}
        >
          <RotateCcw size={14} aria-hidden />
          Rever entrada
        </button>
      )}
    </>
  );
}
