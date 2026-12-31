import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Signal } from "../divinity/data";
import { Gift } from "../creator/Gift";
import { living } from "./api";

export function LivingSignal({ signal }: { signal: NonNullable<Signal["living"]> }) {
  const qc = useQueryClient();
  const choice = useMutation({
    mutationFn: (arg: string) => living("answer", arg),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["divinity"], refetchType: "none" }),
  });
  if (
    !signal.artifact &&
    !signal.creator &&
    !signal.coronation &&
    !signal.notes.length &&
    !signal.damage &&
    !signal.voice
  )
    return null;
  return (
    <div
      className="my-3 rounded-xl border border-violet-300/30 bg-[#130f24] p-4 text-left text-sm text-violet-100"
      aria-live="polite"
    >
      <strong className="font-mono text-xs tracking-widest text-amber-200">[ SISTEMA VIVO ]</strong>
      {signal.artifact && (
        <div className="my-3 rounded-xl border border-amber-200/30 bg-amber-300/5 p-3">
          <strong className="text-amber-200">
            ✦ Relíquia {signal.artifact.rarity.toLowerCase()} · {signal.artifact.label}
          </strong>
          <p>
            {signal.artifact.technique} · +{signal.artifact.power} de poder{" "}
            {signal.artifact.period === 1
              ? "por capítulo"
              : "a cada " + signal.artifact.period + " capítulos da V4"}{" "}
            ao equipar.
          </p>
          <Link to="/rpg" hash="mercado" className="inline-block py-3 underline">
            Equipar ou vender no Mercado Negro →
          </Link>
        </div>
      )}
      {signal.creator && <Gift key={signal.creator.id} letter={signal.creator} reader />}
      {signal.coronation && (
        <div
          role="status"
          className="mt-3 rounded-xl border border-amber-300/40 bg-gradient-to-r from-amber-400/10 to-violet-500/10 p-4 text-center"
        >
          <strong className="font-mono text-xs tracking-widest text-amber-200">♛ SOBERANIA</strong>
          <p className="mt-2 font-bold">{signal.coronation}</p>
        </div>
      )}
      {signal.notes.map((line, i) =>
        line.startsWith("Tentativa de possessão") ? null : (
          <p key={i} className="mt-2">
            {line}
          </p>
        ),
      )}
      {signal.damage && (
        <p className="mt-2">
          Reflexo · −{signal.damage} PV · {signal.hp} restantes
        </p>
      )}
      {signal.voice &&
        (choice.isSuccess ? (
          <p>{choice.data.path.journal[0]}</p>
        ) : (
          <div className="mt-3 border-l-2 border-rose-400 pl-3">
            <strong className="text-rose-300">Tentativa de possessão</strong>
            <p>{signal.voice}</p>
            <p className="my-2 text-xs">
              Permitir dá +1 de poder enquanto a voz estiver presente. Resistir protege sua vontade.
              Você pode decidir depois no RPG.
            </p>
            <div className="flex flex-wrap gap-2">
              {["Resistir", "Permitir"].map((x) => (
                <button
                  type="button"
                  key={x}
                  disabled={choice.isPending}
                  onClick={() => choice.mutate(x.toLowerCase())}
                  className="min-h-11 rounded-lg border border-violet-300/50 px-4"
                >
                  {x}
                </button>
              ))}
            </div>
            {choice.error && <p role="alert">{choice.error.message}</p>}
          </div>
        ))}
      <Link to="/rpg" hash="sistema-vivo">
        Abrir Sistema Vivo →
      </Link>
    </div>
  );
}
