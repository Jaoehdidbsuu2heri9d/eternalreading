import { useState, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MoonStar, Castle, Swords, ScrollText, Globe2, RefreshCw } from "lucide-react";
import { living, type Realm } from "./api";
import { Exchanges, Sell } from "./Market";
import { Sovereignty } from "./Sovereignty";
import "./living.css";

const gifts: Record<string, string> = {
  Tempo: "Dois dias extras nos novos contratos",
  Espaço: "Progresso em dobro nos contratos",
  Morte: "+5 de dano contra o reflexo",
  Vazio: "Executa o reflexo com até 25% de vida",
  Criação: "Patrocínio dobrado a cada seis capítulos",
};
const tabs = [
  ["Jornada", ScrollText],
  ["Domínio", Castle],
  ["Rivais", Swords],
  ["Mundo", Globe2],
] as const;
const date = (iso: string) => iso.split("-").reverse().join("/");
function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article>
      <h3>{title}</h3>
      {children}
    </article>
  );
}
function RealmScene({ realm: r }: { realm: Realm }) {
  const castle = r.domain === "Castelo" || r.domain === "Reino";
  return (
    <div className="ls-land" data-theme={r.domain}>
      <svg viewBox="0 0 420 164" aria-hidden="true">
        <circle
          cx="210"
          cy="81"
          r="65"
          fill="none"
          stroke="currentColor"
          strokeDasharray="1 6"
          strokeWidth="3"
        />
        <circle cx="210" cy="81" r="54" fill="currentColor" />
        <path fill="#37305c" d="M0 60 56 85 92 74 142 112 220 95 275 107 365 65 420 81V164H0Z" />
        <g fill="#100e27">
          <path d="M0 110 59 99 112 129 209 104 315 124 390 93 420 104V164H0Z" />
          {Array.from({ length: r.stage * 2 - 1 }, (_, i) => {
            const x = 210 + 26 * (i - r.stage + 1);
            const y = 55 + Math.abs(i - r.stage + 1) * 14;
            return (
              <g key={i} transform={"translate(" + x + " " + y + ")"}>
                <rect x="-11" width="22" height="90" />
                {castle ? (
                  <path d="M-15 0 0-31 15 0Z" />
                ) : r.domain === "Templo" ? (
                  <path d="M-26 1 0-17 26 1Z" />
                ) : (
                  <circle r="13" />
                )}
                <path stroke="currentColor" strokeWidth="3" d="M0 10v12" />
              </g>
            );
          })}
        </g>
        <path d="M0 135Q94 104 210 141T420 120V164H0Z" fill="#09081a" />
      </svg>
      <strong>
        {r.domain} de {r.name}
      </strong>
      <p>
        Estágio {r.stage}/5 · {r.lineage || "Sangue latente"} · {r.alignment}
      </p>
      <p>
        ✧ {r.relic || "Sem relíquia em exposição"} · {r.victories} vitórias
      </p>
    </div>
  );
}
export default function Living({ uid, market }: { uid: string; market?: boolean }) {
  const [tab, setTab] = useState<number | null>(market ? null : 0);
  const qc = useQueryClient();
  const queryKey = ["divinity", uid, "living"];
  const q = useQuery({ queryKey, queryFn: () => living(), staleTime: 15000, retry: false });
  const act = useMutation({
    mutationFn: ({ op, arg }: { op: string; arg?: string }) => living(op, arg),
    onMutate: () => qc.cancelQueries({ queryKey }),
    onSuccess: (data, { op }) => {
      qc.setQueryData(queryKey, data);
      if (["buy", "reclass", "rebirth"].includes(op))
        for (const name of ["wallet", "coin-history", "rpg", "rpg-card", "profile"])
          void qc.invalidateQueries({ queryKey: [name, uid] });
    },
    onError: () => void q.refetch(),
  });
  const data = q.data;
  if (!data)
    return (
      <section className="rpg-panel">
        {q.isPending ? (
          "Abrindo seu universo…"
        ) : (
          <>
            <p>O Sistema Vivo ainda não está disponível.</p>
            <button onClick={() => void q.refetch()}>Tentar novamente</button>
          </>
        )}
      </section>
    );
  const { path: p, realm: r } = data;
  const duel = data.duels?.find((d) => d.current_week);
  const pending = data.duels?.some((d) => !d.current_week && !d.settled);
  const run = (op: string, arg?: string) => act.mutate(arg === undefined ? { op } : { op, arg });
  const button = (label: string, op: string, arg?: string, disabled = false) => (
    <button type="button" disabled={disabled || act.isPending} onClick={() => run(op, arg)}>
      {label}
    </button>
  );
  const active = p.mission && p.deadline && p.deadline > data.day;
  const goal = p.objective
    ? 1
    : p.mission === "Falcão de Âmbar"
      ? 10
      : p.mission === "Corvo sem Sombra"
        ? 30
        : 5;
  const refresh = (
    <button
      type="button"
      disabled={q.isFetching || act.isPending}
      onClick={() => {
        act.reset();
        void q.refetch();
      }}
    >
      <RefreshCw size={14} /> Atualizar
    </button>
  );
  return (
    <section
      id={market ? "mercado" : "sistema-vivo"}
      className="ls-world"
      aria-label={market ? "Mercado Negro" : "Sistema Vivo"}
    >
      {market ? (
        <div className="flex justify-end">{refresh}</div>
      ) : (
        <>
          <header>
            <div className="ls-orbit" aria-hidden="true">
              <MoonStar size={42} />
            </div>
            <small>◈ {data.eclipse ? "Eclipse em curso" : "Crônica de " + r.name}</small>
            <h2>{p.fulfilled ? p.fate : r.lineage || "O primeiro sinal"}</h2>
            <p>
              {r.alignment} · +{data.bonus} de poder · {p.steps} leituras na V4
            </p>
            {refresh}
          </header>
          <nav aria-label="Áreas do Sistema Vivo">
            {tabs.map(([name, Icon], i) => (
              <button
                key={name}
                aria-pressed={i === tab}
                onClick={() => {
                  setTab(i);
                  act.reset();
                }}
                disabled={act.isPending}
              >
                <Icon size={16} />
                {name}
              </button>
            ))}
          </nav>
        </>
      )}
      {act.error && <p role="alert">{act.error.message}</p>}
      {act.isSuccess && act.variables.op !== "visit" && (
        <p role="status">
          {act.variables.op === "buy"
            ? "Compra concluída. A relíquia já está no seu inventário."
            : act.variables.op === "reclass"
              ? "Classe alterada. Foram debitados 30.000 EC."
              : act.variables.op === "rebirth"
                ? "Linhagem alterada. Foram debitados 30.000 EC."
                : "O Sistema registrou sua decisão."}
        </p>
      )}
      {tab === 0 && (
        <>
          {p.voice && (
            <div className="ls-voice">
              <small>[ Acesso não autorizado ]</small>
              <h3>Tentativa de possessão</h3>
              <p>{p.voice}</p>
              <p>
                Permitir concede +1 de poder até sua próxima recusa. Sua decisão muda o alinhamento
                e a próxima visita.
              </p>
              <div className="rpg-row">
                {button("Resistir", "answer", "resistir")}
                {button("Permitir", "answer", "permitir")}
              </div>
            </div>
          )}
          <Sovereignty path={p} total={data.total} />
          <div className="ls-grid">
            <Card title="Sua profecia">
              <p>
                {p.fulfilled
                  ? "Você descobriu seu verdadeiro nome. O Conselho abriu as portas."
                  : "Quando sua história alcançar " +
                    p.goal +
                    " capítulos e seu reflexo cair, o céu revelará seu verdadeiro nome."}
              </p>
              <progress max={p.goal} value={Math.min(data.total, p.goal)} />
              <p>
                {data.total} capítulos · {p.slain} reflexos derrotados
              </p>
              <p>
                {r.lineage
                  ? "Linhagem · " + r.lineage
                  : "A partir de 5 capítulos, chance de 25% por leitura. Garantida na 12ª leitura da V4 se elegível."}
              </p>
            </Card>
            <Card title={active ? p.mission! : "Contratos celestiais"}>
              {active ? (
                <>
                  <p>
                    {p.mission === "Tigre de Cobalto"
                      ? "Dê o golpe final em uma anomalia com " + p.objective
                      : p.mission === "Baleia de Ossos"
                        ? "Retome " + p.objective + " e leia o último capítulo"
                        : p.mission === "Serpente do Meridiano"
                          ? "Comece cinco obras inéditas para você"
                          : "Leia " +
                            goal +
                            " capítulos " +
                            (goal === 10
                              ? "de qualquer obra"
                              : goal === 30
                                ? "de terror"
                                : p.mission === "Lobo Errante"
                                  ? "de ação, artes marciais ou terror"
                                  : "de romance, fantasia ou regressão")}{" "}
                    antes de {date(p.deadline!)}.
                  </p>
                  <progress max={goal} value={p.progress} />
                  <p>
                    {p.progress}/{goal} · 50 XP e um selo
                  </p>
                </>
              ) : (
                <p>
                  A leitura pode oferecer um desafio de batalha ou de retomar uma obra. Fora desses
                  casos, os cinco contratos comuns têm 20% de chance cada. Prazo normal de sete
                  dias.
                </p>
              )}
              <p>{p.contracts} concluídos · +1 de poder por contrato, até 3.</p>
            </Card>
            <Card title={p.health ? "Reflexo do abismo · Nv. " + p.foe : "Caçada pessoal"}>
              {p.health ? (
                <>
                  <progress max={30 + 10 * p.foe} value={p.health} />
                  <p>{p.health} PV restantes. Leia para atacar com seu poder celestial.</p>
                </>
              ) : (
                <p>O espelho desperta após três leituras e volta mais forte a cada vitória.</p>
              )}
              <p>Vitória · 25 XP e uma relíquia. Vilões e anti-heróis causam +3 de dano.</p>
            </Card>
            <Card title="Conhecimento dos gêneros">
              {Object.entries(p.studies).map(([name, n]) => (
                <div key={name} className="ls-line">
                  {name}
                  <span>
                    {n} {n >= 10 ? "✦" : "/ 10"}
                  </span>
                </div>
              ))}
              <p>
                Romance desperta Encantamento, fantasia desperta Mana e murim desperta Energia
                interna. A cada especialidade com 10 capítulos, +1 de poder, até 3.
              </p>
            </Card>
          </div>
          <Card title="Memória do Sistema">
            <p>
              {p.encounters} decisões · A presença pode voltar após 12 leituras. Chance de 15% a
              partir da 4ª leitura ou do retorno, garantida após mais 6.
            </p>
            {p.journal.length === 0 && (
              <p>Conclua um novo capítulo para receber seu primeiro sinal.</p>
            )}
            {p.journal.map((line, i) => (
              <p key={i} className="ls-line">
                ✦ {line}
              </p>
            ))}
          </Card>
        </>
      )}
      {tab === 1 && (
        <>
          <RealmScene realm={r} />
          <Card title="Construir no seu universo">
            <div className="rpg-row">
              {["Observatório", "Templo", "Castelo", "Reino"].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={r.domain === name}
                  disabled={act.isPending || p.steps < i * 15}
                  onClick={() => run("build", name)}
                >
                  {name} · {i * 15}
                </button>
              ))}
            </div>
            <p>
              O domínio cresce a cada 15 leituras da V4. Exponha uma peça no inventário do Mercado
              Negro.
            </p>
            {button(
              p.visitors ? "Fechar para visitas" : "Permitir visitas de amigos",
              "privacy",
              p.visitors ? "close" : "open",
            )}
          </Card>
          <Card title="Portais de amigos">
            {data.friends?.some((f) => f.open) ? (
              data.friends
                .filter((f) => f.open)
                .map((f) => (
                  <div className="ls-line" key={f.id}>
                    {f.name}
                    {button("Visitar", "visit", f.id)}
                  </div>
                ))
            ) : (
              <p>Nenhum amigo abriu o domínio para visitas ainda.</p>
            )}
            {data.visit && <RealmScene realm={data.visit} />}
          </Card>
        </>
      )}
      {tab === 2 && (
        <>
          <Card title="Rivalidade semanal">
            <p>
              Cada capítulo novo após o aceite vale um ponto. A semana termina na virada para
              segunda em Brasília. Quem vencer ganha um laurel decorativo.
            </p>
            {duel ? (
              <div className="ls-line">
                {duel.name}
                {duel.pending ? (
                  button("Cancelar convite", "cancel", duel.opponent)
                ) : (
                  <strong>
                    {duel.score} × {duel.other}
                  </strong>
                )}
              </div>
            ) : (
              <>
                {data.friends?.map((f) => (
                  <div className="ls-line" key={f.id}>
                    {f.name}
                    {f.invited ? (
                      <>
                        {button("Aceitar", "accept", f.id)}
                        {button("Recusar", "cancel", f.id)}
                      </>
                    ) : (
                      button("Desafiar", "invite", f.id)
                    )}
                  </div>
                )) || <p>Adicione um amigo para começar uma disputa.</p>}
              </>
            )}
          </Card>
          <Card title={"Histórico · " + r.victories + " vitórias"}>
            {pending && button("Registrar resultado anterior", "settle")}
            {data.duels
              ?.filter((x) => !x.current_week)
              .map((x) => (
                <div className="ls-line" key={x.week}>
                  {date(x.week)} · {x.name}
                  <span>
                    {x.score} × {x.other} ·{" "}
                    {x.score === x.other
                      ? "Empate"
                      : x.score > (x.other ?? 0)
                        ? "Vitória"
                        : "Derrota"}
                  </span>
                </div>
              ))}
          </Card>
        </>
      )}
      {tab === 3 && (
        <>
          <div className="ls-grid">
            <Card title="Autoridades mundiais">
              <p>
                Após a profecia, a cada 5 leituras da V4 há 20% de chance de conquistar uma
                autoridade livre. A cada 30, a tentativa é garantida. Um portador por poder durante
                7 dias · +3 de poder.
              </p>
              {data.crowns.map((c) => (
                <div key={c.name} className="ls-line">
                  <div>
                    {c.name}
                    <p>{gifts[c.name]}</p>
                  </div>
                  <span>
                    {c.owner ? (c.mine ? "Você" : c.owner) + " até " + date(c.until) : "Livre"}
                  </span>
                </div>
              ))}
            </Card>
            <Card title="Conselho dos Monarcas">
              <p>
                Vote no efeito do eclipse da próxima semana. Aurora concede 15 XP e Umbra concede
                uma Flor da noite eterna a cada 5 leituras durante o eclipse. Empate favorece
                Aurora.
              </p>
              {["Aurora", "Umbra"].map((name) => (
                <div className="ls-line" key={name}>
                  {name} · {data.votes?.[name] ?? 0} votos
                  {button(
                    data.vote === name ? "Seu voto" : "Votar",
                    "vote",
                    name,
                    !p.fulfilled || !!data.vote,
                  )}
                </div>
              ))}
              {!p.fulfilled && <p>Cumpra sua profecia para votar.</p>}
            </Card>
            <Card title={"Eclipse · " + data.edict}>
              <p>
                Todo domingo, no horário de Brasília, a serpente astral aparece. Leia para despertar
                Corte Lunar (+3 de poder aos domingos) e enfrente seu reflexo pela Garra do dragão
                lunar.
              </p>
              <strong>
                {p.eclipse ? "Corte Lunar aprendido" : "Aguardando o primeiro eclipse"}
              </strong>
            </Card>
            <Card title="Anúncios mundiais">
              {data.news?.map((x, i) => (
                <p className="ls-line" key={i}>
                  ✧ {x.name} {x.feat}
                </p>
              )) || <p>O céu aguarda a primeira profecia.</p>}
            </Card>
          </div>
        </>
      )}
      {market && (
        <>
          <Exchanges data={data} pending={act.isPending} run={run} />
          <Card title="Inventário">
            <p>
              Relíquias decoram seu domínio. Preço de 1 a 30.000 EC na carteira Eternal, sem bônus
              de combate. Venda a partir do dia seguinte, até 3 ofertas ativas.
            </p>
            {!data.trade && (
              <p>Para negociar, tenha 7 dias de conta, leituras em 5 dias e 50 capítulos na V4.</p>
            )}
            {data.items?.map((item) => (
              <div key={item.id} className="ls-line">
                {item.label}
                {item.offer ? (
                  button("Retirar oferta · " + (item.price ?? 10) + " EC", "withdraw", item.id)
                ) : (
                  <div className="rpg-row">
                    {p.exhibit === item.id
                      ? button("Guardar", "display")
                      : button("Expor", "display", item.id)}
                    {data.trade && (
                      <Sell
                        item={item}
                        disabled={act.isPending || item.acquired >= data.day}
                        run={run}
                      />
                    )}
                  </div>
                )}
              </div>
            )) || <p>Derrote seu reflexo ou cumpra um contrato para obter sua primeira peça.</p>}
          </Card>
          <Card title="Mercado de relíquias">
            {data.market?.map((x) => (
              <div key={x.offer} className="ls-line">
                {x.label} · {x.seller}
                <button
                  disabled={!data.trade || act.isPending}
                  onClick={() => {
                    if (window.confirm("Comprar " + x.label + " por " + (x.price ?? 10) + " EC?"))
                      run("buy", x.offer + ":" + (x.price ?? 10));
                  }}
                >
                  Comprar · {(x.price ?? 10).toLocaleString("pt-BR")} EC
                </button>
              </div>
            )) || <p>Sem ofertas no momento.</p>}
          </Card>
        </>
      )}
    </section>
  );
}
