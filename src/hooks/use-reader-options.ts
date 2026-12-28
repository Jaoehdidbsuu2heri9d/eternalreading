import { createContext, useContext, useEffect, useState } from "react";
import { usePerformance } from "@/components/PerformanceProvider";

const defaults = { quiet: false, marathon: false, economy: false };
type Option = keyof typeof defaults;
export const ReaderContext = createContext({
  ...defaults,
  automatic: false,
  toggle: (_option: Option) => {},
});

export function useReaderOptions() {
  return useContext(ReaderContext);
}

export function useReaderPreferences(uid: string) {
  const key = "eternal-reader-options:" + uid;
  const [options, setOptions] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      return {
        quiet: saved?.quiet === true,
        marathon: saved?.marathon === true,
        economy: saved?.economy === true,
      };
    } catch {
      return defaults;
    }
  });
  const { device } = usePerformance();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const connection = (
      navigator as Navigator & { connection?: EventTarget & { effectiveType?: string } }
    ).connection;
    const update = () => setSlow(["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? ""));
    update();
    connection?.addEventListener?.("change", update);
    return () => connection?.removeEventListener?.("change", update);
  }, []);
  function toggle(option: Option) {
    const next = { ...options, [option]: !options[option] };
    setOptions(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Keep the session settings. */
    }
  }
  const automatic = device.saveData || slow;
  return { ...options, toggle, automatic, economy: options.economy || automatic };
}
