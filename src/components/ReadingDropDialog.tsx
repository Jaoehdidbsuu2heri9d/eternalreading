import { useState, type CSSProperties } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  Crown,
  Feather,
  Eclipse,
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

const messages: Record<string, string> = {
  "veil-sight":
    "Um deus desconhecido, de fora da Eternal, ofereceu a você um fragmento da própria visão.",
  "veil-scribe": "O invasor deixou uma pena em sua mão. Agora você pode reescrever o destino.",
  "veil-step": "A sombra parou para esperar você. Ela quer ensinar o caminho entre duas páginas.",
  "veil-silence":
    "Você encontrou a voz que calou os deuses. Uma única palavra pode silenciar um reino.",
  "veil-eclipse":
    "O último raio de sol se transformou em uma lança. Você foi escolhido para guardar a noite.",
  "veil-debt": "As almas errantes gravaram um pacto no seu Códice. Elas lutarão ao seu lado.",
  "veil-vow": "Uma estrela confiou sua última centelha a você. Faça dela um juramento.",
  "veil-nameless": "O trono não pediu seu nome. Pediu apenas que você se sentasse.",
  "veil-origin":
    "Você encontrou a página anterior à primeira. Nela, um deus escreveu como voltar ao início.",
};
const crests: Record<string, typeof Crown> = {
  abyss: MoonStar,
  "veil-scribe": Feather,
  "veil-eclipse": Eclipse,
};

function SkillCrystal({ Icon }: { Icon: typeof Crown }) {
  return (
    <svg
      className="es-crystal"
      viewBox="0 0 300 152"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <ellipse
        cx="150"
        cy="76"
        rx="119"
        ry="26"
        transform="rotate(-13 150 76)"
        strokeDasharray="65 5 5 5"
      />
      <ellipse cx="150" cy="76" rx="109" ry="29" transform="rotate(13 150 76)" opacity=".6" />
      <path
        d="M49 58l4-14 4 14 11 3-11 3-4 14-4-14-11-3ZM248 88l4-14 4 14 11 3-11 3-4 14-4-14-11-3Z"
        fill="currentColor"
      />
      <g>
        <path d="M150 3 198 55 183 108 150 149 117 108 102 55Z" fill="var(--ink)" strokeWidth="2" />
        <path d="M150 3 176 52 150 149 124 52Z" fill="currentColor" fillOpacity=".18" />
        <path d="m102 55 48 94 48-94-48-22Z" fill="currentColor" fillOpacity=".12" />
        <path d="M150 36 184 55 184 93 150 112 116 93 116 55Z" fill="#0b1228" strokeWidth="2" />
        <Icon x={130} y={54} width={40} height={40} strokeWidth={1.5} />
      </g>
    </svg>
  );
}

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
  inRpg = false,
}: {
  inRpg?: boolean;
  uid: string;
  drop: ReadingDrop;
  close: () => void;
}) {
  const qc = useQueryClient();
  const { mode, reducedMotion, protectedMode, hidden } = usePerformance();
  const motion = !reducedMotion && !protectedMode && !hidden;
  const [main, ...others] = drop.items;
  const isClass = main.kind === "class";
  const fromVeil = main.code.startsWith("veil-");
  const action = isClass
    ? fromVeil
      ? "Aceitar classe"
      : "Aceitar despertar"
    : fromVeil
      ? "Receber dádiva"
      : "Aceitar habilidade";
  const heading = isClass ? "Nova classe" : fromVeil ? "Dádiva desconhecida" : "Nova habilidade";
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
        <div className="es-label es-transmission">
          [ Sistema · {done ? "Registro confirmado" : heading} ]
        </div>
        <DialogDescription className="text-sm text-slate-200">
          {done
            ? isClass
              ? "Classe registrada. Você já pode equipá-la no Eternal RPG."
              : "Habilidade salva no Códice do Eternal RPG."
            : (messages[main.code] ??
              (isClass
                ? "Uma entidade superior reconheceu sua existência."
                : "O Sistema detectou uma nova habilidade na sua leitura."))}
        </DialogDescription>
        <div className="es-scene" key={String(done) + replay}>
          {isClass ? (
            <AwakeningSigil Icon={crests[main.code] ?? Crown} wings={Math.min(6, main.rarity)} />
          ) : (
            <SkillCrystal Icon={symbols[main.kind] ?? Sparkles} />
          )}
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
        {fromVeil && !isClass && (
          <p className="es-label">{done ? "Nível 1" : "Nível de origem · ???"}</p>
        )}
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
          {done
            ? inRpg
              ? "Voltar ao RPG"
              : "Continuar lendo"
            : accept.isPending
              ? "Confirmando…"
              : action}
        </button>
        {!done && (
          <button
            type="button"
            className="min-h-10 text-xs text-slate-300"
            disabled={accept.isPending}
            onClick={close}
          >
            {inRpg ? "Depois" : "Depois · Ver no RPG"}
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
