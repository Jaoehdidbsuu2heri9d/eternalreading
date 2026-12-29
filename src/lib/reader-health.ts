import { useEffect } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
type Signal = "active" | "script" | "promise" | "image" | "sync" | "gpu" | "stall" | "discard";
const last = new Map<Signal, number>();
export function signal(kind: Signal, chapter?: string, page?: number) {
  if (!navigator.onLine || Date.now() - (last.get(kind) ?? 0) < 11000) return;
  last.set(kind, Date.now());
  void (supabase as SupabaseClient)
    .rpc("reader_signal", { p_kind: kind, p_chapter: chapter ?? null, p_page: page ?? null })
    .then(
      () => undefined,
      () => undefined,
    );
}
export function useFaultSignals() {
  useEffect(() => {
    const script = () => signal("script"),
      promise = () => signal("promise");
    window.addEventListener("error", script);
    window.addEventListener("unhandledrejection", promise);
    return () => {
      window.removeEventListener("error", script);
      window.removeEventListener("unhandledrejection", promise);
    };
  }, []);
}
export function useReadingPulse(chapter: string) {
  useEffect(() => {
    const ping = () => {
      if (!document.hidden) signal("active", chapter);
    };
    ping();
    const interval = setInterval(ping, 45000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [chapter]);
}
