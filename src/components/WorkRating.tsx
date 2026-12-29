import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { z } from "zod";
import { eternalSupabase } from "@/lib/eternal-database";

const rating = z.object({
  average: z.number().min(1).max(5).nullable(),
  votes: z.number().int().nonnegative(),
  mine: z.number().int().min(1).max(5).nullable(),
  eligible: z.boolean(),
});
const levels = [1, 2, 3, 4, 5];
const format = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

async function workRating(workId: string, stars?: number) {
  const { data, error } = await eternalSupabase.rpc("work_rating", {
    p_work: workId,
    ...(stars === undefined ? {} : { p_stars: stars }),
  });
  if (error) throw error;
  return rating.parse(data);
}

export function WorkRating({ workId, userId }: { workId: string; userId: string }) {
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState(0);
  const client = useQueryClient();
  const queryKey = ["work-rating", userId, workId];
  const summary = useQuery({
    queryKey,
    queryFn: () => workRating(workId),
    retry: false,
    staleTime: 0,
  });
  const save = useMutation({
    mutationFn: (stars: number) => workRating(workId, stars),
    onSuccess: async (result) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, result);
      setEditing(false);
      setPreview(0);
    },
  });
  const data = summary.data;
  if (!data) {
    if (summary.isPending)
      return (
        <div aria-hidden className="mt-3 h-11 max-w-xs animate-pulse rounded-xl bg-muted/30" />
      );
    if (summary.error && "code" in summary.error && summary.error.code === "PGRST202") return null;
    return (
      <button
        type="button"
        className="mt-2 min-h-11 text-sm text-muted-foreground underline"
        onClick={() => void summary.refetch()}
      >
        Recarregar avaliações
      </button>
    );
  }
  const { average, votes, mine, eligible } = data;
  const label = mine ? "Sua nota · " + mine + "/5" : "Avaliar";
  return (
    <section aria-label="Avaliação dos leitores" className="mt-3 w-fit max-w-full">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div aria-hidden className="flex gap-0.5">
          {levels.map((n) => (
            <span key={n} className="relative">
              <Star className="size-4 fill-amber-300/10 text-amber-300/40" />
              <Star
                className="absolute inset-0 size-4 fill-amber-300 text-amber-300"
                style={{
                  clipPath:
                    "inset(0 " +
                    Math.min(100, Math.max(0, Math.round((n - (average ?? 0)) * 100))) +
                    "% 0 0)",
                }}
              />
            </span>
          ))}
        </div>
        <div aria-live="polite" className="flex items-center gap-2">
          {average !== null && (
            <strong className="text-lg font-black tabular-nums text-amber-300">
              {format.format(average)}
              <span className="sr-only"> de 5</span>
            </strong>
          )}
          <span className="text-xs text-muted-foreground">
            {!votes
              ? "Sem avaliações"
              : votes === 1
                ? "1 avaliação"
                : votes.toLocaleString("pt-BR") + " avaliações"}
          </span>
        </div>
        {(eligible || mine !== null) && (
          <button
            type="button"
            aria-expanded={editing}
            disabled={save.isPending}
            onClick={() => {
              save.reset();
              setEditing(!editing);
              setPreview(0);
            }}
            className="min-h-11 rounded-xl px-2 text-sm font-semibold text-amber-200 underline decoration-amber-300/40 underline-offset-4 hover:bg-amber-300/10"
          >
            {editing ? "Cancelar" : label}
          </button>
        )}
      </div>
      {!eligible && (
        <p className="mt-1 text-xs text-muted-foreground">Conclua um capítulo para avaliar.</p>
      )}
      {editing && (
        <div className="mt-1 rounded-2xl border border-amber-300/20 bg-card/90 px-3 py-2">
          {eligible && (
            <>
              <p className="text-xs font-semibold">Toque em uma estrela para votar</p>
              <div
                className="flex"
                role="group"
                aria-label="Sua avaliação"
                onMouseLeave={() => setPreview(0)}
                onBlur={() => setPreview(0)}
              >
                {levels.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="grid size-11 place-items-center rounded-lg focus-visible:ring-2 focus-visible:ring-amber-200 disabled:opacity-60"
                    aria-label={n === 1 ? "1 estrela" : n + " estrelas"}
                    aria-pressed={mine === n}
                    disabled={save.isPending}
                    onMouseEnter={() => setPreview(n)}
                    onFocus={() => setPreview(n)}
                    onClick={() => save.mutate(n)}
                  >
                    <Star
                      aria-hidden
                      className={
                        n <= (preview || mine || 0)
                          ? "fill-amber-300 text-amber-300"
                          : "text-muted-foreground"
                      }
                    />
                  </button>
                ))}
              </div>
              <p className="max-w-xs text-xs text-muted-foreground">
                Seu voto entra na média sem mostrar seu nome. A nota da biblioteca continua privada.
              </p>
            </>
          )}
          {mine !== null && (
            <button
              type="button"
              className="min-h-11 text-xs underline"
              disabled={save.isPending}
              onClick={() => save.mutate(0)}
            >
              Remover meu voto
            </button>
          )}
          {save.isPending && (
            <p role="status" className="text-xs">
              Salvando…
            </p>
          )}
          {save.isError && (
            <p role="alert" className="max-w-xs text-sm text-rose-300">
              Não foi possível salvar. Tente novamente.
            </p>
          )}
        </div>
      )}
      {save.isSuccess && (
        <span role="status" className="sr-only">
          {mine ? "Voto salvo" : "Voto removido"}
        </span>
      )}
    </section>
  );
}
