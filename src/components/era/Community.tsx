import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { era } from "@/lib/era";
import { useContacts, usePeerAction } from "@/lib/peers";
import { isAdultRating } from "@/lib/types";
import { signMediaUrls } from "@/lib/api";
import { formatRelativeDate } from "@/lib/format";

type Book = { id: string; title: string; slug: string; age_rating: string | null };
type Trend = Book & {
  score: number;
  today: number;
  prior: number;
  number: number;
  cover_url: string | null;
};
const charts = [
  ["today", "Em alta", "Capítulos lidos nas últimas 24 horas", "leituras"],
  ["live", "Ao vivo", "Leitores ativos nos últimos 90 segundos", "lendo agora"],
  [
    "growth",
    "Crescimento",
    "Aumento de leituras em relação às 24 horas anteriores",
    "leituras a mais",
  ],
  [
    "gems",
    "Joias raras",
    "Favoritos da semana com menos de 10 mil visualizações e 50 leituras no dia",
    "favoritos",
  ],
  [
    "finish",
    "Concluídas",
    "Leitores que chegaram ao último capítulo de uma obra completa nos últimos 7 dias",
    "conclusões",
  ],
  ["talk", "Debates", "Capítulo mais comentado de cada obra nos últimos 7 dias", "comentários"],
  ["love", "Favoritas", "Adições aos favoritos nos últimos 7 dias", "favoritos"],
  [
    "taste",
    "Seu gosto",
    "Obras inéditas para você nos seus cinco gêneros mais lidos",
    "gêneros em comum",
  ],
] as const;
function name(b: Book) {
  return (isAdultRating(b.age_rating) ? "18+ · " : "") + b.title;
}
export function Trends({ uid }: { uid: string }) {
  const [tab, select] = useState(0);
  const [type, , info, unit] = charts[tab]!;
  const q = useQuery({
    queryKey: ["era-trends", uid, type],
    queryFn: () => era<{ items: Trend[] }>("trends", { type }),
    retry: 1,
    staleTime: 30000,
    refetchInterval: type === "live" ? 45000 : false,
  });
  const rows = q.data?.items ?? [];
  const sources = rows.map((r) => (isAdultRating(r.age_rating) ? null : r.cover_url));
  const covers = useQuery({
    queryKey: ["era-covers", uid, sources],
    queryFn: () => signMediaUrls(sources),
    enabled: sources.some(Boolean),
    staleTime: 240000,
  });
  return (
    <>
      <div className="epoch-tools">
        {charts.map(([k, label], i) => (
          <button key={k} aria-pressed={i === tab} onClick={() => select(i)}>
            {label}
          </button>
        ))}
      </div>
      <p>{info}</p>
      {q.isPending ? (
        <p role="status">Atualizando a classificação…</p>
      ) : q.isError ? (
        <button onClick={() => void q.refetch()}>Tentar novamente</button>
      ) : !rows.length ? (
        <p>Ainda não há atividade suficiente para este recorte.</p>
      ) : (
        <ol className="epoch-trends">
          {rows.map((r, i) => (
            <li key={r.id}>
              <Link to="/obra/$slug" params={{ slug: r.slug }}>
                <b>{String(i + 1).padStart(2, "0")}</b>
                {covers.data?.[i] ? (
                  <img
                    alt=""
                    width="60"
                    height="82"
                    decoding="async"
                    loading="lazy"
                    src={covers.data[i] ?? undefined}
                  />
                ) : (
                  <span className="epoch-blank">{isAdultRating(r.age_rating) ? "18+" : "✦"}</span>
                )}
                <div>
                  <strong>{name(r)}</strong>
                  <p>
                    {type === "talk" ? "Cap. " + r.number + " · " : type === "growth" ? "+" : ""}
                    {r.score.toLocaleString("pt-BR")} {unit}
                  </p>
                  {(type === "today" || type === "growth") && (
                    <small>
                      {r.prior > 0
                        ? new Intl.NumberFormat("pt-BR", {
                            signDisplay: "exceptZero",
                            style: "percent",
                          }).format((r.today - r.prior) / r.prior) + " em 24h"
                        : "Novo em alta"}
                    </small>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
type Shelf = Book & { username: string; mine: boolean; kind: string };
type Community = {
  share: boolean;
  compatible: boolean | null;
  percent: number | null;
  feed: (Book & { username: string; stamp: string; label: string })[];
  matches: Book[];
  lists: Shelf[];
  clubs: (Book & { members: number; joined: boolean; reads: number })[];
};
const shelves = ["Favoritas", "Maratona", "Descobertas", "Clube"];
function Work({ book }: { book: Book }) {
  return (
    <Link to="/obra/$slug" params={{ slug: book.slug }}>
      {name(book)} →
    </Link>
  );
}
export function CommunityHub({ uid }: { uid: string }) {
  const contacts = useContacts(uid, true),
    send = usePeerAction(uid),
    qc = useQueryClient();
  const friends = (contacts.data ?? []).filter((p) => p.state === "friend");
  const [peer, choose] = useState(""),
    [term, search] = useState(""),
    [shelf, setShelf] = useState("Favoritas"),
    [tab, pick] = useState("Amigos");
  const buddy = friends.find((f) => f.id === peer);
  const args = { term, ...(buddy ? { peer: buddy.id } : {}) };
  const key = ["era-social", uid, args];
  const q = useQuery({
    queryKey: key,
    queryFn: () => era<Community>("social", args),
    retry: 1,
    staleTime: 12000,
    refetchInterval: tab === "Amigos" ? 60000 : false,
  });
  const save = useMutation({
    mutationFn: ({
      op,
      ...body
    }: {
      op: string;
      enabled: boolean;
      work?: string;
      shelf?: string;
    }) => era<Community>(op, { ...args, ...body }),
    onSuccess: (data) => {
      qc.setQueryData(key, data);
      void qc.invalidateQueries({ queryKey: ["era-social", uid] });
    },
    onError: () =>
      toast.error("Não foi possível atualizar. Confira o limite de 30 obras por lista."),
  });
  const v = q.data;
  const change = (work: string, kind: string, enabled: boolean) =>
    save.mutate({ op: "shelf", work, shelf: kind, enabled });
  const recommend = (b: Book) =>
    send.mutate(
      { peer, kind: "send", data: { body: "📚 Recomendo " + name(b) + "\n/obra/" + b.slug } },
      { onSuccess: () => toast.success("Enviada por mensagem privada.") },
    );
  return (
    <>
      <div className="epoch-tools">
        {["Amigos", "Listas", "Clubes"].map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              pick(t);
              setShelf(t === "Clubes" ? "Clube" : "Favoritas");
              search("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Amigos" && (
        <section>
          <h2>Com quem você lê?</h2>
          <p>
            Ative para compartilhar suas leituras recentes e o status de leitura com amigos. A
            afinidade compara gêneros se ambos ativarem.
          </p>
          <div className="epoch-tools">
            <button
              disabled={!v || save.isPending}
              aria-pressed={v?.share ?? false}
              onClick={() => save.mutate({ op: "sharing", enabled: !v?.share })}
            >
              {v?.share ? "Desativar compartilhamento" : "Ativar compartilhamento"}
            </button>
            <select
              aria-label="Escolher amigo"
              value={buddy?.id ?? ""}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Escolher amigo</option>
              {friends.map((f) => (
                <option key={f.id} value={f.id}>
                  @{f.username}
                </option>
              ))}
            </select>
            <Link to="/amigos">Mensagens →</Link>
          </div>
          {buddy && v && (
            <p>
              {v.compatible
                ? v.percent == null
                  ? "Ainda não há gêneros para comparar."
                  : "Afinidade de leitura · " + v.percent + "%"
                : "A comparação precisa de permissão dos dois."}
            </p>
          )}
        </section>
      )}
      {tab === "Listas" && (
        <>
          <h2>Listas públicas</h2>
          <p>
            Organize até 30 obras por lista. Qualquer membro pode consultar suas listas pelo seu
            nome.
          </p>
        </>
      )}
      {tab === "Clubes" && (
        <>
          <h2>Clubes por obra</h2>
          <p>
            Entre em uma leitura coletiva ou abra um clube buscando a obra. A meta é de 50 capítulos
            em sete dias. O debate acontece nos comentários da obra.
          </p>
        </>
      )}
      <form
        key={tab}
        className="epoch-tools"
        onSubmit={(e) => {
          e.preventDefault();
          search(String(new FormData(e.currentTarget).get("term")).trim().replace(/^@/, ""));
        }}
      >
        <input
          name="term"
          aria-label="Buscar obra ou lista"
          placeholder={tab === "Listas" ? "Obra ou @usuário" : "Nome da obra"}
          minLength={2}
          maxLength={70}
        />
        <button>Buscar</button>
        <button type="reset" onClick={() => search("")}>
          Limpar
        </button>
        {tab === "Listas" && (
          <select
            aria-label="Lista pública"
            value={shelf}
            onChange={(e) => setShelf(e.target.value)}
          >
            {shelves.slice(0, 3).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        )}
      </form>
      {!v ? (
        q.isError ? (
          <button onClick={() => void q.refetch()}>Recarregar comunidade</button>
        ) : (
          <p role="status">Carregando comunidade…</p>
        )
      ) : (
        <>
          {term && !v.matches.length && <p>Não encontrei obras com esse nome.</p>}
          {v.matches.map((m) => {
            const existing = v.lists.some((l) => l.mine && l.id === m.id && l.kind === shelf);
            return (
              <div className="epoch-line" key={m.id}>
                <Work book={m} />
                {tab === "Amigos" ? (
                  <button disabled={!buddy || send.isPending} onClick={() => recommend(m)}>
                    {buddy ? "Recomendar a @" + buddy.username : "Selecione um amigo"}
                  </button>
                ) : (
                  <button
                    disabled={save.isPending || existing}
                    onClick={() => change(m.id, shelf, true)}
                  >
                    {existing
                      ? "Adicionada"
                      : shelf === "Clube"
                        ? "Participar"
                        : "Adicionar em " + shelf}
                  </button>
                )}
              </div>
            );
          })}
          {tab === "Amigos" && (
            <section>
              <h2>Atividade dos amigos</h2>
              {!v.feed.length && (
                <p>
                  Quando um amigo publicar uma lista ou compartilhar uma leitura, a atividade
                  aparecerá aqui.
                </p>
              )}
              {v.feed.map((m, i) => (
                <div className="epoch-line" key={i}>
                  <span>
                    <Link to="/perfil/$username" params={{ username: m.username }}>
                      @{m.username}
                    </Link>{" "}
                    · {m.label} · {formatRelativeDate(m.stamp)}
                  </span>
                  <Work book={m} />
                </div>
              ))}
            </section>
          )}
          {tab === "Listas" &&
            [true, false].map((mine) => (
              <section key={String(mine)}>
                <h2>{mine ? "Minha lista · " + shelf : "Da comunidade"}</h2>
                {!v.lists.some((x) => x.mine === mine && x.kind === shelf) && (
                  <p>Sem obras nesta lista.</p>
                )}
                {v.lists
                  .filter((x) => x.mine === mine && x.kind === shelf)
                  .map((m) => (
                    <div className="epoch-line" key={m.username + m.id}>
                      <Work book={m} />
                      {mine ? (
                        <button
                          disabled={save.isPending}
                          onClick={() => change(m.id, shelf, false)}
                        >
                          Remover
                        </button>
                      ) : (
                        <Link to="/perfil/$username" params={{ username: m.username }}>
                          @{m.username}
                        </Link>
                      )}
                    </div>
                  ))}
              </section>
            ))}
          {tab === "Clubes" && (
            <section>
              {!v.clubs.length && <p>Busque uma obra para iniciar o primeiro clube.</p>}
              {v.clubs.map((m) => (
                <div className="epoch-line" key={m.id}>
                  <div>
                    <Work book={m} />
                    <p>
                      {m.members} membros · {m.reads} / 50 capítulos
                    </p>
                    <progress aria-label={m.title} max={50} value={m.reads} />
                  </div>
                  <button
                    disabled={save.isPending}
                    onClick={() => change(m.id, "Clube", !m.joined)}
                  >
                    {m.joined ? "Sair do clube" : "Entrar no clube"}
                  </button>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </>
  );
}
