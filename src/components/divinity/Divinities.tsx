import { snapshot } from "@/lib/optimized-reads";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Crown, Orbit, PawPrint, Swords, X } from "lucide-react";
import {
  choices,
  bosses,
  colors,
  divine,
  gods,
  limits,
  pets,
  ranks,
  stages,
  stories,
  thrones,
  type Soul,
} from "./data";
import { CelestialSeal, Familiar } from "./Seal";
import "./divinity.css";

const sections = [
  ["Destino", Orbit],
  ["Poder", Crown],
  ["Familiares", PawPrint],
  ["Mundo", Swords],
  ["Grimório", BookOpen],
] as const;
const privileges = [
  "",
  "Vínculo em dobro por capítulo.",
  "+2 de poder nos críticos contra anomalias.",
  "+2 fragmentos por portal.",
  "A arte proibida gera só 2 pontos de corrupção.",
  "+2 de dano contra invasores.",
];
const effects = [0, 3, 5, 2, 4, 6];
const date = (v: string) =>
  new Date(v).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
type Action = { op: string; n: number; ceremony?: string | undefined };

export function Divinities({ uid, world }: { uid: string; world: boolean }) {
  const qc = useQueryClient();
  const key = ["divinity", uid, "hub"];
  const [tab, select] = useState(world ? 3 : 0);
  const [confirm, ask] = useState<Action | null>(null);
  const reveal = useRef<HTMLDivElement>(null);
  const [vision, show] = useState("");
  useEffect(() => {
    if (confirm || vision) reveal.current?.scrollIntoView({ block: "nearest" });
  }, [confirm, vision]);
  const q = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => snapshot(request => divine<Soul>("hub", 0, undefined, request), signal),
    staleTime: 30000,
    retry: false,
    refetchInterval: tab === 3 || tab === 1 ? 45000 : false,
  });
  const act = useMutation({
    mutationFn: ({ op, n }: Action) => divine<Soul>(op, n),
    onMutate: () => qc.cancelQueries({ queryKey: key }),
    onSuccess: (s, a) => {
      qc.setQueryData(key, s);
      void qc.invalidateQueries({ queryKey: ["divine-marks"] });
      ask(null);
      show(a.ceremony ?? "");
    },
    onError: () => {
      ask(null);
      void q.refetch();
    },
  });
  const s = q.data;
  if (!s || !s.legacy)
    return (
      <div className="dv-error" role="status">
        {q.isPending ? (
          "Abrindo o grimório…"
        ) : (
          <>
            O Sistema V3 está indisponível. Seu progresso continua salvo.{" "}
            <button onClick={() => void q.refetch()}>Tentar novamente</button>
          </>
        )}
      </div>
    );
  const stage = s.stage;
  const next = limits[stage + 1];
  const mentor = gods[s.patron - 1];
  const offered = (kind: string, id: number) => s.visions?.includes(kind + ":" + id) === true;
  const story = offered("choose", s.choices.length + 1) ? stories[s.choices.length] : undefined;
  const invited = (id: number) => offered("pledge", id) && !s.declined.includes(id);
  const invitation = !mentor && gods.some((_, i) => invited(i + 1));
  const mission = !!mentor && !s.mastered && offered("mission", s.patron);
  const ascension = next !== undefined && offered("ascend", stage + 1);
  const level = (id: number) => Math.min(5, 1 + Math.floor((s.bond[id - 1] ?? 0) / 10));
  const run = (op: string, n = 0, ceremony?: string, verify = false) => {
    const a = { op, n, ceremony };
    if (verify) ask(a);
    else act.mutate(a);
  };
  const raid = s.invasion;
  const dark = s.taint >= 50;
  const previousChoice = s.choices.at(-1);
  const title = dark ? "#ff86a5" : colors[stage];
  const path =
    s.affinity >= 2 ? "Serafim do Alvorecer" : s.affinity <= -2 ? "Soberano do Abismo" : "Errante";
  const total = s.total.toLocaleString("pt-BR");
  return (
    <fieldset
      id="divindades"
      aria-label="Era das Divindades"
      className="dv-system"
      data-dark={dark}
      data-stage={stage}
      disabled={act.isPending}
      style={{ "--star": title, "--rune": title } as CSSProperties}
    >
      <header className="dv-hero">
        <div className="dv-name">
          <small>Eternal System V3</small>
          <h2>{stages[stage]}</h2>
          <p>
            {path} · +{s.bonus} de poder
          </p>
          <div className="dv-balance">✧ {s.shards} fragmentos</div>
        </div>
        <CelestialSeal stage={stage} pet={s.companion} level={level(s.companion)} />
        <div className="dv-path">
          <span>
            {total} capítulos ·{" "}
            {next
              ? "Próximo estágio · " + stages[stage + 1] + " a partir de " + next + " capítulos"
              : "Estágio máximo"}
          </span>
          <div className="dv-line">
            {stages.map((v, i) => (
              <i key={v} title={v} data-filled={i <= stage} />
            ))}
          </div>
          {ascension && (
            <button
              className="dv-primary"
              onClick={() => run("ascend", stage + 1, "Ascensão · " + stages[stage + 1])}
            >
              Ascender para {stages[stage + 1]} · +{stage + 2} ✧
            </button>
          )}
        </div>
      </header>
      <nav aria-label="Era das Divindades">
        {sections.map(([name, Icon], i) => (
          <button
            key={name}
            className="relative"
            aria-pressed={tab === i}
            onClick={() => {
              select(i);
              ask(null);
              show("");
              act.reset();
            }}
          >
            <Icon aria-hidden size={18} />
            {name}
            {((i === 0 && (story || invitation || mission)) ||
              (i === 1 && s.throne_offer != null)) && (
              <span aria-label="Convite pendente" className="absolute right-1 top-1 text-current">
                ✦
              </span>
            )}
          </button>
        ))}
      </nav>
      {act.isPending && <p role="status">Registrando no grimório…</p>}
      {act.isError && (
        <p role="alert">
          Não foi possível concluir. Confira os requisitos e a disponibilidade atual.
        </p>
      )}
      {act.isSuccess && !vision && <p role="status">Grimório atualizado.</p>}
      {confirm && (
        <div ref={reveal} className="dv-pop" role="group" aria-label="Confirmar escolha">
          <strong>{confirm.ceremony}</strong>
          <p>
            {confirm.op === "authority"
              ? "O trono será seu até a próxima segunda."
              : "Esta escolha é permanente e será gravada no grimório."}
          </p>
          <button className="dv-primary" onClick={() => act.mutate(confirm)}>
            Confirmar escolha
          </button>{" "}
          <button onClick={() => ask(null)}>Voltar</button>
        </div>
      )}
      {vision && (
        <div ref={reveal} key={vision} className="dv-pop dv-cinema" role="status">
          {vision.startsWith("Autoridade") && <CelestialSeal stage={5} pet={0} level={1} />}
          <button aria-label="Fechar revelação" onClick={() => show("")}>
            <X size={18} />
          </button>
          <small>✦ Revelação do Sistema ✦</small>
          <h3>{vision}</h3>
        </div>
      )}
      {!confirm && (
        <div className="dv-panels" key={tab}>
          {tab === 0 && (
            <>
              {s.visions && (
                <details className="dv-wide text-sm">
                  <summary className="cursor-pointer py-3 font-bold">
                    Encontros durante a leitura · {s.visions.length} registrados
                  </summary>
                  <p>
                    O primeiro encontro é garantido. Depois, dois capítulos de intervalo. Cada
                    capítulo novo com uma oportunidade inédita tem de 20% a 30% de chance, conforme
                    sua Sorte. A 8ª tentativa é garantida. Tentativas sem encontro · {s.misses ?? 0}
                    /7.
                  </p>
                  <p>
                    Só capítulos novos validados geram encontros. No modo Só leitura, os convites
                    também ficam salvos aqui. Familiares entram direto para a coleção. Convites de
                    trono ficam em Poder até a renovação ou até alguém ocupar a vaga.
                  </p>
                </details>
              )}
              {!story && !invitation && !mission && !mentor && (
                <p className="dv-wide">
                  Nenhum convite de destino ou contrato pendente. Continue lendo para encontrar uma
                  constelação ou uma nova decisão.
                </p>
              )}
              {story && (
                <article className="dv-wide dv-story">
                  <small>
                    Destino · {s.choices.length + 1} de {stories.length}
                  </small>
                  {previousChoice && (
                    <p>
                      {previousChoice === 1
                        ? "Uma pena branca ilumina o próximo caminho."
                        : previousChoice === 2
                          ? "Uma voz do abismo reconhece sua marca."
                          : "As constelações aguardam sua decisão em silêncio."}
                    </p>
                  )}
                  <h3>{story[1]}</h3>
                  <div className="dv-decisions">
                    {choices.map((hint, i) => (
                      <button
                        key={hint}
                        onClick={() =>
                          run(
                            "choose",
                            (s.choices.length + 1) * 10 + i + 1,
                            String(story[i + 2]),
                            true,
                          )
                        }
                      >
                        {story[i + 2]}
                        <span>{hint}</span>
                      </button>
                    ))}
                  </div>
                  <p>
                    Duas escolhas a mais de Luz ou Sombra despertam uma classe oculta com +2 de
                    poder. Sua classe principal continua equipada.
                  </p>
                </article>
              )}
              {(mentor || invitation) && (
                <div className="dv-wide">
                  <h3>{mentor ? "Seu contrato" : "Convites das constelações"}</h3>
                  <p>
                    {mentor
                      ? "A missão conta novas leituras desde o juramento."
                      : "Escolha um único patrono entre os convites recebidos na leitura."}
                  </p>
                </div>
              )}
              {gods.map(([name, , skill, goal, relic], i) => {
                const id = i + 1;
                if (mentor ? id !== s.patron : !invited(id)) return null;
                const count = s.total - s.pledged;
                return (
                  <article key={name} className={mentor ? "dv-wide" : ""}>
                    <small>{mentor ? "Pacto ativo" : "Convite recebido"}</small>
                    <h3>{name}</h3>
                    <p>{skill}</p>
                    {mentor ? (
                      <>
                        <p>Relíquia · {relic} · +3 de poder e 4 ✧</p>
                        <progress
                          max={goal}
                          value={Math.min(count, goal)}
                          aria-label="Missão do contrato"
                        />
                        {mission ? (
                          <button onClick={() => run("mission", id, relic)}>
                            Resgatar relíquia
                          </button>
                        ) : (
                          <p>
                            {s.mastered
                              ? "Relíquia obtida"
                              : count >= goal
                                ? "Meta cumprida. Continue lendo para encontrar a relíquia."
                                : count + " / " + goal + " capítulos"}
                          </p>
                        )}
                      </>
                    ) : (
                      <div className="dv-actions">
                        <button onClick={() => run("pledge", id, "Contrato · " + name, true)}>
                          Aceitar contrato
                        </button>
                        <button onClick={() => run("decline", id)}>Recusar</button>
                      </div>
                    )}
                  </article>
                );
              })}
              {!mentor && s.declined.length > 0 && (
                <button onClick={() => run("recall")}>Reconsiderar recusas</button>
              )}
            </>
          )}
          {tab === 1 && (
            <>
              <article className="dv-wide">
                <small>Corrupção · {s.taint}%</small>
                <h3>Arte proibida · Sol partido</h3>
                <progress value={s.taint} max={100} aria-label="Corrupção" />
                <p>
                  +6 de poder. Cada leitura acrescenta {s.authority[4]?.mine ? 2 : 5} pontos de
                  corrupção. Aos 50, sua aura escurece. Aos 100, a arte é selada. Purifique 50
                  pontos lendo 5 capítulos sem a arte.
                </p>
                <div className="dv-actions">
                  <button
                    disabled={stage < 1 || s.taint >= 100 || s.cleanse !== null}
                    aria-pressed={s.forbidden}
                    onClick={() => run("forbid", s.forbidden ? 0 : 1)}
                  >
                    {s.forbidden ? "Desativar arte" : stage < 1 ? "Requer Desperto" : "Ativar arte"}
                  </button>
                  {s.cleanse !== null ? (
                    <button
                      disabled={s.cleanse > s.total}
                      onClick={() => run("purify", 0, "Purificação concluída")}
                    >
                      {s.cleanse > s.total
                        ? "Purificação · faltam " + (s.cleanse - s.total)
                        : "Concluir purificação"}
                    </button>
                  ) : (
                    <button disabled={!s.taint} onClick={() => run("cleanse")}>
                      Iniciar purificação
                    </button>
                  )}
                </div>
              </article>
              <div className="dv-wide">
                <h3>Autoridades únicas</h3>
                <p>
                  Ao atingir Imortal e concluir a missão do contrato, você pode receber um convite
                  ao ler. Cada trono é exclusivo. Convites valem enquanto a vaga estiver livre.
                  Renovação em {date(s.reset + "T12:00:00Z")}.
                </p>
              </div>
              {thrones.slice(1).map((name, i) => {
                const id = i + 1,
                  holder = s.authority[id];
                if (!holder && s.throne_offer !== id) return null;
                return (
                  <article key={name}>
                    <small>
                      Trono 0{id} · +{effects[id]} de poder
                    </small>
                    <h3>{name}</h3>
                    <p>{privileges[id]}</p>
                    {holder ? (
                      <p>{holder.mine ? "Você ocupa o trono" : "@" + holder.name}</p>
                    ) : (
                      <button
                        disabled={
                          stage < 3 || !s.mastered || Object.values(s.authority).some((h) => h.mine)
                        }
                        onClick={() => run("authority", id, "Autoridade · " + name, true)}
                      >
                        Aceitar autoridade
                      </button>
                    )}
                  </article>
                );
              })}
            </>
          )}
          {tab === 2 && (
            <>
              <p className="dv-wide">
                O familiar equipado aparece no perfil. Cada capítulo concede{" "}
                {s.authority[1]?.mine ? "2 pontos" : "1 ponto"} de vínculo. A cada 10 pontos ele
                sobe um nível, até o nível 5. Cada nível soma 1 de poder.
              </p>
              {s.pets.length === 0 && (
                <p className="dv-wide">
                  Você ainda não encontrou familiares. Eles surgem ao concluir capítulos novos.
                </p>
              )}
              {pets.slice(1).map((name, i) => {
                const id = i + 1,
                  worn = id === s.companion;
                if (!s.pets.includes(id)) return null;
                return (
                  <article className="dv-beast" key={name}>
                    <Familiar pet={id} level={level(id)} />
                    <small>
                      Nível {level(id)} · {s.bond[i]} de vínculo
                    </small>
                    <h3>{name}</h3>
                    <button aria-pressed={worn} onClick={() => run("equip", worn ? 0 : id)}>
                      {worn ? "Recolher" : "Acompanhar"}
                    </button>
                  </article>
                );
              })}
            </>
          )}
          {tab === 3 && (
            <>
              <article className="dv-wide dv-story">
                <small>Invasão · 20h às 22h de Brasília</small>
                <h3>{bosses[raid.boss]}</h3>
                <progress value={raid.hp} max={150} aria-label="Vida do invasor" />
                <p>
                  {raid.hp === 0 ? "Derrotado" : raid.live ? "Em combate" : "Fora do horário"} ·{" "}
                  {raid.hp}/150 PV · Seu dano {raid.mine}
                </p>
                <p>
                  Conclua capítulos durante a invasão. Cada 4 de poder somam 1 ao ataque básico. Se
                  vencerem, participantes podem resgatar 5 ✧ até meia-noite.
                </p>
                {raid.hp === 0 && raid.mine > 0 && (
                  <button
                    disabled={raid.claimed}
                    onClick={() => run("siege", 0, "Invasão vencida · +5 ✧")}
                  >
                    {raid.claimed ? "Recebido" : "Resgatar 5 ✧"}
                  </button>
                )}
              </article>
              <article>
                <small>Portais semanais</small>
                <p>
                  Encontre um portal em cada obra. O rank muda na segunda-feira. Abra a obra para
                  resgatar os fragmentos.
                </p>
                {s.portals.map((p) => (
                  <Link
                    className="dv-door-link"
                    key={p.id}
                    to="/obra/$slug"
                    params={{ slug: p.slug }}
                  >
                    {ranks[p.tier]} · {p.title} →
                  </Link>
                ))}
                <Link to="/explorar">Ver catálogo</Link>
              </article>
              <article>
                <small>Territórios de guilda</small>
                <p>
                  Cada capítulo soma um ponto para sua guilda em cada gênero da obra. A líder recebe
                  +1 de poder por território, até +3. Disputa semanal. Em empate, vence o
                  identificador de guilda que vem primeiro em ordem alfabética.
                </p>
                {!s.guild && <Link to="/faccoes">Entrar em uma guilda</Link>}
                {s.territories.map((t) => (
                  <div className="dv-item" key={t.name}>
                    <strong>
                      {t.name} {t.held ? "✦" : ""}
                    </strong>
                    <span>
                      {t.winner ?? "Livre"} · {t.score} / Sua guilda · {t.mine}
                    </span>
                  </div>
                ))}
              </article>
            </>
          )}
          {tab === 4 && (
            <>
              <article>
                <small>Grimório pessoal</small>
                <h3>Primeiro despertar</h3>
                <p>{s.legacy.first ? date(s.legacy.first) : "Ainda não aceito"}</p>
                {(["bosses", "arts", "relics"] as const).map((k, i) => (
                  <details key={k}>
                    <summary>
                      {["Chefes vencidos", "Habilidades", "Relíquias do RPG"][i]} ·{" "}
                      {s.legacy[k]?.length ?? 0}
                    </summary>
                    <p>{s.legacy[k]?.join(" · ") || "Nenhum registro."}</p>
                  </details>
                ))}
                <details>
                  <summary>Entidades encontradas</summary>
                  <p>
                    {gods
                      .filter(
                        (_, i) => s.offers[i] || s.declined.includes(i + 1) || s.patron === i + 1,
                      )
                      .map((g) => g[0])
                      .join(" · ") || "Aguardando o primeiro sinal."}
                  </p>
                </details>
                {s.choices.map((v, i) => (
                  <p key={i}>
                    {i + 1}. {stories[i]?.[v + 1]}
                  </p>
                ))}
              </article>
              <article>
                <small>Crônica da jornada</small>
                {!s.history.length && <p>Seus feitos na Era das Divindades aparecerão aqui.</p>}
                {s.history.map((event, i) => (
                  <div className="dv-item" key={i}>
                    <span>{date(event.moment)}</span>
                    <strong>{event.label}</strong>
                  </div>
                ))}
              </article>
            </>
          )}
        </div>
      )}
    </fieldset>
  );
}
