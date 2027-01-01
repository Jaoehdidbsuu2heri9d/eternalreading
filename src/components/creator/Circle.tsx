import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { creator, powers, skills, roman, graces, answers, type Power, type Action } from "./powers";
import { supabase } from "@/integrations/supabase/client";
import { avatarStill } from "@/lib/media";
import { UserAvatar } from "../UserAvatar";
import { CreatorNotice } from "./CreatorNotice";
import { Gift } from "./Gift";
import { Seraph } from "./Seraph";
import "./circle.css";
const direct: Power[] = [
  "observe",
  "message",
  "xp",
  "coins",
  "skill",
  "grace",
  "contract",
  "appoint",
];
function usePortraits(uid: string, ids: string[]) {
  return useQuery({
    queryKey: ["creator-portraits", uid, ids],
    enabled: ids.length > 0,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async ({ signal }) => {
      const { data } = await supabase
        .rpc("public_profiles_by_ids", { p_ids: ids })
        .abortSignal(signal);
      const rows = data ?? [];
      const paths = rows.flatMap((p) => (p.avatar_path ? [avatarStill(p.avatar_path)] : []));
      const signed = paths.length
        ? await supabase.storage.from("avatars").createSignedUrls(paths, 3600)
        : null;
      const urls = new Map(signed?.data?.map((x) => [x.path, x.signedUrl]));
      return new Map(
        rows.map((p) => [
          p.id,
          (p.avatar_path && urls.get(avatarStill(p.avatar_path))) || p.avatar_url,
        ]),
      );
    },
  }).data;
}

export default function Circle({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const key = ["creator", uid];
  const q = useQuery({
    queryKey: key,
    queryFn: () => creator({ op: "hub" }),
    retry: false,
    staleTime: 5000,
  });
  const [name, setName] = useState("");
  const [target, setTarget] = useState<{ id: string; name: string } | null>(null);
  const [kind, setKind] = useState<Power>("observe");
  const [body, setBody] = useState("");
  const [amount, setAmount] = useState(1);
  const act = useMutation({
    mutationFn: (a: Action) => creator(a),
    onMutate: () => qc.cancelQueries({ queryKey: key }),
    onSuccess: (state, a) => {
      qc.setQueryData(key, state);
      if (a.op === "search") {
        setTarget(state.target);
        return;
      }
      setBody("");
      for (const prefix of ["eternal-anomaly", "divinity", "divine-marks", "admin-anomaly"])
        void qc.invalidateQueries({ queryKey: [prefix] });
    },
  });
  const [preview, setPreview] = useState(false);
  const state = q.data;
  const wings = usePortraits(uid, state?.seats?.map((s) => s.id) ?? []);
  const portrait = usePortraits(uid, target && !wings?.has(target.id) ? [target.id] : []);
  if (!state)
    return (
      <section className="rpg-panel">
        {q.isPending ? (
          "Lendo as estrelas…"
        ) : (
          <button onClick={() => void q.refetch()}>
            Constelação indisponível · Tentar de novo
          </button>
        )}
      </section>
    );
  const seats = state.seats ?? [];
  const mine = seats.find((s) => s.mine);
  const occupied = seats.some((s) => s.id === target?.id);
  const confirm = (op: Power, id: string, n: number, question: string, note = "") => {
    if (!window.confirm(question)) return;
    act.mutate({
      op,
      payload: { target: id, amount: n, body: note.trim(), request: crypto.randomUUID() },
    });
  };
  const max = kind === "coins" ? 20 : 100;
  return (
    <fieldset id="criador" className="cr-circle" disabled={act.isPending}>
      <header>
        <Seraph />
        <small>Constelação única · EX</small>
        <h2>Aquele que Escreveu a Eternidade</h2>
        <p>
          {state.master
            ? "Autoridade absoluta · +24 de poder"
            : mine
              ? "Asa " + roman[mine.seat - 1] + " · Selo do Firmamento · +10 de poder"
              : "Doze Asas guardam o trono do Criador."}
        </p>
        {state.blessing && (
          <p>Última bênção · +4 de poder até {new Date(state.blessing).toLocaleString("pt-BR")}</p>
        )}
      </header>
      <div className="rpg-row">
        <h3>As 12 Asas do Criador · {seats.length}/12</h3>
        <button
          onClick={() => {
            act.reset();
            void q.refetch();
          }}
        >
          Atualizar
        </button>
      </div>
      {state.prayers?.map((p) => (
        <section key={p.event + p.id} className="rpg-panel border-amber-300/40">
          <small>✦ Chamado da Asa · {p.boss}</small>
          {state.master ? (
            <>
              <h3>@{p.name} pediu sua ajuda</h3>
              <p>Escolha um efeito para os próximos ataques até o fim desta batalha.</p>
              <div className="cr-actions">
                {[1, 2, 3, 0].map((answer) => (
                  <button
                    key={answer}
                    onClick={() => {
                      if (
                        window.confirm(
                          (answer ? answers[answer] : "Recusar pedido") + " · @" + p.name + "?",
                        )
                      )
                        act.mutate({
                          op: "answer",
                          payload: { target: p.id, event: p.event, answer },
                        });
                    }}
                  >
                    {answer ? answers[answer] : "Recusar"}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p>{p.answer === null ? "O Criador recebeu seu pedido." : answers[p.answer]}</p>
          )}
        </section>
      ))}
      <div className="cr-seats">
        {roman.map((label, i) => {
          const s = seats.find((x) => x.seat === i + 1);
          return (
            <div key={label} data-filled={!!s}>
              <strong>✧ {label}</strong>
              {s && (
                <span className="cr-seat-face">
                  <UserAvatar
                    username={s.name}
                    avatarUrl={wings?.get(s.id)}
                    showFrame={false}
                    size={40}
                  />
                </span>
              )}
              <span>{s?.name ?? "Livre"}</span>
              {s && state.master && (
                <button
                  onClick={() =>
                    confirm(
                      "remove",
                      s.id,
                      s.seat,
                      "Retirar " + s.name + " da posição de Asa " + label + "?",
                    )
                  }
                >
                  Retirar
                </button>
              )}
            </div>
          );
        })}
      </div>
      {state.master && (
        <section className="rpg-panel">
          <small>Somente para o Criador</small>
          <h3>Intervir na história</h3>
          <form
            className="cr-search"
            onSubmit={(e) => {
              e.preventDefault();
              setTarget(null);
              act.mutate({ op: "search", payload: { name: name.trim().replace(/^@/, "") } });
            }}
          >
            <input
              aria-label="Usuário"
              value={name}
              placeholder="@nome exato"
              maxLength={64}
              onChange={(e) => {
                setName(e.target.value);
                setTarget(null);
                act.reset();
              }}
            />
            <button disabled={!name.trim()}>Buscar</button>
          </form>
          {target && (
            <>
              <div className="cr-target">
                <UserAvatar
                  userId={target.id}
                  username={target.name}
                  avatarUrl={wings?.get(target.id) ?? portrait?.get(target.id)}
                  size={60}
                />
                <h3>@{target.name}</h3>
              </div>
              <div className="cr-actions">
                {direct.map((x) => (
                  <button
                    key={x}
                    aria-pressed={kind === x}
                    onClick={() => {
                      setKind(x);
                      setAmount(
                        x === "contract"
                          ? 5
                          : x === "appoint"
                            ? roman.findIndex((_, i) => !seats.some((s) => s.seat === i + 1)) + 1
                            : 1,
                      );
                      act.reset();
                    }}
                  >
                    {powers[x]}
                  </button>
                ))}
              </div>
              {kind === "observe" && (
                <p>
                  O próximo capítulo validado anuncia sua presença. O histórico do leitor é privado.
                </p>
              )}
              {(kind === "xp" || kind === "coins") && (
                <label>
                  Valor · até {max} por leitor a cada 24h
                  <input
                    type="number"
                    min={1}
                    max={max}
                    value={amount || ""}
                    onChange={(e) => setAmount(Number(e.target.value))}
                  />
                </label>
              )}
              {kind === "grace" && (
                <label>
                  Bênção de combate · 1 hora a partir do envio, uma por leitor a cada 24 h
                  <select value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
                    {graces.slice(1).map((name, i) => (
                      <option value={i + 1} key={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {kind === "skill" && (
                <label>
                  Habilidade permanente
                  <select value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
                    {skills.map(
                      (x, i) =>
                        i > 0 && (
                          <option key={x} value={i}>
                            {x}
                          </option>
                        ),
                    )}
                  </select>
                </label>
              )}
              {kind === "contract" && (
                <label>
                  Meta em sete dias
                  <select value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
                    {[5, 10, 20].map((n) => (
                      <option key={n} value={n}>
                        {n} capítulos · {n * 5} XP
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {kind === "appoint" && (
                <label>
                  Asa
                  <select value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
                    {roman.map((x, i) => (
                      <option key={x} disabled={seats.some((s) => s.seat === i + 1)} value={i + 1}>
                        {x}
                      </option>
                    ))}
                  </select>
                  {occupied ? "Leitor já nomeado" : seats.length === 12 ? "Todos ocupados" : ""}
                </label>
              )}
              <textarea
                aria-label="Mensagem do Criador"
                value={body}
                maxLength={240}
                placeholder={
                  ["message", "contract"].includes(kind)
                    ? "Escreva sua mensagem"
                    : "Mensagem opcional"
                }
                onChange={(e) => setBody(e.target.value)}
              />
              <button
                type="button"
                disabled={amount < 1 || !Number.isInteger(amount) || amount > max}
                onClick={() => setPreview(true)}
              >
                Prévia do aviso
              </button>
              {preview && (
                <CreatorNotice
                  preview
                  letter={{ kind, amount, body: body.trim() }}
                  close={() => setPreview(false)}
                />
              )}
              <button
                disabled={
                  (!body.trim() && ["message", "contract"].includes(kind)) ||
                  (kind === "appoint" &&
                    (occupied || seats.length === 12 || seats.some((s) => s.seat === amount))) ||
                  amount < 1 ||
                  !Number.isInteger(amount) ||
                  amount > max
                }
                onClick={() =>
                  confirm(
                    kind,
                    target.id,
                    amount,
                    powers[kind] +
                      " para @" +
                      target.name +
                      "? " +
                      (kind === "grace"
                        ? graces[amount]
                        : kind === "skill"
                          ? skills[amount]
                          : ["coins", "xp", "contract", "appoint"].includes(kind)
                            ? amount
                            : ""),
                    body,
                  )
                }
              >
                Confirmar · {powers[kind]}
              </button>
            </>
          )}
          <h3>Decretos mundiais</h3>
          <div className="rpg-row">
            <button
              onClick={() =>
                confirm(
                  "bless",
                  "",
                  0,
                  "Conceder +4 de poder a todos por uma hora? Uma vez a cada 24h.",
                )
              }
            >
              Abençoar todos · 1h
            </button>
            <button
              onClick={() =>
                confirm(
                  "summon",
                  "",
                  0,
                  "Invocar uma anomalia agora, respeitando o intervalo da agenda?",
                )
              }
            >
              Invocar anomalia
            </button>
          </div>
          <details>
            <summary>Últimas intervenções</summary>
            {state.recent?.map((x, i) => (
              <p key={i}>
                {new Date(x.issued).toLocaleString("pt-BR")} · {powers[x.kind]} ·{" "}
                {x.name ?? "Mundo"} {x.claimed ? "✓" : ""}
              </p>
            ))}
          </details>
        </section>
      )}
      {act.error && <p role="alert">{act.error.message}</p>}
      {act.isSuccess && act.variables.op !== "search" && (
        <p role="status">
          ✦{" "}
          {act.variables.op === "answer"
            ? "Resposta enviada à Asa"
            : powers[act.variables.op as Power]}{" "}
          · Intervenção registrada
        </p>
      )}
      {state.skills?.map((n) => (
        <strong key={n}>EX · {skills[n]}</strong>
      ))}
      <h3>Mensagens do Criador</h3>
      {state.inbox?.map((x) => <Gift key={x.id} letter={x} />) ?? (
        <p>Quando o Criador intervier na sua história, a mensagem ficará aqui.</p>
      )}
    </fieldset>
  );
}
