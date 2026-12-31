import { tagBuild } from "./silent-update";
import { useEffect } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { era } from "./era";
type Signal =
  "blank" | "active" | "script" | "promise" | "image" | "sync" | "gpu" | "stall" | "discard";
const last = new Map<Signal, number>();
export function signal(kind: Signal, chapter?: string, page?: number) {
  if (!navigator.onLine || Date.now() - (last.get(kind) ?? 0) < 11000) return;
  last.set(kind, Date.now());
  if (kind !== "active") {
    const ua = navigator.userAgent,
      path = location.pathname;
    const platform = /Android/i.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : "PC";
    const browser = /; wv[);]/.test(ua)
      ? "WebView"
      : /Edg/.test(ua)
        ? "Edge"
        : /Firefox|FxiOS/.test(ua)
          ? "Firefox"
          : /Chrome|CriOS/.test(ua)
            ? "Chrome"
            : ua.includes("Safari")
              ? "Safari"
              : "Outro";
    const screen = path.startsWith("/perfil")
      ? "Perfil"
      : path.startsWith("/ler/")
        ? "Leitor"
        : path === "/ranking"
          ? "Ranking"
          : path === "/inicio"
            ? "Início"
            : path === "/rpg"
              ? "RPG"
              : "Outras";
    void era("signal", { kind, platform, browser, screen }).catch(() => {});
    if (kind === "blank") return;
  }
  const request = (supabase as SupabaseClient)
    .rpc("reader_signal", { p_kind: kind, p_chapter: chapter ?? null, p_page: page ?? null });
  if (kind === "active") tagBuild(request);
  void request.then(
    () => undefined,
    () => undefined,
  );
}
export function useFaultSignals(pathname: string) {
  // An empty document is observable. A compositor fault can leave the DOM intact.
  useEffect(() => {
    const check = () => {
      const main = document.querySelector("main");
      if (
        !document.hidden &&
        main &&
        !main.textContent?.trim() &&
        !main.querySelector("img,video,svg,canvas,[role=status],input")
      )
        signal("blank");
    };
    const timer = window.setTimeout(check, 10000);
    return () => window.clearTimeout(timer);
  }, [pathname]);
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
