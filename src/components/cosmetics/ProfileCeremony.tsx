import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import { useVisibleAnim } from "@/lib/cosmetics";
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
  const { mode, hidden, reducedMotion, ready, frameMotion } = usePerformance();
  const { ref, pausedClass } = useVisibleAnim<HTMLDivElement>();
  const motion =
    ready && !paused && !hidden && !reducedMotion && mode !== "light" && frameMotion !== "off";
  const claimed = useRef(false);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!enter || !motion || claimed.current) return;
    const frame = requestAnimationFrame(() => {
      claimed.current = true;
      if (visitorKey) {
        const key = "aura:arrival:" + visitorKey;
        try {
          const last = Number(sessionStorage.getItem(key));
          if (last > 0 && Date.now() - last < 60000) return;
          sessionStorage.setItem(key, String(Date.now()));
        } catch {
          /* Private browsing still plays once per mount. */
        }
      }
      setShow(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [motion, enter, visitorKey]);
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(() => setShow(false), 1950);
    return () => clearTimeout(timer);
  }, [show]);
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
    <div
      ref={ref}
      aria-hidden
      className={"profile-ceremony " + pausedClass}
      style={{ color: set?.accent ?? color }}
      data-set={set?.slug}
      data-play={motion}
    >
      {show && (
        <div className="ceremony-entrance" data-arrival={kind ?? "star"}>
          <b />
          <b />
          <span />
          {Array.from({ length: mode === "full" ? 12 : 6 }, (_, i) => (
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
  );
}
