import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { parsePerformancePreference, PERFORMANCE_KEY, resolvePerformance, type DeviceSignals, type PerformanceMode, type PerformancePreference } from "@/lib/performance";

type PerformanceState = {
  ready: boolean; mode: PerformanceMode; preference: PerformancePreference;
  hidden: boolean; reducedMotion: boolean; setPreference: (value: PerformancePreference) => void;
};
const desktop: DeviceSignals = { mobile: false, saveData: false, reducedMotion: false };
const defaults: PerformanceState = { ready: true, mode: "full", preference: "auto", hidden: false, reducedMotion: false, setPreference: () => undefined };
const PerformanceContext = createContext<PerformanceState>(defaults);

export function PerformanceProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [preference, setPreferenceState] = useState<PerformancePreference>("auto");
  const [device, setDevice] = useState<DeviceSignals>(desktop);
  const [hidden, setHidden] = useState(false);
  const mode = resolvePerformance(preference, device);

  useEffect(() => {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: EventTarget & { saveData?: boolean } };
    const mobile = window.matchMedia("(max-width: 767px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setDevice({
      mobile: mobile.matches, saveData: nav.connection?.saveData === true,
      ...(typeof nav.deviceMemory === "number" && nav.deviceMemory > 0 ? { memory: nav.deviceMemory } : {}),
      ...(typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency > 0 ? { cores: nav.hardwareConcurrency } : {}),
      reducedMotion: motion.matches,
    });
    const visibility = () => setHidden(document.visibilityState === "hidden");
    try { setPreferenceState(parsePerformancePreference(window.localStorage.getItem(PERFORMANCE_KEY))); } catch { /* Optional device preference. */ }
    update(); visibility(); setReady(true);
    mobile.addEventListener?.("change", update);
    motion.addEventListener?.("change", update);
    nav.connection?.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    return () => {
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
    setPreferenceState(safe);
    try { window.localStorage.setItem(PERFORMANCE_KEY, safe); } catch { /* In-memory preference still works. */ }
  }, []);
  const value = useMemo(() => ({ ready, preference, mode, hidden, reducedMotion: device.reducedMotion, setPreference }), [ready, preference, mode, hidden, device.reducedMotion, setPreference]);
  return <PerformanceContext.Provider value={value}>{children}</PerformanceContext.Provider>;
}
export const usePerformance = () => useContext(PerformanceContext);
