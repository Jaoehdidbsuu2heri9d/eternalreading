import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Compass, Flame, Minus, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

type Board = {
  budget: number;
  ranks: number[];
  progress: number[];
  paid: number;
  delta: number;
  day: string;
};
const paths = [
  { name: "Devorador de histórias", unit: "Capítulos hoje", icon: BookOpen, color: "#c9abff" },
  { name: "Explorador de mundos", unit: "Obras diferentes hoje", icon: Compass, color: "#79e1d7" },
  { name: "Chama eterna", unit: "Dias seguidos até hoje", icon: Flame, color: "#ffc37d" },
];

async function requestBoard(ranks?: number[], claim = false): Promise<Board> {
  const { data, error } = await (supabase as SupabaseClient).rpc("immortal_talent_board", {
    p_ranks: ranks ?? null,
    p_claim: claim,
  });
  if (error || !data) throw new Error("Não foi possível sincronizar os talentos.");
  return data;
}

export function ImmortalTalents({
  userId,
  cycleId,
  refresh,
}: {
  userId: string;
  cycleId: string;
  refresh: () => Promise<void>;
}) {
  const client = useQueryClient();
  const key = ["immortal-talents", userId, cycleId];
  const query = useQuery({
    queryKey: key,
    queryFn: () => requestBoard(),
    refetchInterval: 60000,
    retry: 1,
  });
  const [draft, edit] = useState<number[] | null>(null);
  const mutation = useMutation({
    mutationFn: ({ levels, claim }: { levels: number[]; claim: boolean }) =>
      requestBoard(levels, claim),
    onSuccess: async (result) => {
      await client.cancelQueries({ queryKey: key });
      client.setQueryData(key, result);
      edit(null);
      if (result.delta) await refresh();
    },
    onError: () => void query.refetch(),
  });
  if (!query.data)
    return query.isError ? (
      <Button variant="outline" onClick={() => void query.refetch()}>
        Tentar carregar talentos novamente
      </Button>
    ) : (
      <p>Carregando talentos…</p>
    );
  return (
    <TalentBoard
      board={query.data}
      draft={draft}
      busy={mutation.isPending}
      edit={(next) => {
        mutation.reset();
        edit(next);
      }}
      submit={(levels, claim) => mutation.mutate({ levels, claim })}
      message={
        mutation.isError
          ? "Falha ao sincronizar. Confira os níveis e tente novamente."
          : mutation.data
            ? mutation.data.delta
              ? `+${mutation.data.delta} Coins na carteira.`
              : "Talentos salvos."
            : ""
      }
    />
  );
}

export function TalentBoard({
  board,
  draft,
  busy,
  edit,
  submit,
  message,
}: {
  board: Board;
  draft: number[] | null;
  busy: boolean;
  edit: (next: number[] | null) => void;
  submit: (levels: number[], claim: boolean) => void;
  message: string;
}) {
  const levels = draft ?? board.ranks;
  const left = board.budget - levels.reduce((a, b) => a + b, 0);
  const coins = Math.max(
    0,
    levels.reduce((sum, n, i) => sum + Math.min(n, board.progress[i] ?? 0), 0) - board.paid,
  );
  return (
    <section className="talent-hall" aria-labelledby="talent-title">
      <div className="talent-row">
        <h2 id="talent-title">Talentos dos Imortais</h2>
        <strong aria-live="polite">
          <Sparkles size={16} />
          {left} de {board.budget} pontos livres
        </strong>
      </div>
      <p>
        Distribua seus pontos. Cada nível alcançado com leituras validadas rende 1 Coin por dia.
        Cada novo mês pago dá mais 1 ponto, até 15.
      </p>
      <div className="talent-grid">
        {paths.map(({ name, unit, icon: Icon, color }, i) => {
          const level = levels[i] ?? 0;
          const change = (step: number) => edit(levels.map((n, j) => (j === i ? n + step : n)));
          return (
            <article key={name} style={{ color }}>
              <Icon size={26} aria-hidden="true" />
              <h3>{name}</h3>
              <p>
                {unit} · {board.progress[i] ?? 0}/5
              </p>
              <div className="talent-track" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <i
                    key={n}
                    className={
                      n > level ? "" : n <= (board.progress[i] ?? 0) ? "earned" : "allocated"
                    }
                  />
                ))}
              </div>
              <div className="talent-row">
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={`Reduzir ${name}`}
                  disabled={busy || !level}
                  onClick={() => change(-1)}
                >
                  <Minus size={17} />
                </Button>
                <b>Nível {level} / 5</b>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={`Aumentar ${name}`}
                  disabled={busy || level >= 5 || left <= 0}
                  onClick={() => change(1)}
                >
                  <Plus size={17} />
                </Button>
              </div>
            </article>
          );
        })}
      </div>
      <p>
        Hoje você recebeu {board.paid} de {board.budget} Coins. Redistribuir é grátis. Só a
        diferença é creditada até a meia-noite de Brasília.
      </p>
      <div className="talent-buttons">
        <Button
          variant="ghost"
          disabled={busy || left === board.budget}
          onClick={() => edit([0, 0, 0])}
        >
          Redistribuir
        </Button>
        {draft && (
          <Button variant="ghost" disabled={busy} onClick={() => edit(null)}>
            Desfazer
          </Button>
        )}
        <Button
          variant="outline"
          disabled={busy || !draft || left < 0}
          onClick={() => submit(levels, false)}
        >
          Salvar níveis
        </Button>
        <Button disabled={busy || !coins || left < 0} onClick={() => submit(levels, true)}>
          {draft ? "Salvar e resgatar" : "Resgatar"} {coins} {coins === 1 ? "Coin" : "Coins"}
        </Button>
      </div>
      <div role="status">{message}</div>
    </section>
  );
}
