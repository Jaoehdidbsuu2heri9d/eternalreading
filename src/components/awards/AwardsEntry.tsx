import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Check, Trophy } from "lucide-react";
import { awardMonth, awardsKey, medals, nominate, points, useAwards } from "@/lib/awards";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/common/EButton";
import { AwardCrest } from "./AwardCrest";
import "./awards.css";

export function AwardsRibbon({
  uid,
  personal = false,
}: {
  uid: string | undefined;
  personal?: boolean;
}) {
  const query = useAwards(uid);
  const board = query.data;
  if (personal && !board?.mine) return null;
  const winner = board?.history.find((row) => row.place === 1);
  return (
    <Link to="/awards" className="aw-ribbon" aria-label="The Eternal Awards · Ver premiação mensal">
      <AwardCrest />
      <div className="min-w-0 flex-1">
        <strong>The Eternal Awards</strong>
        <p>
          {board?.mine
            ? "Sua indicação de " + awardMonth(board.edition) + " · " + board.mine.title
            : winner
              ? "Ouro de " + awardMonth(winner.edition) + " · " + winner.title
              : "Escolha a sua obra do mês na página dela."}
        </p>
      </div>
      <span className="aw-open">
        <span>Ver premiação</span>
        <ArrowUpRight size={18} aria-hidden />
      </span>
    </Link>
  );
}

export function WorkNomination({
  uid,
  workId,
  title,
}: {
  uid: string;
  workId: string;
  title: string;
}) {
  const query = useAwards(uid, workId);
  const client = useQueryClient();
  const [confirm, setConfirm] = useState<{
    edition: string;
    previous: string | null;
    team: boolean;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const vote = useMutation({
    mutationFn: (month: string) => nominate(workId, month),
    onSuccess: () => {
      setConfirm(null);
      setNotice("Indicação registrada.");
    },
    onSettled: () => client.invalidateQueries({ queryKey: awardsKey(uid) }),
    retry: false,
  });
  const board = query.data;
  if (query.isPending)
    return (
      <div role="status" className="aw-vote">
        Consultando a premiação…
      </div>
    );
  if (!board)
    return (
      <div className="aw-vote">
        <Trophy size={20} aria-hidden />
        <div className="flex-1">
          The Eternal Awards
          <br />
          <span>
            {query.isError
              ? "Não foi possível consultar a premiação."
              : "As indicações ainda não abriram."}
          </span>
        </div>
        <button className="min-h-11 underline" onClick={() => query.refetch()}>
          Atualizar
        </button>
      </div>
    );
  const selected = board.mine?.id === workId;
  const action = board.mine ? "Trocar indicação" : "Indicar esta obra";
  const recent = board.history[0];
  const stale =
    confirm &&
    (confirm.edition !== board.edition ||
      confirm.previous !== (board.mine?.id ?? null) ||
      confirm.team !== board.team);
  return (
    <>
      <section className="aw-vote" aria-label="Indicação mensal">
        <div className="min-w-0 flex-1">
          <Link to="/awards" className="aw-name">
            <Trophy size={17} aria-hidden />
            The Eternal Awards
            <ArrowUpRight size={15} aria-hidden />
          </Link>
          <p>
            {awardMonth(board.edition)} · {points(board.work?.points ?? 0)}
            {board.work ? " · " + board.work.place + "º lugar" : ""}
          </p>
          {recent && (
            <p className="aw-prize">
              {medals[recent.place - 1]} de {awardMonth(recent.edition)}
              {board.history.length > 1 ? " · " + board.history.length + " prêmios" : ""}
            </p>
          )}
        </div>
        {selected ? (
          <span className="aw-selected">
            <Check size={17} aria-hidden />
            Sua indicação
          </span>
        ) : (
          <button
            type="button"
            disabled={vote.isPending || query.isError}
            className="aw-gold"
            onClick={() => {
              setNotice("");
              vote.reset();
              setConfirm({
                edition: board.edition,
                previous: board.mine?.id ?? null,
                team: board.team,
              });
            }}
          >
            {action}
          </button>
        )}
        {query.isError && (
          <button className="w-full min-h-11 underline" onClick={() => query.refetch()}>
            Resultado desatualizado. Atualizar
          </button>
        )}
        <span role="status" className="sr-only">
          {notice}
        </span>
      </section>
      <Dialog
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open && !vote.isPending) setConfirm(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogTitle>{action}</DialogTitle>
          <DialogDescription className="break-words leading-6">
            {board.mine ? (
              <>
                Trocar <strong>{board.mine.title}</strong> por <strong>{title}</strong> na edição de{" "}
                {awardMonth(board.edition)}? Os pontos saem da sua escolha anterior.
              </>
            ) : (
              <>
                Indicar <strong>{title}</strong> para a edição de {awardMonth(board.edition)}?
              </>
            )}
          </DialogDescription>
          <p className="text-sm leading-6">
            {board.team ? "Seu voto de equipe vale 2 pontos." : "Seu voto vale 1 ponto."} Você pode
            mudar de obra até o fim do mês, no horário de Brasília.
          </p>
          {(vote.isError || stale) && (
            <p role="alert" className="text-sm text-amber-300">
              {vote.error?.message ??
                "A votação mudou. Feche esta janela e confira a edição atual."}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={vote.isPending} onClick={() => setConfirm(null)}>
              Cancelar
            </Button>
            <Button
              className="aw-gold"
              disabled={vote.isPending || !!stale || query.isError}
              onClick={() => confirm && vote.mutate(confirm.edition)}
            >
              {vote.isPending
                ? "Registrando…"
                : board.mine
                  ? "Confirmar troca"
                  : "Confirmar indicação"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
