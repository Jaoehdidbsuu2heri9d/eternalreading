import { useEffect, useState } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import { useNearViewport } from "./use-near-viewport";

export function useVisibleClock<T extends HTMLElement>(interval: number) {
  const { hidden } = usePerformance();
  const { ref, near } = useNearViewport<T>();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (hidden || !near) return;
    const sync = () => setNow(Date.now());
    const first = window.setTimeout(sync, 0);
    const timer = window.setInterval(sync, interval);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [near, hidden, interval]);
  return { now, ref };
}
