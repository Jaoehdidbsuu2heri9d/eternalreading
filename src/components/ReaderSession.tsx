import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { fetchChapterPages } from "@/lib/api";
import { currentRoom } from "@/lib/peers";
import { formatChapterNumber } from "@/lib/format";
import type { Chapter, Profile } from "@/lib/types";
import { AnomalyNotice } from "./EternalAnomaly";
import { AchievementUnlockToast } from "./AchievementUnlockToast";
import { ReaderContext, useReaderOptions, useReaderPreferences } from "@/hooks/use-reader-options";

export function ReaderSession({
  uid,
  profile,
  children,
}: {
  uid: string;
  profile: Profile | null | undefined;
  children: ReactNode;
}) {
  const options = useReaderPreferences(uid);
  return (
    <ReaderContext.Provider value={options}>
      {children}
      {!options.quiet && uid && <AnomalyNotice key={uid} uid={uid} reader />}
      {!options.quiet && <AchievementUnlockToast userId={uid} profile={profile} />}
    </ReaderContext.Provider>
  );
}

export function ReaderSwitches() {
  const options = useReaderOptions();
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {(
        [
          ["quiet", "Só leitura", "Sem avisos de RPG ou baús. Suas recompensas ficam salvas."],
          ["marathon", "Maratona", "Avança em 8 segundos com o aviso visível. Você pode cancelar."],
          ["economy", "Poupar dados", "Prioriza as páginas visíveis. Automático em redes lentas."],
        ] as const
      ).map(([key, label, detail]) => (
        <button
          key={key}
          type="button"
          role="switch"
          aria-label={label}
          aria-checked={options[key]}
          disabled={key === "economy" && options.automatic}
          onClick={() => options.toggle(key)}
          className="rounded-xl border border-border bg-card p-3 text-left aria-checked:border-primary/60 aria-checked:bg-primary/10"
        >
          <span className="flex items-center justify-between gap-2 text-sm font-semibold">
            {label}
            <span className="text-xs text-primary">
              {key === "economy" && options.automatic
                ? "Automático"
                : options[key]
                  ? "Ativado"
                  : "Desativado"}
            </span>
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">{detail}</span>
        </button>
      ))}
    </div>
  );
}

// Only mounted after the server confirms this chapter. Never start a reading session by prefetching.
export function MarathonNext({
  uid,
  slug,
  current,
  next,
  flush,
}: {
  uid: string;
  slug: string;
  current: string;
  next: Chapter;
  flush: () => void;
}) {
  const { economy } = useReaderOptions();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [seconds, setSeconds] = useState(8);
  const bar = useRef<HTMLDivElement>(null);
  const canceled = seconds === 0;
  useEffect(() => {
    if (canceled || economy || !navigator.onLine || currentRoom(uid, current)) return;
    void qc.prefetchQuery({
      queryKey: ["pages", next.id],
      queryFn: () => fetchChapterPages(next.id),
      staleTime: 300000,
      retry: false,
    });
  }, [canceled, economy, qc, uid, current, next.id]);
  useEffect(() => {
    if (canceled || !bar.current) return;
    let remaining = 8;
    const tick = window.setInterval(() => {
      const button = bar.current?.querySelector("button");
      const rect = button?.getBoundingClientRect();
      const blocked =
        document.hidden ||
        !navigator.onLine ||
        !rect ||
        rect.top < 0 ||
        rect.bottom > innerHeight ||
        !button?.contains(
          document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2),
        ) ||
        !!document.querySelector(
          '[role="dialog"],[role="alertdialog"],[aria-expanded="true"][aria-label="Configurações do leitor"]',
        ) ||
        document.activeElement?.matches("textarea,input,select,[contenteditable=true]") ||
        currentRoom(uid, current);
      if (blocked) {
        remaining = 8;
        setSeconds(8);
        return;
      }
      if (--remaining > 0) {
        setSeconds(remaining);
        return;
      }
      window.clearInterval(tick);
      flush();
      void navigate({
        to: "/ler/$obra/$capitulo",
        params: { obra: slug, capitulo: String(next.number) },
      });
    }, 1000);
    return () => window.clearInterval(tick);
  }, [current, uid, next.number, slug, navigate, flush, canceled]);
  return (
    <div
      ref={bar}
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm"
    >
      {seconds > 0 ? (
        <>
          <strong>
            Cap. {formatChapterNumber(next.number)} em {seconds}s
          </strong>
          <button
            type="button"
            onClick={() => setSeconds(0)}
            className="min-h-11 px-3 font-semibold text-primary"
          >
            Ficar aqui
          </button>
        </>
      ) : (
        <span>Avanço automático cancelado neste capítulo.</span>
      )}
    </div>
  );
}
