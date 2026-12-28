import { useState, type CSSProperties } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Crown, MoonStar, Swords, Shield, Zap, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AwakeningSigil } from "./EternalSystem";
import { usePerformance } from "./PerformanceProvider";

import { rarities, tones } from "@/lib/reading-drops";
const symbols = {
  active: Swords,
  passive: Shield,
  ultimate: Zap,
  exclusive: Sparkles,
  class: Crown,
};
type Discovery = { code: string; name: string; rarity: number; kind: keyof typeof symbols };
export type ReadingDrop = { id: string; goal: number; items: [Discovery, ...Discovery[]] };

function chime() {
  try {
    if (localStorage.getItem("eternal-drop-sound") !== "on") return;
    const ctx = new AudioContext(),
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.frequency.value = 740;
    gain.gain.value = 0.045;
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
    osc.connect(gain).connect(ctx.destination);
    osc.onended = () => void ctx.close();
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    /* Som opcional */
  }
}
export function ReadingDropDialog({
  uid,
  drop,
  close,
}: {
  uid: string;
  drop: ReadingDrop;
  close: () => void;
}) {
  const qc = useQueryClient();
  const { mode, reducedMotion, protectedMode, hidden } = usePerformance();
  const motion = mode !== "light" && !reducedMotion && !protectedMode && !hidden;
  const [main, ...others] = drop.items;
  const isClass = main.kind === "class";
  const [started, setStarted] = useState(false);
  const accept = useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase as SupabaseClient).rpc("accept_reading_drop", {
        p_id: drop.id,
      });
      if (error || data !== true) throw new Error("Não foi possível aceitar.");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["system-v2", uid] });
    },
  });
  const done = accept.isSuccess;
  const title = isClass ? "Classe" : "Habilidade";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !accept.isPending) close();
      }}
    >
      <DialogContent
        className="es-window es-reading"
        data-motion={motion}
        style={{ "--es": tones[main.rarity] } as CSSProperties}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus({ preventScroll: true });
        }}
      >
        <div className="es-label">[ Notificação do Sistema ]</div>
        <DialogDescription className="text-sm text-slate-200">
          {done
            ? "Seu despertar foi salvo no Eternal RPG."
            : isClass
              ? "Uma entidade superior reconheceu sua existência."
              : "O Sistema detectou uma nova habilidade na sua leitura."}
        </DialogDescription>
        <AwakeningSigil
          key={String(done)}
          Icon={main.code === "abyss" ? MoonStar : symbols[main.kind]}
          wings={Math.min(6, main.rarity)}
        />
        <DialogTitle className="text-balance text-2xl font-black uppercase text-white sm:text-3xl">
          {main.name}
        </DialogTitle>
        <div className="es-rank text-sm">Raridade — {rarities[main.rarity]}</div>
        <p className="text-sm text-slate-100" role="status">
          {done ? title + " adquirida" : title + " desbloqueada"}
          {others.length > 0 &&
            " com " +
              (others.length === 3
                ? "três habilidades exclusivas"
                : others.length === 1
                  ? "uma habilidade nova"
                  : others.length + " habilidades novas")}
          .
        </p>
        {others.length > 0 && (
          <ul className="grid gap-1 text-sm font-bold">
            {others.map((i, index) => (
              <li style={{ animationDelay: 300 + 100 * index + "ms" }} key={i.code}>
                ✦ {i.name}
              </li>
            ))}
          </ul>
        )}
        <p className="es-label">
          {drop.goal} {drop.goal === 1 ? "capítulo validado" : "capítulos validados"}
        </p>
        {accept.isError && (
          <p role="alert" className="text-sm text-red-200">
            Falha ao confirmar. Tente novamente ou aceite depois no RPG.
          </p>
        )}
        <button
          type="button"
          className="es-accept"
          disabled={accept.isPending}
          onClick={() => {
            if (done) {
              close();
              return;
            }
            if (!started) {
              chime();
              setStarted(true);
            }
            accept.mutate();
          }}
        >
          {done ? "Continuar lendo" : accept.isPending ? "Confirmando…" : "Aceitar despertar"}
        </button>
        {!done && (
          <button
            type="button"
            className="min-h-10 text-xs text-slate-300"
            disabled={accept.isPending}
            onClick={close}
          >
            Depois · Ver no RPG
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
