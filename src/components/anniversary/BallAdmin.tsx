import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pages } from "./Community";
import {
  kinds,
  metricNames,
  tickets,
  view,
  type Controls,
  type Entry,
  type Rule,
  type Spec,
} from "./api";

type Report = {
  rules: Rule[];
  transactions: Entry[] | null;
  guests: { username: string; joined: string; uid: string }[] | null;
};
const numbers: Partial<Record<keyof Spec, string>> = {
  amount: "Cristais",
  goal: "Meta",
  price: "Preço",
  limit: "Mensagens por pessoa (1 a 10)",
  reads: "Pontos por leitura",
  activity: "Pontos por atividade",
  coupon: "Cupom em Cristais",
};
const fields: Partial<Record<keyof Spec, string>> = {
  image: "Caminho da arte",
  answer: "Resposta",
  hint: "Pista",
  path: "Página (ex. /loja)",
};
export function BallAdmin(props: Controls) {
  const { uid, busy, run, home } = props;
  const [page, set] = useState(0),
    [selection, select] = useState("ball"),
    [creating, create] = useState("shop");
  const q = useQuery({
    queryKey: ["ball", uid, "admin", page],
    queryFn: () => view<Report>("admin", page),
  });
  if (!q.data)
    return q.isError ? (
      <button onClick={() => void q.refetch()}>Tentar novamente</button>
    ) : (
      <p>Consultando o painel…</p>
    );
  const { rules, transactions, guests } = q.data;
  const rule = rules.find((r) => r.id === selection);
  const kind = rule?.kind ?? creating;
  const defaults: Record<string, Spec> = {
    poll: { options: [] },
    shop: { price: 100 },
    letter: { coupon: 0 },
    riddle: { answer: "", hint: "" },
    hunt: { path: "/inicio", image: "/anniversary/iris.webp" },
    mission: { goal: 1, metric: "reads" },
    honor: { goal: 1, metric: "days" },
    draw: { drops: [{ amount: 10, items: [], weight: 1, rarity: "Comum" }], token: "spin" },
  };
  const spec = rule?.spec ?? defaults[kind] ?? {};
  const rewards = !["poll", "event", "shop"].includes(kind);
  return (
    <>
      <h2>Administração do baile</h2>
      <p>
        Desative para retirar um produto ou encerrar uma votação. A duração é de seis dias a partir
        da data inicial. O mural tem controles de moderação na própria aba.
      </p>
      <article>
        <select
          aria-label="Editar atividade"
          value={selection}
          onChange={(e) => select(e.target.value)}
        >
          <option value="new">Criar atividade ou produto</option>
          {rules.map((r) => (
            <option key={r.id} value={r.id}>
              {r.active ? "" : "[Pausado] "}
              {kinds[r.kind]} · {r.name}
            </option>
          ))}
        </select>
        {!rule && (
          <select aria-label="Tipo" value={creating} onChange={(e) => create(e.target.value)}>
            {Object.keys(defaults).map((k) => (
              <option key={k} value={k}>
                {kinds[k]}
              </option>
            ))}
          </select>
        )}
        <form
          className="ball-form"
          key={selection + kind}
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const str = (k: string) => String(f.get(k) ?? "").trim();
            const s: Spec = { ...spec };
            for (const k of Object.keys(numbers))
              if (f.has(k)) Object.assign(s, { [k]: Number(str(k)) });
            for (const k of [...Object.keys(fields), "start", "metric", "token"])
              if (f.has(k)) Object.assign(s, { [k]: str(k) });
            if (kind === "poll")
              s.options = [
                ...new Set(
                  str("options")
                    .split("\n")
                    .map((v) => v.trim())
                    .filter(Boolean),
                ),
              ];
            if (kind !== "poll" && kind !== "event") s.items = f.getAll("items").map(String);
            if (kind === "draw")
              s.drops = f.getAll("weight").flatMap((w, i) =>
                Number(w) > 0
                  ? [
                      {
                        weight: Number(w),
                        rarity: String(f.getAll("rarity")[i]),
                        amount: Number(f.getAll("prize")[i]),
                        items: [String(f.getAll("bonus")[i])].filter(Boolean),
                      },
                    ]
                  : [],
              );
            const id = rule?.id ?? crypto.randomUUID();
            if (
              await run("configure", id, {
                id,
                kind,
                name: str("name"),
                body: str("body"),
                day: Number(str("day")),
                active: f.has("active"),
                spec: s,
              })
            )
              select(id);
          }}
        >
          <label>
            Nome
            <input required name="name" maxLength={90} defaultValue={rule?.name} />
          </label>
          <label>
            Dia de liberação
            <input
              type="number"
              min="1"
              max="6"
              required
              readOnly={["event", "day"].includes(kind)}
              name="day"
              defaultValue={rule?.day ?? 1}
            />
          </label>
          <label className="wide">
            Texto
            <textarea name="body" maxLength={800} defaultValue={rule?.body} />
          </label>
          {kind === "event" && (
            <label>
              Primeiro dia
              <input type="date" required name="start" defaultValue={spec.start} />
            </label>
          )}
          {Object.entries(fields)
            .filter(([key]) => key in spec)
            .map(([key, title]) => (
              <label key={key}>
                {title}
                <input required name={key} defaultValue={String(spec[key as keyof Spec] ?? "")} />
              </label>
            ))}
          {Object.entries(numbers)
            .filter(
              ([key]) =>
                key in spec ||
                (key === "amount" && rewards) ||
                (key === "coupon" && kind === "letter"),
            )
            .map(([key, title]) => (
              <label key={key}>
                {title}
                <input
                  type="number"
                  min={["price", "goal", "limit"].includes(key) ? 1 : 0}
                  max={key === "limit" ? 10 : 100000}
                  required
                  name={key}
                  defaultValue={Number(spec[key as keyof Spec] ?? 0)}
                />
              </label>
            ))}
          {spec.metric && (
            <label>
              Critério
              <select name="metric" defaultValue={spec.metric}>
                {Object.entries(metricNames).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          )}
          {rewards && (
            <label>
              {kind === "draw" ? "Usar tentativa" : "Entregar tentativa"}
              <select name="token" defaultValue={spec.token ?? ""} required={kind === "draw"}>
                <option value="">Nenhuma</option>
                {Object.entries(tickets)
                  .filter(([k]) => kind !== "draw" || k !== "double")
                  .map(([k, v]) => (
                    <option value={k} key={k}>
                      {v}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {kind === "poll" && (
            <label className="wide">
              Indicações, uma por linha
              <textarea name="options" defaultValue={spec.options?.join("\n")} />
            </label>
          )}
          {kind === "draw" && (
            <div className="wide">
              Probabilidades relativas · peso zero remove a faixa. Informe peso, Cristais e item
              extra.
              {[...(spec.drops ?? []), null, null].map((drop, i) => (
                <div key={i} className="ball-form">
                  <select name="rarity" aria-label="Raridade" defaultValue={drop?.rarity}>
                    {["Comum", "Raro", "Épico", "Lendário", "Mítico"].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <input
                    name="weight"
                    type="number"
                    aria-label="Peso"
                    min="0"
                    max="10000"
                    defaultValue={drop?.weight ?? 0}
                  />
                  <input
                    name="prize"
                    type="number"
                    aria-label="Cristais"
                    min="0"
                    defaultValue={drop?.amount ?? 0}
                  />
                  <select name="bonus" aria-label="Prêmio" defaultValue={drop?.items[0] ?? ""}>
                    <option value="">Sem peça</option>
                    {home.items.map((p) => (
                      <option value={p.slug} key={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
          {!["poll", "event"].includes(kind) && (
            <details className="wide">
              <summary>Peças incluídas no resgate ou pacote</summary>
              {home.items.map((p) => (
                <label key={p.id}>
                  <input
                    type="checkbox"
                    name="items"
                    value={p.slug}
                    defaultChecked={spec.items?.includes(p.slug)}
                  />{" "}
                  {p.name}
                </label>
              ))}
            </details>
          )}
          <label>
            <input type="checkbox" name="active" defaultChecked={rule?.active ?? true} /> Disponível
          </label>
          <button disabled={busy}>Salvar</button>
        </form>
      </article>
      <details>
        <summary>Criar cosmético · Royal Masquerade</summary>
        <form
          className="ball-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            if (
              await run(
                "cosmetic",
                "ball-" + crypto.randomUUID(),
                Object.fromEntries(new FormData(f)),
              )
            )
              f.reset();
          }}
        >
          <input required name="name" minLength={2} maxLength={60} placeholder="Nome da peça" />
          <input name="body" required placeholder="Descrição" />
          <select name="slot" aria-label="Peça">
            {Object.entries({
              badge: "Insígnia",
              frame: "Moldura",
              effect: "Efeito",
              title: "Título",
              banner: "Banner",
              background: "Fundo",
              border: "Borda",
            }).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
          <select name="rarity" aria-label="Raridade">
            {["common", "rare", "epic", "legendary", "mythic"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <input type="color" name="color" defaultValue="#f3ca99" aria-label="Cor" />
          <input name="image" placeholder="Arte https:// ou /arquivo" />
          <button disabled={busy}>Criar peça</button>
        </form>
      </details>
      <h2>Participantes e transações</h2>
      <details>
        <summary>Participantes</summary>
        {guests?.map((g) => (
          <p key={g.uid}>
            {g.username} · {new Date(g.joined).toLocaleString("pt-BR")}
          </p>
        ))}
      </details>
      {transactions?.map((l, i) => (
        <p key={i}>
          {new Date(l.stamp).toLocaleString("pt-BR")} · {l.username} · {kinds[l.kind]} · {l.label} ·{" "}
          {l.amount} Cristais
        </p>
      ))}
      <Pages page={page} set={set} next={guests?.length === 30 || transactions?.length === 30} />
    </>
  );
}
