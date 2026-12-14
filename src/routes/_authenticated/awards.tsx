import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, Check, Info, Trophy } from "lucide-react";
import { useSession } from "@/hooks/useAuth";
import { awardEnd, awardMonth, medals, points, useAwards, useAwardCovers } from "@/lib/awards";
import { AwardCrest } from "@/components/awards/AwardCrest";
import "@/components/awards/awards.css";

export const Route = createFileRoute("/_authenticated/awards")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "The Eternal Awards — Eternal Reading" }] }),
  component: AwardsPage,
});
function AwardsPage() {
  const { user } = useSession();
  const query = useAwards(user?.id);
  const board = query.data;
  const covers = useAwardCovers(user?.id, board);
  const [selected, setSelected] = useState("");
  const editions = Array.from(new Set(board?.history.map((w) => w.edition)));
  const month = editions.find((edition) => edition === selected) ?? editions[0];
  return (
    <div className="aw-page">
      <div className="aw-header">
        <AwardCrest />
        <div>
          <p className="aw-kicker">{board ? awardMonth(board.edition) : "Premiação mensal"}</p>
          <h1>The Eternal Awards</h1>
          <p>
            As três obras com mais pontos levam ouro, prata e bronze. Indique sua favorita na página
            da obra.
          </p>
          <Link to="/explorar" className="aw-gold">
            Escolher uma obra <ArrowUpRight size={18} aria-hidden />
          </Link>
        </div>
      </div>
      {query.isPending ? (
        <p role="status">Buscando o placar…</p>
      ) : !board ? (
        <div className="aw-blank">
          <p>
            {query.isError
              ? "Não foi possível carregar a premiação."
              : "A primeira edição ainda não abriu."}
          </p>
          <button onClick={() => query.refetch()} className="min-h-11 underline">
            Atualizar
          </button>
        </div>
      ) : (
        <>
          {query.isError && (
            <p role="alert">
              O placar pode estar desatualizado.{" "}
              <button onClick={() => query.refetch()} className="min-h-11 underline">
                Tentar novamente
              </button>
            </p>
          )}
          <div className="aw-info">
            <div>
              <span>Sua indicação</span>
              {board.mine ? (
                <Link
                  className="flex items-center gap-2"
                  to="/obra/$slug"
                  params={{ slug: board.mine.slug }}
                >
                  <Check size={16} aria-hidden />
                  {board.mine.title}
                  <ArrowUpRight size={16} aria-hidden />
                </Link>
              ) : (
                <strong>Você ainda não indicou</strong>
              )}
            </div>
            <div>
              <span>Fim da votação · Brasília</span>
              <strong>{awardEnd(board.closes_at)}</strong>
            </div>
            <div>
              <span>Votos registrados</span>
              <strong>{board.votes.toLocaleString("pt-BR")}</strong>
            </div>
          </div>
          <details className="aw-rules">
            <summary>
              <Info size={16} aria-hidden />
              Como funciona a votação?
            </summary>
            <p>
              Cada conta escolhe uma obra por mês. Um leitor soma 1 ponto. Administradores e donos
              somam 2 pontos cada. Para trocar, confirme outra indicação na página da nova obra. A
              escolha anterior perde os pontos.
            </p>
            <p>
              Em caso de empate, ganha a obra com mais votos de leitores. Depois, vale quem alcançou
              a pontuação primeiro. A votação reinicia à meia-noite do primeiro dia do mês, no
              horário de Brasília.
            </p>
          </details>
          <section className="aw-board">
            <h2>Placar do mês</h2>
            <p>Classificação provisória · até dez obras</p>
            {!board.leaders.length ? (
              <div className="aw-blank">
                <Trophy size={28} aria-hidden />
                <strong>Nenhum voto nesta edição</strong>
                <Link to="/explorar">Faça a primeira indicação</Link>
              </div>
            ) : (
              <ol className="aw-ranking">
                {board.leaders.map((row, i) => (
                  <li key={row.work_id} data-place={row.place}>
                    <Link to="/obra/$slug" params={{ slug: row.slug }}>
                      <span className="aw-position">{row.place}º</span>
                      <span className="aw-thumb">
                        {covers.data?.[i] ? (
                          <img
                            alt=""
                            src={covers.data[i] ?? undefined}
                            width="100"
                            height="150"
                            loading="lazy"
                            onError={(e) => (e.currentTarget.hidden = true)}
                          />
                        ) : (
                          <BookOpen aria-hidden />
                        )}
                      </span>
                      <div className="aw-caption">
                        <strong>{row.title}</strong>
                        <p>
                          {row.readers} {row.readers === 1 ? "leitor" : "leitores"} · {row.staff} da
                          equipe
                        </p>
                      </div>
                      <b>{points(row.points)}</b>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <section className="aw-archive">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2>Vencedoras</h2>
              {month && (
                <select
                  aria-label="Edição encerrada"
                  className="min-h-11 rounded-lg border border-border bg-card px-3"
                  value={month}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {editions.map((m) => (
                    <option key={m} value={m}>
                      {awardMonth(m)}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {!month ? (
              <p>O primeiro pódio será revelado quando a votação mensal terminar.</p>
            ) : (
              <ol>
                {board.history
                  .filter((row) => row.edition === month)
                  .map((row) => (
                    <li key={row.work_id} data-place={row.place}>
                      <Link to="/obra/$slug" params={{ slug: row.slug }}>
                        <Trophy size={21} aria-hidden />
                        <b>{medals[row.place - 1]}</b>
                        <strong>{row.title}</strong>
                        <span>{points(row.points)}</span>
                      </Link>
                    </li>
                  ))}
              </ol>
            )}
          </section>
        </>
      )}
    </div>
  );
}
