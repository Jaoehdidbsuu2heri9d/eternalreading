import { recoverRead, pollDelay } from "@/lib/optimized-reads";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { Bell } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { supabase } from "@/integrations/supabase/client";
import { pulse, chime, type Inbox, type Notice } from "@/lib/pulse";
import { lazy, Suspense } from "react";
import { NoticeList } from "./pulse/NoticeList";
const Delivery = lazy(() => import("./pulse/Delivery").then((m) => ({ default: m.Delivery })));
import { syncInboxOnce } from "@/lib/inbox-sync";
import { syncRadarNotifications } from "@/lib/radar-api";

/** Sino de notificações com lista suspensa. */
export function NotificationBell({ userId }: { userId?: string }) {
  const [live, setLive] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();
  const path = useLocation({ select: (l) => l.pathname });
  const reading = path.startsWith("/ler/");
  const last = useRef<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const didShow = useRef(false);
  useEffect(() => {
    if (!userId) return;
    // Coalesce campaigns and inbox changes. A hidden tab catches up on focus.
    let timer: ReturnType<typeof setTimeout> | undefined;
    function refresh() {
      if (timer !== undefined) return;
      timer = setTimeout(() => {
        timer = undefined;
        const refetchType = document.hidden ? "none" : "active";
        void qc.invalidateQueries({
          queryKey: ["notifications", userId],
          predicate: (query) => query.queryKey[2] !== "prefs",
          refetchType,
        });
        void qc.invalidateQueries({ queryKey: ["pulse-feed", userId], refetchType });
      }, 350);
    }
    let listening = true;
    const channel = supabase
      .channel("pulse-" + userId)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: "user_id=eq." + userId },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "pulse_revision" },
        refresh,
      )
      .subscribe(status => { if (listening) setLive(status === "SUBSCRIBED"); });
    return () => {
      listening = false;
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [qc, userId]);

  const list = useQuery({
    queryKey: ["notifications", userId],
    enabled: !!userId,
    staleTime: 20_000,
    refetchInterval: q => pollDelay(live && !open ? 90_000 : 60_000, q.state.status === "error" ? 1 : 0),
    ...recoverRead,
    queryFn: async () => {
      try {
        await qc.fetchQuery({
          queryKey: ["radar-sync", userId],
          queryFn: () => syncInboxOnce(userId!, syncRadarNotifications),
          staleTime: 45_000,
          retry: false,
        });
      } catch (error) {
        console.warn("Falha na sincronização do Radar:", error);
      }
      try {
        const inbox = await pulse<Inbox>("inbox");
        if (Array.isArray(inbox?.items)) return { ...inbox, legacy: false };
      } catch (e) {
        if (!(e instanceof Error && e.message.includes("0088"))) throw e;
      }
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return {
        items: (data ?? []).map((n) => ({ ...n, category: "system" as const, campaign: null })),
        legacy: true,
        unread: (data ?? []).filter((n) => !n.read).length,
        quiet: false,
        popup: null,
        sound: false,
      };
    },
  });
  const unread = list.data?.unread ?? 0;
  useEffect(() => {
    const d = list.data;
    if (!d) return;
    const first = d.items[0];
    if (
      first &&
      last.current !== null &&
      first.id !== last.current &&
      !first.read &&
      !reading &&
      !d.quiet &&
      d.sound &&
      document.visibilityState === "visible"
    )
      chime();
    last.current = first?.id ?? "";
    if (
      !reading &&
      !didShow.current &&
      !open &&
      !d.quiet &&
      d.popup &&
      path !== "/pulse" &&
      !document.querySelector("[role=dialog]")
    ) {
      const id = d.popup;
      const timer = window.setTimeout(() => {
        if (document.visibilityState === "visible" && !document.querySelector("[role=dialog]")) {
          didShow.current = true;
          setShown(id);
        }
      }, 500);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [list.data, reading, path, open]);
  async function legacy(n: Notice) {
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", n.id)
      .eq("user_id", userId!);
    if (error) throw error;
  }

  const markAll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("user_id", userId!)
        .eq("read", false);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  useEffect(() => {
    if (!open) return;
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector("button")?.focus();
      }
    };
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", dismiss);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      {userId && shown && !reading && path !== "/pulse" && !list.data?.quiet && (
        <Suspense fallback={null}>
          <Delivery key={shown} uid={userId} id={shown} />
        </Suspense>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="relative size-11"
        aria-label={`Notificações${unread ? ` (${unread} novas)` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Bell className="h-5 w-5" aria-hidden />
        {unread > 0 && (
          <span
            key={unread}
            className="motion-safe:animate-in motion-safe:zoom-in gradient-eternal absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-primary-foreground"
          >
            {unread}
          </span>
        )}
      </Button>
      {open && (
        <div className="surface-panel fixed right-2 top-[calc(4rem+env(safe-area-inset-top))] sm:absolute sm:right-0 sm:top-12 z-50 w-[min(20rem,calc(100vw_-_2rem))] overflow-hidden rounded-2xl shadow-2xl">
          <div className="flex items-center justify-between border-b border-border p-3">
            <p className="text-sm font-semibold">Notificações</p>
            {unread > 0 && (
              <button className="text-xs text-primary" onClick={() => markAll.mutate()}>
                Marcar como lidas
              </button>
            )}
          </div>
          <div className="max-h-[min(50dvh,calc(100dvh-12rem))] overflow-y-auto overscroll-contain">
            {list.isPending ? (
              <p className="p-4 text-sm">Carregando avisos…</p>
            ) : list.isError ? (
              <p role="alert" className="p-4 text-sm">
                Falha ao carregar avisos.
              </p>
            ) : !list.data.items.length ? (
              <p className="p-4 text-sm">Nada por aqui ainda.</p>
            ) : (
              <NoticeList
                items={list.data.items}
                close={() => setOpen(false)}
                {...(list.data.legacy ? { legacy } : {})}
              />
            )}
            {markAll.isError && <p role="alert">Falha ao marcar avisos.</p>}
          </div>
          <Link
            to="/pulse"
            onClick={() => setOpen(false)}
            className="block border-t border-border p-3 text-center text-sm font-bold text-primary"
          >
            Eternal Pulse · Notícias e correio →
          </Link>
        </div>
      )}
    </div>
  );
}
