import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { pulse, kinds, stamp, safeLink, type Post } from "@/lib/pulse";
import "../pulse/pulse.css";
type Option = { id: string; name: string };
type Report = {
  items: (Post & {
    stopped: boolean;
    code: string | null;
    views: number;
    clicks: number;
    claims: number;
    votes: number;
    username: string | null;
    vip: boolean;
    min_level: number;
  })[];
  crates: Option[];
  cosmetics: Option[];
};
export function AdminPulse() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["pulse-admin"],
    queryFn: () => pulse<Report>("admin"),
    retry: false,
  });
  const [kind, select] = useState<keyof typeof kinds>("news");
  const [crate, setCrate] = useState("");
  const send = useMutation({
    mutationFn: async (input: HTMLFormElement | string) => {
      if (typeof input === "string") return pulse("stop", { id: input });
      const f = new FormData(input);
      const str = (k: string) => String(f.get(k) ?? "").trim();
      const date = (k: string) =>
        str(k) ? new Date(str(k)).toISOString() : new Date().toISOString();
      const options = str("options")
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
      const starts = date("starts"),
        ends = date("ends");
      if (str("event_at") && (date("event_at") <= starts || date("event_at") >= ends))
        throw new Error("Escolha uma data de evento entre o anúncio e o término.");
      if (ends <= starts || Date.parse(ends) <= Date.now())
        throw new Error("O término deve ser posterior à abertura.");
      if (str("link") && safeLink(str("link")) !== str("link"))
        throw new Error("Use um caminho interno, por exemplo /loja.");
      if (
        kind === "poll" &&
        (options.length < 2 ||
          options.length > 6 ||
          new Set(options).size !== options.length ||
          options.some((x) => x.length > 80))
      )
        throw new Error("Use de 2 a 6 opções diferentes de até 80 caracteres.");
      if (
        ["gift", "secret", "code"].includes(kind) &&
        !str("cosmetic") &&
        !crate &&
        !Number(str("coins"))
      )
        throw new Error("Inclua ao menos um prêmio.");
      return pulse("create", {
        kind,
        title: str("title"),
        body: str("body"),
        image: str("image"),
        link: str("link"),
        label: str("label"),
        event_at: str("event_at") ? date("event_at") : null,
        starts,
        ends,
        popup: f.has("popup"),
        level: Number(str("level")),
        recipient: str("recipient"),
        vip: f.has("vip"),
        coins: Number(str("coins")),
        goal: Number(str("goal")),
        crate,
        quantity: crate ? Number(str("quantity")) : 0,
        cosmetic: str("cosmetic"),
        options,
        code: str("code"),
      });
    },
    onSuccess: (_, input) => {
      if (typeof input !== "string") {
        input.reset();
        select("news");
        setCrate("");
      }
      for (const key of ["pulse-admin", "notifications", "pulse-feed"])
        void qc.invalidateQueries({ queryKey: [key] });
    },
  });
  if (!list.data) return <p role="status">{list.error?.message ?? "Carregando comunicação…"}</p>;
  return (
    <div className="pulse space-y-4">
      <form
        className="panel space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          send.mutate(e.currentTarget);
        }}
      >
        <h2 className="text-xl font-black">Publicar no Eternal Pulse</h2>
        <fieldset disabled={send.isPending} className="grid min-w-0 gap-3 sm:grid-cols-2">
          <label>
            Formato
            <select value={kind} onChange={(e) => select(e.target.value as keyof typeof kinds)}>
              {Object.entries(kinds).map(([k, v]) => (
                <option value={k} key={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Título
            <input required name="title" minLength={2} maxLength={100} />
          </label>
          <label className="sm:col-span-2">
            Mensagem
            <textarea name="body" required rows={4} maxLength={3000} />
          </label>
          <label>
            Imagem ou GIF (HTTPS)
            <input name="image" type="url" pattern="https://.+" maxLength={1000} />
          </label>
          <label>
            Destinatário (vazio envia a todos elegíveis)
            <input name="recipient" placeholder="Nome de usuário" />
          </label>
          <label>
            Botão · caminho interno
            <input name="link" placeholder="/loja" />
          </label>
          <label>
            Texto do botão
            <input name="label" maxLength={40} />
          </label>
          <label>
            Início local (vazio abre agora)
            <input type="datetime-local" name="starts" />
          </label>
          {["event", "preview", "collection", "maintenance", "secret"].includes(kind) && (
            <label>
              Data do evento (opcional, após o anúncio)
              <input type="datetime-local" name="event_at" />
            </label>
          )}
          <label>
            Término local
            <input required type="datetime-local" name="ends" />
          </label>
          <label>
            Nível mínimo
            <input name="level" type="number" min={0} defaultValue={0} />
          </label>
          <div className="space-y-2 self-center">
            <label>
              <input type="checkbox" name="vip" />
              Apenas assinantes
            </label>
            {kind !== "code" && (
              <label>
                <input type="checkbox" name="popup" />
                Mostrar uma vez ao entrar
              </label>
            )}
          </div>
          {kind === "poll" && (
            <label>
              Opções da votação, uma por linha
              <textarea name="options" required />
            </label>
          )}
          {kind === "code" && (
            <label>
              Código promocional (6 a 40 caracteres)
              <input name="code" pattern="[a-zA-Z0-9_\-]{6,40}" required />
            </label>
          )}
          <p className="sm:col-span-2 text-sm text-muted-foreground">
            Recompensas opcionais · um resgate por conta. Leituras novas contam a partir da
            abertura. Itens numerados ficam de fora.
          </p>
          <label>
            Eternal Coins
            <input type="number" min={0} max={100000} name="coins" defaultValue={0} />
          </label>
          <label>
            Capítulos para liberar
            <input
              key={kind}
              name="goal"
              type="number"
              min={kind === "secret" ? 1 : 0}
              max={1000}
              defaultValue={kind === "secret" ? 3 : 0}
              required
            />
          </label>
          <label>
            Cosmético
            <select name="cosmetic">
              <option value="">Nenhum</option>
              {list.data.cosmetics.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Baú
            <select value={crate} onChange={(e) => setCrate(e.target.value)}>
              <option value="">Nenhum</option>
              {list.data.crates.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          {crate && (
            <label>
              Quantidade
              <input type="number" min={1} max={10} defaultValue={1} name="quantity" required />
            </label>
          )}
        </fieldset>
        <button className="cta" disabled={send.isPending}>
          Publicar ou agendar
        </button>
        {send.isError && <p role="alert">{send.error.message}</p>}
        {send.isSuccess && (
          <p role="status">
            {typeof send.variables === "string" ? "Campanha encerrada." : "Campanha salva."}
          </p>
        )}
      </form>
      <div className="rail justify-between">
        <h3 className="font-bold">Histórico de campanhas</h3>
        <button className="chip" onClick={() => void list.refetch()}>
          Atualizar métricas
        </button>
      </div>
      {list.data.items.map((p) => (
        <div className="panel space-y-2 text-sm" key={p.id}>
          <strong>
            {p.title} · {kinds[p.kind]} {p.code}
          </strong>
          <p>
            {stamp(p.starts)} — {stamp(p.ends)} · {p.username ?? "Todos"} · Nível {p.min_level}+{" "}
            {p.vip ? "· VIP" : ""}
          </p>
          <p>
            {p.views} visualizações · {p.clicks} cliques · {p.claims} resgates · {p.votes} votos
          </p>
          {p.stopped || Date.parse(p.ends) <= list.dataUpdatedAt ? (
            "Encerrada"
          ) : (
            <button
              type="button"
              disabled={send.isPending}
              className="chip"
              onClick={() => {
                if (confirm("Encerrar esta campanha e os resgates pendentes?")) send.mutate(p.id);
              }}
            >
              Encerrar
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
