import { useEffect, useRef, useState } from "react";

type Entry = { observer: IntersectionObserver; callbacks: Map<Element, (visible: boolean) => void> };
const pools = new Map<string, Entry>();

/** Reuse one observer for all targets with the same margin. */
export function observeNearViewport(element: Element, margin: string, callback: (visible: boolean) => void) {
  if (typeof IntersectionObserver === "undefined") { callback(true); return () => undefined; }
  let entry = pools.get(margin);
  if (!entry) {
    const callbacks = new Map<Element, (visible: boolean) => void>();
    const observer = new IntersectionObserver((entries) => {
      for (const item of entries) callbacks.get(item.target)?.(item.isIntersecting);
    }, { rootMargin: margin });
    entry = { observer, callbacks };
    pools.set(margin, entry);
  }
  const pool = entry;
  pool.callbacks.set(element, callback);
  pool.observer.observe(element);
  return () => {
    pool.callbacks.delete(element);
    pool.observer.unobserve(element);
    if (!pool.callbacks.size) { pool.observer.disconnect(); if (pools.get(margin) === pool) pools.delete(margin); }
  };
}

export function useNearViewport<T extends Element>(margin = "100px", initial = false, enabled = true) {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(initial);
  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element) return;
    return observeNearViewport(element, margin, setNear);
  }, [margin, enabled]);
  return { ref, near: !enabled || near };
}
