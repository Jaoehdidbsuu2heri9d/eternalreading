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

import {
  attributes,
  rarities,
  secretCondition,
  tones,
  type Interference,
} from "@/lib/reading-drops";
const symbols = {
  active: Swords,
  passive: Shield,
  ultimate: Zap,
  exclusive: Sparkles,
  class: Crown,
};
type Discovery = {
  secret?: Interference;
  code: string;
  name: string;
  rarity: number;
  kind: keyof typeof symbols;
};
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

// The star paths follow the silhouettes of the ten constellations.
const trails = [
  "35,36 101,51 137,77 150,50 163,77 199,51 265,36 221,86 169,99 150,130 131,99 79,86 35,36",
  "69,104 111,72 160,91 122,18 169,55 186,79 184,16 209,64 228,93 202,115 116,126 69,104",
  "37,84 68,46 114,53 159,100 203,108 227,66 216,30 255,51 264,87 234,76 213,122 151,123 97,86 37,84",
  "55,119 98,80 79,23 142,56 165,86 190,47 221,42 249,66 206,62 188,107 123,118 55,119",
  "70,107 96,49 114,18 133,57 172,57 190,18 203,69 230,107 185,92 151,135 115,92 70,107",
  "44,50 85,61 70,22 98,48 120,81 145,69 154,69 180,81 202,48 230,22 215,61 256,50 187,99 150,137 113,99 44,50",
  "48,115 90,130 178,106 200,74 124,70 94,45 139,21 208,25 241,47 210,54 192,39",
  "79,51 61,24 108,40 150,35 192,40 239,24 221,51 235,88 183,124 150,132 117,124 65,88 79,51 132,87 150,102 168,87 221,51",
  "42,88 76,57 143,42 204,71 229,55 212,23 244,38 267,23 252,68 203,94 147,121 81,113 42,88",
  "35,76 97,39 150,21 203,39 265,76 203,113 150,131 97,113 35,76 150,76 150,21 150,131",
];
function StarMap({ sky }: { sky: number }) {
  const route = trails[sky - 1] ?? trails[0]!;
  return (
    <svg className="es-crystal" viewBox="0 0 300 152" fill="none" aria-hidden>
      <circle
        cx="150"
        cy="76"
        r="72"
        stroke="currentColor"
        strokeDasharray="1 5"
        strokeWidth="3"
        opacity=".6"
      />
      <circle cx="150" cy="76" r="61" stroke="currentColor" opacity=".35" />
      <g>
        <polyline
          points={route}
          stroke="currentColor"
          strokeWidth="1.4"
          fill="var(--ink)"
          fillOpacity=".6"
        />
        {route
          .split(" ")
          .slice(0, -1)
          .map((point, i) => (
            <path
              key={i}
              transform={"translate(" + point + ") scale(" + (i % 3 === 0 ? 1 : 0.52) + ")"}
              d="M0 -10 L2 -2 8 0 2 2 0 10 -2 2 -8 0 -2 -2Z"
              fill="white"
              stroke="currentColor"
            />
          ))}
      </g>
    </svg>
  );
}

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
  const secret = main.secret;
  const [refusing, confirmRefusal] = useState(false);
  const reject = useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase as SupabaseClient).rpc("decline_interference", {
        p_id: drop.id,
      });
      if (error || data !== true) throw new Error("Oferta indisponível");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["system-v2", uid] });
      close();
    },
    retry: false,
  });
  const isClass = main.kind === "class";
  const fromVeil = main.code.startsWith("veil-");
  const action = isClass
    ? fromVeil
      ? "Aceitar classe"
      : "Aceitar despertar"
    : fromVeil
      ? "Receber dádiva"
      : "Aceitar habilidade";
  const heading = secret
    ? "Interferência celeste"
    : isClass
      ? "Nova classe"
      : fromVeil
        ? "Dádiva desconhecida"
        : "Nova habilidade";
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
        if (!open && !accept.isPending && !reject.isPending) close();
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
          [ {secret ? "" : "Sistema · "}
          {done ? "Registro confirmado" : heading} ]
        </div>
        {secret && <strong className="text-balance text-lg text-white">{secret.title}</strong>}
        <DialogDescription className="text-sm text-slate-200">
          {done
            ? isClass
              ? "Classe registrada. Você já pode equipá-la no Eternal RPG."
              : "Habilidade salva no Códice do Eternal RPG."
            : (secret?.story ??
              messages[main.code] ??
              (isClass
                ? "Uma entidade superior reconheceu sua existência."
                : "O Sistema detectou uma nova habilidade na sua leitura."))}
        </DialogDescription>
        <div className="es-scene" key={String(done) + replay}>
          {secret ? (
            <StarMap sky={secret.sky} />
          ) : isClass ? (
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
        {secret && (
          <p className="text-sm text-slate-200">
            {secret.deity}
            <span className="block text-xs tracking-wide text-[var(--es)]">
              ✧ {secret.constellation} ✧
            </span>
          </p>
        )}
        <DialogTitle className="text-balance text-2xl font-black uppercase text-white sm:text-3xl">
          {main.name}
        </DialogTitle>
        <div className="es-rank text-sm">
          {isClass ? "Classe" : types[main.kind]} · {rarities[main.rarity]}
        </div>
        {secret && (
          <p className="text-sm text-white">
            +{secret.boost} {attributes[secret.stat - 1]} ao equipar
          </p>
        )}
        {fromVeil && !isClass && (
          <p className="es-label">{done ? "Nível 1" : "Nível de origem · ???"}</p>
        )}
        <p className="es-condition" role="status">
          {done && <BadgeCheck size={17} />}
          {done
            ? title + " adquirida"
            : secret
              ? secretCondition(secret) + (main.code === "sky-50" ? " · 0,05%" : "")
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
        {refusing && secret ? (
          <>
            <p className="text-sm text-white">
              A oferta sairá do Códice e poderá ser sorteada novamente.
            </p>
            {reject.isError && <p role="alert">Confira a oferta no RPG e tente novamente.</p>}
            <button
              type="button"
              className="es-accept"
              disabled={reject.isPending}
              onClick={() => reject.mutate()}
            >
              Confirmar recusa
            </button>
            <button
              type="button"
              className="min-h-10"
              disabled={reject.isPending}
              onClick={() => confirmRefusal(false)}
            >
              Voltar
            </button>
          </>
        ) : (
          <>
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
              <div className="flex justify-center gap-6">
                <button
                  type="button"
                  className="min-h-10 text-xs text-slate-300"
                  disabled={accept.isPending}
                  onClick={close}
                >
                  {inRpg ? "Depois" : "Depois · Ver no RPG"}
                </button>
                {secret && (
                  <button
                    type="button"
                    className="min-h-10 text-xs text-rose-200"
                    disabled={accept.isPending}
                    onClick={() => confirmRefusal(true)}
                  >
                    Recusar
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
