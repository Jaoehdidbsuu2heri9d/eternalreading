import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { CreatorEmblem } from "../creator/CreatorNotice";
import { usePerformance } from "../PerformanceProvider";
import type { Encounter } from "../EternalAnomaly";
import { Boss, supreme } from "./Boss";
import "./supreme.css";

function Lance() {
  return (
    <svg viewBox="0 0 320 190" className="spear-blade" aria-hidden>
      <g transform="rotate(32 160 95)" stroke="#fff9c7" strokeLinejoin="round">
        <path d="M156 -26h8v141h-8z" fill="#59caff" />
        <path d="M160 185l-16-76 16-25 16 25Z" fill="#ffe28d" />
        <path d="M160 178l-7-69 7-19 7 19Z" fill="#ebfdff" />
        <path d="M160 139l-36-70 29 27 7-32 7 32 29-27Z" fill="#538ad0" />
        <path d="M160 122l-11-19 11-26 11 26Z" fill="#bafcff" strokeWidth="3" />
        <path d="M160 88v23m-17-11h34" stroke="white" strokeWidth="2" />
      </g>
    </svg>
  );
}

export function SpearScene({
  uid,
  event,
  manual = false,
  reader = false,
  hideReminder = false,
}: {
  uid: string;
  event: Encounter;
  manual?: boolean;
  reader?: boolean;
  hideReminder?: boolean;
}) {
  const qc = useQueryClient();
  const { mode, reducedMotion, protectedMode } = usePerformance();
  const victory = !!event.spearVictory;
  const armed = event.spear === "armed";
  const [open, setOpen] = useState(false);
  const [invited, invite] = useState(false);
  const breach = !victory && !armed && !invited;
  const storage =
    "creator-spear:" +
    uid +
    ":" +
    (event.spearVictory ?? event.id) +
    (victory ? ":victory" : ":breach");

  useEffect(() => {
    if (manual || armed) return;
    try {
      if (localStorage.getItem(storage)) return;
    } catch {
      /* Private mode can disable storage. */
    }
    // Wait for chapter confirmation and other RPG notices without polling the server.
    const observer = new MutationObserver(show);
    function stop() {
      observer.disconnect();
      document.removeEventListener("visibilitychange", show);
    }
    function show() {
      if (document.hidden || document.querySelector('[role="dialog"],[role="alertdialog"]')) return;
      if (reader && !document.querySelector("[data-chapter-confirmed]")) return;
      stop();
      try {
        localStorage.setItem(storage, "1");
      } catch {
        /* Session only. */
      }
      setOpen(true);
    }
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-chapter-confirmed"],
    });
    document.addEventListener("visibilitychange", show);
    show();
    return stop;
  }, [manual, reader, armed, storage]);

  useEffect(() => {
    if (!open || !breach || reducedMotion) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) invite(true);
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [open, breach, reducedMotion]);

  const accept = useMutation({
    retry: false,
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("accept_creator_spear", { p_encounter: event.id });
      const result = data as unknown as Encounter;
      if (error || result?.id !== event.id || result.spear !== "armed")
        throw new Error("Pacto indisponível");
    },
    onSuccess: () => {
      qc.setQueryData<Encounter>(["eternal-anomaly", uid], (old) =>
        old?.id === event.id && old.spear === "breach" ? { ...old, spear: "armed" } : old,
      );
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ["eternal-anomaly", uid] }),
  });
  const close = () => setOpen(false);
  if (!open)
    return manual || (!reader && !hideReminder && !victory && !armed) ? (
      <button
        type="button"
        className={manual ? "supreme-action" : "rift-notice supreme-reminder"}
        onClick={() => {
          invite(true);
          setOpen(true);
        }}
      >
        {victory ? "Rever a queda de Nêmesis" : "Pacto do Criador"}
      </button>
    ) : null;

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !accept.isPending) close();
      }}
    >
      <DialogContent
        className="cr-notice spear-notice"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus({ preventScroll: true });
        }}
        data-tone={breach ? "rose" : "sky"}
        data-motion={reducedMotion ? "off" : protectedMode ? "light" : mode}
        data-breach={breach}
        data-victory={victory}
      >
        <div className="cr-transmission">
          [ {breach ? "Alerta do sistema" : victory ? "Ruptura selada" : "Mensagem do Criador"} ]
        </div>
        {breach || victory ? (
          <div className="spear-battle">
            <Boss name={supreme} phase={5} />
            {victory ? <Lance /> : <strong>∞ PV</strong>}
          </div>
        ) : (
          <CreatorEmblem />
        )}
        <DialogTitle className="cr-heading">
          {breach
            ? "Hackeando o sistema…"
            : victory
              ? "Nêmesis caiu"
              : armed
                ? "Lança do Criador"
                : "Pacto do Criador"}
        </DialogTitle>
        <DialogDescription className="cr-detail" aria-live="polite">
          {breach
            ? "Nêmesis está com vida infinita. Todos os ataques comuns foram bloqueados."
            : victory
              ? "A Lança do Criador atravessou a barreira de vida infinita. O último capítulo dessa batalha foi escrito por vocês."
              : armed
                ? "Pacto aceito. Valide um capítulo novo antes dos outros portadores para desferir o golpe final."
                : "O Criador quer que você aceite o pacto. O primeiro portador a validar um capítulo novo destruirá Nêmesis."}
        </DialogDescription>
        {!breach && !armed && !victory && (
          <blockquote>“Eu te concedo a força da minha lança. Perfure o infinito.”</blockquote>
        )}
        {accept.isError && (
          <p role="alert">Não consegui confirmar o pacto. Confira a batalha e tente novamente.</p>
        )}
        {breach ? (
          <button key="listen" className="cr-primary" onClick={() => invite(true)}>
            Ouvir o Criador
          </button>
        ) : victory ? (
          <Link className="cr-primary" to="/rpg" hash="anomalia" onClick={close}>
            Ver recompensas
          </Link>
        ) : armed ? (
          <button className="cr-primary" onClick={close}>
            Continuar
          </button>
        ) : (
          <button
            className="cr-primary"
            key="accept"
            disabled={accept.isPending}
            onClick={() => accept.mutate()}
          >
            {accept.isPending ? "Confirmando…" : "Aceitar pacto"}
          </button>
        )}
        {!armed && (
          <button type="button" disabled={accept.isPending} className="cr-later" onClick={close}>
            {victory ? "Fechar" : "Ver depois no RPG"}
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
