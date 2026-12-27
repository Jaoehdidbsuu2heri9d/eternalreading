import { useCallback, useEffect, useRef, useState } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import type { PerformanceMode } from "@/lib/performance";

const guard = "eternal-profile-cinema-until";
function blocked() {
  const navigation = performance.getEntriesByType("navigation")[0] as
    PerformanceNavigationTiming | undefined;
  if (
    navigation?.type === "reload" ||
    (document as Document & { wasDiscarded?: boolean }).wasDiscarded
  )
    return true;
  try {
    return Number(sessionStorage.getItem(guard)) > Date.now();
  } catch {
    return true;
  }
}

// Start with local artwork. Only promote once per visit, never oscillate after a slowdown.
export function useProfilePerformance(active: boolean, inView = true) {
  const { device, mode, preference, frameMotion, hidden, ready } = usePerformance();
  const [level, setLevel] = useState<PerformanceMode>("balanced");
  const attempted = useRef(false);
  const animate =
    active &&
    ready &&
    !device.reducedMotion &&
    frameMotion !== "off" &&
    mode !== "light" &&
    !device.saveData &&
    (device.memory ?? 8) > 4 &&
    (device.cores ?? 8) > 4;
  const eligible =
    preference !== "balanced" &&
    (device.cores ?? 0) >= 6 &&
    (device.memory === undefined || device.memory >= 8);

  // Suspend sampling in the background without losing the measured quality.
  if ((!animate || (!eligible && level === "full")) && level !== "balanced") setLevel("balanced");

  useEffect(() => {
    if (!animate || hidden || !inView || level === "light") return;
    let quality: PerformanceMode = level;
    let probe = eligible && !attempted.current && !blocked();
    let start = 0,
      previous = 0,
      frames = 0,
      slow = 0,
      peak = 0,
      id = 0;
    function sample(now: number) {
      if (document.hidden) return;
      if (!start) start = previous = now;
      else frames++;
      const gap = now - previous;
      previous = now;
      peak = Math.max(peak, gap);
      const elapsed = now - start;
      if (elapsed >= 600 || gap >= 250) {
        const fps = (frames * 1000) / elapsed;
        slow = fps < (quality === "full" ? 35 : 24) ? slow + 1 : 0;
        if (gap >= 250 || slow >= 2) {
          probe = false;
          slow = 0;
          quality = quality === "full" ? "balanced" : "light";
          setLevel(quality);
          if (quality === "light") return;
        } else if (probe) {
          probe = false;
          if (fps >= 48 && peak < 90) {
            // An interrupted tab leaves this short cooldown behind, including on renderer loss.
            try {
              sessionStorage.setItem(guard, String(Date.now() + 300000));
              attempted.current = true;
              quality = "full";
              setLevel(quality);
            } catch {
              /* Stay balanced without crash recovery storage. */
            }
          }
        }
        start = now;
        frames = peak = 0;
      }
      id = requestAnimationFrame(sample);
    }
    id = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(id);
  }, [animate, eligible, inView, level, hidden]);

  useEffect(() => {
    return () => {
      if (attempted.current) {
        attempted.current = false;
        try {
          sessionStorage.removeItem(guard);
        } catch {
          /* Expires automatically. */
        }
      }
    };
  }, [active]);

  if (!animate || hidden || !inView) return "light";
  return level === "full" && !eligible ? "balanced" : level;
}

// The intro owns the screen. After it finishes, release the portrait, cover and
// scene in sequence. A slowdown or a hidden tab cancels all pending starts.
export function useProfileLayers(mobile: boolean, enabled: boolean, coverNear: boolean, cardNear: boolean) {
  const { hidden, ready } = usePerformance();
  const quality = useProfilePerformance(mobile && enabled, coverNear || cardNear);
  const [entered, setEntered] = useState(false);
  const finishEntry = useCallback(() => setEntered(true), []);
  const [stage, setStage] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const full = quality === "full";
  const intro = full && !entered && coverNear;
  useEffect(() => {
    if (!intro) return;
    const interrupt = () => { if (document.hidden) finishEntry(); };
    document.addEventListener("visibilitychange", interrupt);
    return () => document.removeEventListener("visibilitychange", interrupt);
  }, [intro, finishEntry]);
  const playing = full && (entered || !coverNear);

  // Do not start a new entrance if the visitor already scrolled past the cover.
  if (full && !coverNear && !entered) setEntered(true);
  if (!playing && stage) setStage(0);
  useEffect(() => {
    if (!playing) return;
    const cover = window.setTimeout(() => setStage(1), 240);
    const scene = window.setTimeout(() => {
      setStage(2);
      setUnlocked(true);
    }, 700);
    return () => {
      window.clearTimeout(cover);
      window.clearTimeout(scene);
    };
  }, [playing]);

  return {
    quality, intro, finishEntry, unlocked,
    portrait: !mobile || (playing && cardNear),
    cover: ready && !hidden && coverNear && (!mobile || (playing && stage >= 1)),
    scene: !mobile || (playing && cardNear && stage >= 2),
  };
}
