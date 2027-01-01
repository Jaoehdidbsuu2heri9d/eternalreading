import { signal } from "@/lib/reader-health";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  FRAME_MOTION_KEY,
  parseFrameMotion,
  type FrameMotionPreference,
  parsePerformancePreference,
  PERFORMANCE_KEY,
  resolvePerformance,
  type DeviceSignals,
  type PerformanceMode,
  type PerformancePreference,
} from "@/lib/performance";

type PerformanceState = {
  protectedMode: boolean;
  device: DeviceSignals;
  frameMotion: FrameMotionPreference;
  setFrameMotion: (value: FrameMotionPreference) => void;
  ready: boolean;
  mode: PerformanceMode;
  preference: PerformancePreference;
  hidden: boolean;
  reducedMotion: boolean;
  setPreference: (value: PerformancePreference) => void;
};
const desktop: DeviceSignals = { mobile: false, saveData: false, reducedMotion: false };
const defaults: PerformanceState = {
  protectedMode: false,
  device: desktop,
  frameMotion: "all",
  setFrameMotion: () => undefined,
  ready: true,
  mode: "full",
  preference: "auto",
  hidden: false,
  reducedMotion: false,
  setPreference: () => undefined,
};
const PerformanceContext = createContext<PerformanceState>(defaults);

export function PerformanceProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [preference, setPreferenceState] = useState<PerformancePreference>("auto");
  const [frameMotion, setFrameMotionState] = useState<FrameMotionPreference>("all");
  const [device, setDevice] = useState<DeviceSignals>(desktop);
  const [hidden, setHidden] = useState(false);
  const [protect, setProtect] = useState(false);
  const [cooling, setCooling] = useState(false);
  const mode = !ready || protect || cooling ? "light" : resolvePerformance(preference, device);

  // Keep emergency reductions local to this tab. A manual choice retries the requested quality.
  useEffect(() => {
    const fallback = () => { setProtect(true); signal("gpu"); };
    document.addEventListener("webglcontextlost", fallback, true);
    document.addEventListener("contextlost", fallback, true);
    return () => {
      document.removeEventListener("webglcontextlost", fallback, true);
      document.removeEventListener("contextlost", fallback, true);
    };
  }, []);

  useEffect(() => {
    if (hidden || protect ||
        typeof PerformanceObserver === "undefined" ||
        !PerformanceObserver.supportedEntryTypes?.includes("long-animation-frame")) return;
    // Only react to sustained stalls, without adding another animation loop.
    const stalls: number[] = [];
    // A brief CPU spike should not disable motion for the rest of the session.
    // Recover only after 30 visible seconds without another long frame.
    let recovery: number | undefined;
    const postpone = () => {
      clearTimeout(recovery);
      recovery = window.setTimeout(() => setCooling(false), 30_000);
    };
    if (cooling) postpone();
    const observer = new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (entry.duration < 120 || document.hidden) continue;
        if (cooling) postpone();
        stalls.push(entry.startTime);
        if (stalls.length > 5) stalls.shift();
        if (stalls.length === 5 && entry.startTime - stalls[0]! < 2000) {
          signal("stall");
          if (preference === "auto") {
            if (cooling) setProtect(true);
            else if (mode !== "light") setCooling(true);
          }
          observer.disconnect();
          break;
        }
      }
    });
    observer.observe({ type: "long-animation-frame" });
    return () => { clearTimeout(recovery); observer.disconnect(); };
  }, [hidden, device.mobile, mode, preference, cooling, protect]);

  useEffect(() => {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: EventTarget & { saveData?: boolean; effectiveType?: string };
    };
    const mobile = window.matchMedia("(max-width: 767px), (pointer: coarse) and (hover: none)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const next: DeviceSignals = {
        mobile: mobile.matches, saveData: nav.connection?.saveData === true || (mobile.matches && ["2g","slow-2g"].includes(nav.connection?.effectiveType ?? "")),
        ...(typeof nav.deviceMemory === "number" && nav.deviceMemory > 0 ? { memory: nav.deviceMemory } : {}),
        ...(typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency > 0 ? { cores: nav.hardwareConcurrency } : {}),
        reducedMotion: motion.matches,
      };
      setDevice(old => old.mobile === next.mobile && old.saveData === next.saveData &&
        old.reducedMotion === next.reducedMotion && old.cores === next.cores &&
        old.memory === next.memory ? old : next);
    };
    const visibility = () => setHidden(document.visibilityState === "hidden");
    let disposed = false;
    queueMicrotask(() => {
      if (disposed) return;
      try {
        setPreferenceState(parsePerformancePreference(window.localStorage.getItem(PERFORMANCE_KEY)));
        setFrameMotionState(parseFrameMotion(window.localStorage.getItem(FRAME_MOTION_KEY)));
      } catch { /* Optional device preferences. */ }
      if ((document as Document & { wasDiscarded?: boolean }).wasDiscarded) {
        setProtect(true);
        signal("discard");
      }
      update();
      visibility();
      setReady(true);
    });
    mobile.addEventListener?.("change", update);
    motion.addEventListener?.("change", update);
    nav.connection?.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      disposed = true;
      mobile.removeEventListener?.("change", update);
      motion.removeEventListener?.("change", update);
      nav.connection?.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    root.dataset["performance"] = mode;
    root.dataset["pageHidden"] = String(hidden);
    return () => { root.removeAttribute("data-performance"); root.removeAttribute("data-page-hidden"); };
  }, [ready, mode, hidden]);

  const setPreference = useCallback((value: PerformancePreference) => {
    const safe = parsePerformancePreference(value);
    setCooling(false);
    setProtect(false);
    setPreferenceState(safe);
    try { window.localStorage.setItem(PERFORMANCE_KEY, safe); } catch { /* In-memory preference still works. */ }
  }, []);
  const setFrameMotion = useCallback((value: FrameMotionPreference) => {
    const safe = parseFrameMotion(value);
    setFrameMotionState(safe);
    try {
      window.localStorage.setItem(FRAME_MOTION_KEY, safe);
    } catch {
      /* In-memory preference still works. */
    }
  }, []);
  const value = useMemo(
    () => ({
      protectedMode: protect,
      device,
      ready,
      mode,
      preference,
      hidden,
      reducedMotion: device.reducedMotion,
      setPreference,
      frameMotion,
      setFrameMotion,
    }),
    [protect, ready, mode, preference, hidden, device, setPreference, frameMotion, setFrameMotion],
  );
  return <PerformanceContext.Provider value={value}>{children}</PerformanceContext.Provider>;
}
export const usePerformance = () => useContext(PerformanceContext);

// Frames and banners keep moving in light mode with the smaller particle budget.
// Never override a graphics failure, background tab or reduced-motion preference.
export function CosmeticMotion({ children }: { children: ReactNode }) {
  const performance = usePerformance();
  const value = useMemo(() => {
    if (!performance.ready || performance.hidden || performance.protectedMode || performance.reducedMotion)
      return { ...performance, mode: "light" as const };
    return performance.mode === "light" ? { ...performance, mode: "balanced" as const } : performance;
  }, [performance]);
  return <PerformanceContext.Provider value={value}>{children}</PerformanceContext.Provider>;
}
