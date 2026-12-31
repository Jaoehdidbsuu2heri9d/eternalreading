import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { creator, describe, type Letter } from "./powers";
export function Gift({ letter, reader = false }: { letter: Letter; reader?: boolean }) {
  const qc = useQueryClient();
  const claim = useMutation({
    mutationFn: () => creator({ op: "claim", payload: { id: letter.id } }),
    onSuccess: () => {
      for (const key of [
        "creator",
        "wallet",
        "coin-history",
        "divinity",
        "eternal-anomaly",
        "profile",
      ])
        void qc.invalidateQueries({ queryKey: [key] });
    },
  });
  const contract = letter.kind === "contract";
  const ready = !contract || (letter.progress ?? 0) >= letter.amount;
  return (
    <div className="my-2 rounded-xl border border-amber-300/40 bg-[#160f2e] p-4 text-sm text-white">
      <strong className="font-mono text-xs tracking-widest text-amber-200">
        ✦ MENSAGEM DO CRIADOR
      </strong>
      <p className="my-2">{describe(letter)}</p>
      {letter.body && <p className="break-words italic">“{letter.body}”</p>}
      {contract && letter.deadline && (
        <p>
          {Math.min(letter.progress ?? 0, letter.amount)}/{letter.amount} · Até{" "}
          {new Date(letter.deadline).toLocaleString("pt-BR")}
        </p>
      )}
      {["xp", "coins", "skill", "contract"].includes(letter.kind) &&
        (letter.claimed || claim.isSuccess ? (
          <strong role="status">✧ Bênção recebida</strong>
        ) : (
          ready && (
            <button
              type="button"
              className="mt-2 min-h-11 rounded-lg bg-amber-200 px-4 font-bold text-black"
              disabled={claim.isPending}
              onClick={() => claim.mutate()}
            >
              Aceitar bênção
            </button>
          )
        ))}
      {claim.error && <p role="alert">{claim.error.message}</p>}
      {reader && (
        <Link to="/rpg" hash="criador">
          Ver constelação →
        </Link>
      )}
    </div>
  );
}
