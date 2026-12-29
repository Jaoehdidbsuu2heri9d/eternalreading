import { useState, type CSSProperties } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  Crown,
  MoonStar,
  Swords,
  Shield,
  Zap,
  Sparkles,
  BadgeCheck,
  RotateCcw,
} from "lucide-react";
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
  const motion = !reducedMotion && !protectedMode && !hidden;
  const [main, ...others] = drop.items;
  const isClass = main.kind === "class";
  const [replay, setReplay] = useState(0);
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
  const types = {
    active: "Ativa",
    passive: "Passiva",
    ultimate: "Suprema",
    exclusive: "Exclusiva",
    class: "Classe",
  };
  const canReplay = motion && !accept.isPending;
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
        data-awake={done}
        data-lite={mode === "light"}
        style={{ "--es": tones[main.rarity] } as CSSProperties}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus({ preventScroll: true });
        }}
      >
        <div className="es-label es-transmission">[ Notificação do Sistema ]</div>
        <DialogDescription className="text-sm text-slate-200">
          {done
            ? "Seu despertar foi salvo no Eternal RPG."
            : isClass
              ? "Uma entidade superior reconheceu sua existência."
              : "O Sistema detectou uma nova habilidade na sua leitura."}
        </DialogDescription>
        <div className="es-scene" key={String(done) + replay}>
          <AwakeningSigil
            Icon={main.code === "abyss" ? MoonStar : symbols[main.kind]}
            wings={Math.min(6, main.rarity)}
          />
          {canReplay && (
            <button
              type="button"
              onClick={() => setReplay((n) => n + 1)}
              className="es-rewind"
              aria-label="Rever animação"
            >
              <RotateCcw size={15} />
            </button>
          )}
        </div>
        <DialogTitle className="text-balance text-2xl font-black uppercase text-white sm:text-3xl">
          {main.name}
        </DialogTitle>
        <div className="es-rank text-sm">
          {isClass ? "Classe" : types[main.kind]} · {rarities[main.rarity]}
        </div>
        <p className="es-condition" role="status">
          {done && <BadgeCheck size={17} />}
          {done
            ? title + " adquirida"
            : drop.goal + " " + (drop.goal === 1 ? "capítulo validado" : "capítulos validados")}
        </p>
        {others.length > 0 && (
          <div className="es-grants">
            <p className="es-label">
              {done
                ? "Habilidades adquiridas"
                : others.length === 3
                  ? "Três habilidades exclusivas"
                  : "Habilidades desbloqueadas"}
            </p>
            <ul>
              {others.map((i, index) => {
                const Glyph = symbols[i.kind] ?? Sparkles;
                return (
                  <li
                    style={{ animationDelay: (mode === "light" ? 0 : 200 + 85 * index) + "ms" }}
                    key={i.code}
                  >
                    <Glyph size={17} aria-hidden />
                    <span>{i.name}</span>
                    <small>{types[i.kind]}</small>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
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
