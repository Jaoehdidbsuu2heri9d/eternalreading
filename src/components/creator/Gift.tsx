import { useState } from "react";
import { useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { creator, describe, type Letter } from "./powers";
import { LogoMark } from "../Logo";
import { CreatorNotice } from "./CreatorNotice";

function Claim({ letter }: { letter: Letter }) {
  // The chapter card and the queued dialog represent the same server-issued gift.
  const mutationKey = ["creator-claim", letter.id];
  const statuses = useMutationState({
    filters: { mutationKey },
    select: (mutation) => mutation.state.status,
  });
  const qc = useQueryClient();
  const claim = useMutation({
    mutationKey,
    retry: false,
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
  if (letter.claimed || statuses.includes("success"))
    return (
      <strong role="status">
        ✧ {letter.kind === "skill" ? "Habilidade recebida" : "Bênção recebida"}
      </strong>
    );
  return (
    <>
      {contract &&
        (letter.deadline ? (
          <p>
            {Math.min(letter.progress ?? 0, letter.amount)}/{letter.amount} · Até{" "}
            {new Date(letter.deadline).toLocaleString("pt-BR")}
          </p>
        ) : (
          <p>Confira seu progresso no RPG em Constelação do Criador.</p>
        ))}
      {ready && (
        <button
          type="button"
          className="cr-primary"
          disabled={statuses.includes("pending")}
          onClick={() => claim.mutate()}
        >
          {letter.kind === "skill" ? "Aceitar habilidade" : "Aceitar bênção"}
        </button>
      )}
      {claim.error && <p role="alert">{claim.error.message}</p>}
    </>
  );
}

export function Gift({
  letter,
  reader = false,
  close,
}: {
  letter: Letter;
  reader?: boolean;
  close?: () => void;
}) {
  const [replay, setReplay] = useState(false);
  const action = ["xp", "coins", "skill", "contract"].includes(letter.kind) ? (
    <Claim letter={letter} />
  ) : null;
  const notice = (
    <CreatorNotice letter={letter} close={close ?? (() => setReplay(false))}>
      {action}
    </CreatorNotice>
  );
  if (close) return notice;
  return (
    <div className="cr-letter">
      {replay && notice}
      <div className="flex items-center gap-2">
        <span className="size-9 shrink-0">
          <LogoMark />
        </span>
        <strong className="font-mono text-xs uppercase tracking-widest text-cyan-200">
          Mensagem do Criador
        </strong>
      </div>
      <p>{describe(letter)}</p>
      {letter.body && <p className="italic">“{letter.body}”</p>}
      {action}
      <div className="flex flex-wrap items-center gap-x-4">
        <button
          type="button"
          className="min-h-11 font-bold text-cyan-200"
          onClick={() => setReplay(true)}
        >
          Ver aviso
        </button>
        {reader && (
          <Link to="/rpg" hash="criador">
            Ver constelação →
          </Link>
        )}
      </div>
    </div>
  );
}
