import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { UserAvatar } from "@/components/UserAvatar";
import { YearStory } from "./YearStory";
import { Goals } from "./Activities";
import { view, type Controls } from "./api";

type Person = {
  username: string;
  uid: string;
  avatar_url: string | null;
  avatar_path: string | null;
  score: number;
  titles: string[] | null;
};
type Memory = {
  id: string;
  username: string;
  body: string;
  mine: boolean;
  hearts: number;
  reports: number;
  reported: boolean;
  liked: boolean;
  hidden: boolean;
  featured: boolean;
};
type Books = { title: string; n: number }[];
type Recap = {
  books: Books | null;
  saved: Books | null;
  reads: number;
  people: number;
  activities: number;
  honors: number;
};

function Bars({ books }: { books: Books | null }) {
  return (
    <>
      {books?.length ? (
        books.map((b, i) => (
          <p key={i}>
            {b.title} · {b.n}
            <progress value={b.n} max={books[0]?.n ?? 1} aria-label={b.title} />
          </p>
        ))
      ) : (
        <p>Ainda sem dados.</p>
      )}
    </>
  );
}
export function Pages({
  page,
  set,
  next,
}: {
  page: number;
  set: (p: number) => void;
  next: boolean;
}) {
  return (
    <div className="ball-strip">
      <button disabled={!page} onClick={() => set(page - 1)}>
        Anterior
      </button>
      Página {page + 1}
      <button disabled={!next} onClick={() => set(page + 1)}>
        Próxima
      </button>
    </div>
  );
}
export function Community(props: Controls & { tab: string }) {
  const { tab, home, run, busy, live, uid } = props;
  const [page, set] = useState(0);
  const section = tab === "Mural" ? "wall" : tab === "Coroação" ? "rank" : "recap";
  const q = useQuery({
    queryKey: ["ball", uid, section, page],
    queryFn: () => view<Memory[] | Person[] | Recap>(section, page),
    enabled: tab !== "Awards" && tab !== "Retrospectiva",
    staleTime: 15000,
  });
  const spec = home.rules.find((r) => r.kind === "event")!.spec;
  if (tab === "Retrospectiva")
    return (
      <>
        <YearStory uid={uid} />
        <details>
          <summary>Balanço do baile e galeria de memórias</summary>
          <Community {...props} tab="Balanço" />
        </details>
      </>
    );
  if (tab === "Awards")
    return (
      <>
        <h2>The Anniversary Awards</h2>
        <p>Um voto por categoria. A escolha é definitiva.</p>
        <div className="ball-grid">
          {home.rules
            .filter((r) => r.kind === "poll")
            .map((r) => {
              const votes = home.votes?.[r.id] ?? {},
                sum = Object.values(votes).reduce((a, b) => a + b, 0);
              const mine = home.log.find((l) => l.ref === r.id)?.result;
              return (
                <article key={r.id}>
                  <small>{sum} votos</small>
                  <h3>{r.name}</h3>
                  <p>{r.body}</p>
                  {!r.spec.options?.length && <p>Aguardando indicações da equipe.</p>}
                  {r.spec.options?.map((opt) => (
                    <div key={opt}>
                      <button
                        disabled={busy || !live || home.day < r.day || !!mine}
                        onClick={() => void run("poll", r.id, { value: opt })}
                      >
                        {mine === opt ? "✓ " : ""}
                        {opt} · {votes[opt] ?? 0}
                      </button>
                      <progress aria-label={opt} max={sum || 1} value={votes[opt] ?? 0} />
                    </div>
                  ))}
                </article>
              );
            })}
        </div>
      </>
    );
  if (!q.data)
    return q.isError ? (
      <button onClick={() => void q.refetch()}>Tentar carregar novamente</button>
    ) : (
      <p>Consultando o livro…</p>
    );
  if (section === "recap") {
    const data = q.data as Recap;
    return (
      <>
        <h2>O baile em números</h2>
        <p>Leituras validadas na Eternal durante o baile e conquistas da comunidade.</p>
        <div className="ball-grid">
          {Object.entries({
            "Capítulos lidos": data.reads,
            "Participantes ativos": data.people,
            "Atividades registradas": data.activities,
            "Homenagens recebidas": data.honors,
          }).map(([k, n]) => (
            <article key={k}>
              <small>{k}</small>
              <h2>{n.toLocaleString("pt-BR")}</h2>
            </article>
          ))}
        </div>
        <div className="ball-grid">
          <article>
            <h3>Mais lidas do baile</h3>
            <Bars books={data.books} />
          </article>
          <article>
            <h3>Mais salvas nas bibliotecas · geral</h3>
            <Bars books={data.saved} />
          </article>
        </div>
        <h2>Galeria de memórias</h2>
        <Community {...props} tab="Mural" key="memories" />
      </>
    );
  }
  if (section === "rank") {
    const people = q.data as Person[];
    return (
      <>
        <h2>A Coroação</h2>
        <p>
          {spec.reads} pontos por capítulo validado e {spec.activity} por atividade (missões,
          enigmas, caça, votos, homenagens e presentes diários). Empates favorecem a entrada mais
          antiga. Compras não pontuam.
        </p>
        <Goals {...props} kind="honor" />
        <h2>Galeria de participantes</h2>
        {!people.length && <p>Ninguém nesta página ainda.</p>}
        {people.map((p, i) => (
          <div key={p.uid} className="ball-row">
            <b>#{page * 30 + i + 1}</b>
            <UserAvatar
              username={p.username}
              avatarPath={p.avatar_path}
              avatarUrl={p.avatar_url}
              size={44}
            />
            <div>
              <h3>{p.username}</h3>
              <p>{p.titles?.join(" · ")}</p>
            </div>
            <strong>{p.score} pts</strong>
          </div>
        ))}
        <Pages page={page} set={set} next={people.length === 30} />
      </>
    );
  }
  const notes = q.data as Memory[];
  return (
    <>
      <h2>Nossa História</h2>
      <p>Até {spec.limit} memórias por pessoa, com um minuto entre publicações. Sem links.</p>
      {live && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            if (await run("post", "", { value: new FormData(f).get("message") })) {
              f.reset();
              set(0);
            }
          }}
        >
          <textarea
            required
            minLength={3}
            maxLength={360}
            name="message"
            placeholder="Que história te trouxe até aqui?"
            aria-label="Sua memória"
          />
          <button disabled={busy}>Assinar o livro</button>
        </form>
      )}
      {!notes.length && <p>Sem memórias nesta página.</p>}
      <div className="ball-grid">
        {notes.map((m) => (
          <article key={m.id} className="memory">
            <small>
              {m.featured ? "Destaque · " : ""}
              {m.username}
            </small>
            <h3>{m.body}</h3>
            <button
              disabled={!live || m.mine || busy || m.liked}
              onClick={() => void run("heart", m.id)}
            >
              {m.liked ? "Curtida" : "Curtir"} · {m.hearts}
            </button>
            {!m.mine && (
              <button disabled={busy || m.reported} onClick={() => void run("report", m.id)}>
                {m.reported ? "Denunciado" : "Denunciar"}
              </button>
            )}
            {home.admin && (
              <>
                <p>
                  {m.reports} denúncias {m.hidden && " · Oculta"}
                </p>
                {["show", "feature", "hide"].map((value, i) => (
                  <button
                    disabled={busy}
                    key={value}
                    onClick={() => void run("moderate", m.id, { value })}
                  >
                    {["Restaurar", "Destacar", "Ocultar"][i]}
                  </button>
                ))}
              </>
            )}
          </article>
        ))}
      </div>
      <Pages page={page} set={set} next={notes.length === 30} />
    </>
  );
}
