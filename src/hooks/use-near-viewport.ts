import { useCallback, useEffect, useRef, useState } from "react";

type Target = { handlers:Set<(visible:boolean)=>void>; visible:boolean | undefined };
type Entry = { observer: IntersectionObserver; callbacks: Map<Element, Target> };
const pools = new Map<string, Entry>();

/** Reuse one observer for all targets with the same margin. */
export function observeNearViewport(element: Element, margin: string, callback: (visible: boolean) => void) {
  if (typeof IntersectionObserver === "undefined") { callback(true); return () => undefined; }
  let entry = pools.get(margin);
  if (!entry) {
    const callbacks = new Map<Element, Target>();
    const observer = new IntersectionObserver((entries) => {
      for (const item of entries) {
        const target = callbacks.get(item.target);
        if (!target || target.visible === item.isIntersecting) continue;
        target.visible = item.isIntersecting;
        for (const handler of target.handlers) handler(item.isIntersecting);
      }
    }, { rootMargin: margin });
    entry = { observer, callbacks };
    pools.set(margin, entry);
  }
  const pool = entry;
  let target = pool.callbacks.get(element);
  if (!target) {
    target = { handlers: new Set(), visible: undefined };
    pool.callbacks.set(element, target);
    pool.observer.observe(element);
  }
  const handler = (visible:boolean) => callback(visible);
  target.handlers.add(handler);
  if (target.visible !== undefined) handler(target.visible);
  return () => {
    if (!target.handlers.delete(handler) || target.handlers.size) return;
    pool.callbacks.delete(element);
    pool.observer.unobserve(element);
    if (!pool.callbacks.size) { pool.observer.disconnect(); if (pools.get(margin) === pool) pools.delete(margin); }
  };
}

export function useNearViewport<T extends Element>(margin = "100px", initial = false, enabled = true) {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(initial);
  const notify = useCallback((visible:boolean) => setNear(visible), []);
  // Async content can attach or replace a node without changing the margin.
  const binding = useRef<{ element: T; margin: string; stop: () => void } | null>(null);
  useEffect(() => {
    const element = enabled ? ref.current : null;
    if (binding.current?.element === element && binding.current?.margin === margin) return;
    binding.current?.stop();
    binding.current = element ? { element, margin, stop: observeNearViewport(element, margin, notify) } : null;
  });
  useEffect(() => () => {
    binding.current?.stop();
    binding.current = null;
  }, []);
  return { ref, near: !enabled || near };
}

// React 19 ref cleanup removes detached surfaces from the shared observer.
// Never pause an entire screen, a dialog, or an animation controlling navigation.
export function motionSurface(element:Element|null){
 if(!element)return;
 const stop=observeNearViewport(element,"160px",near=>element.toggleAttribute("data-engine-idle",!near))
 return ()=>{stop();element.removeAttribute("data-engine-idle")}
}
