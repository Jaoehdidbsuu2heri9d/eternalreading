import { DivineAppeal } from "./era/DivineAppeal";
import { FinaleMusic } from "./era/FinaleMusic";
import { motionSurface } from "@/hooks/use-near-viewport";
import { Boss, devourer, isFinalBoss, grades, phaseOf } from "./rupture/Boss";
import { SpearScene } from "./rupture/SpearScene";
import { SupremeReveal } from "./rupture/SupremeReveal";
import { BoardView } from "./rupture/Season";
import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, Swords, X, Users, Skull } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import "./eternal-anomaly.css";

import { creator,answers,graces } from "./creator/powers";
export type AnomalyHit = {
  spear?: "breach" | "victory";
  wingPrayer?:number;
  creatorBoost?:number;
  grace?:number;
  id: number;
  boss: string;
  skill: string;
  damage: number;
  hp: number;
  maximum: number;
  celestial?: number;
  divineLoss?: number;
  hitNumber?: number;
  divineAid?: number;
  resonance?: { boost: number } | null;
  magical?: boolean;
  critical?: boolean;
  twin?: boolean;
  extra?: string | null;
  guard?: number;
  passive?: string | null;
  power?: number;
  mastery?: number;
};
export type Encounter = Pick<AnomalyHit, "id" | "boss" | "hp" | "maximum" | "damage"> & {
  state: "idle" | "active" | "won" | "lost";
  season?: number;
  tier?: number;
  creatorReturn?: boolean;
  prayerPending?:boolean;
  creatorMail?: boolean;
  creatorBlessing?: boolean;
  eclipse?: boolean;
  headline?: { id: number; text: string };
  spear?: "breach" | "armed";
  spearVictory?: number;
  supreme?: boolean;
  summon?: boolean;
  cancelled?: boolean;
  endsAt: string;
  refresh: number;
  hits: number;
  fighters: number;
  claimed: boolean;
  pending: { id: number; boss: string; coins: number }[];
};
const number = (n: number) => n.toLocaleString("pt-BR");
const key = (uid: string) => ["eternal-anomaly", uid];
async function fetchEncounter(claim?: number) {
  const { data, error } = await supabase.rpc(
    "eternal_anomaly",
    claim === undefined ? {} : { p_claim: claim },
  );
  if (error?.code === "PGRST202" && claim === undefined) return null;
  if (error) throw error;
  // Keep unrelated pages usable while the migration is being installed.
  if (!data || typeof data !== "object" || !("state" in data) || !Array.isArray(data["pending"]))
    return null;
  return data as unknown as Encounter;
}
// The shell owns the timer. Work pages and RPG widgets only observe the same query.
export function useEncounter(uid: string, cadence: "observe" | "shell" | "panel" = "observe") {
  return useQuery({
    queryKey: key(uid),
    enabled: !!uid,
    queryFn: () => fetchEncounter(),
    staleTime: 45_000,
    refetchOnWindowFocus: true,
    retry: false,
    refetchInterval: ({ state: { data } }) => {
      if (!data || cadence === "observe") return false;
      const interval = data.state === "active" ? (cadence === "panel" ? 12 : 45) : 120;
      return Math.max(1, Math.min(interval, data.refresh)) * 1000;
    },
  });
}

// Closing an old channel is asynchronous when moving between the reader and the RPG.
let connectionId = 0;
function useGauge(uid: string, id?: number) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!uid || !id) return;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    function connect() {
      if (channel) {
        void supabase.removeChannel(channel);
        channel = undefined;
      }
      if (document.hidden) return;
      channel = supabase
        .channel("rupture-" + id + "-" + ++connectionId)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "rupture_live" },
          (payload) => {
            const row = payload.new as {
              encounter: number;
              hp: number;
              fighters: number;
              ends_at: string;
            };
            if (row.encounter !== id || row.hp <= 1 || Date.parse(row.ends_at) <= Date.now()) {
              void qc.invalidateQueries({ queryKey: key(uid) });
              void qc.invalidateQueries({ queryKey: ["rupture-board", uid] });
              return;
            }
            qc.setQueryData<Encounter>(key(uid), (old) =>
              old?.id === id && old.state === "active"
                ? {
                    ...old,
                    hp: Math.min(old.hp, row.hp),
                    fighters: Math.max(old.fighters, row.fighters),
                  }
                : old,
            );
          },
        )
        .subscribe();
    }
    connect();
    document.addEventListener("visibilitychange", connect);
    return () => {
      document.removeEventListener("visibilitychange", connect);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [qc, uid, id]);
}
function Rift() {
  return (
    <svg
      className="rift-eye"
      viewBox="0 0 160 160"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      <circle cx="80" cy="80" r="62" strokeDasharray="1 6" strokeWidth="4" />
      <path d="M80 4 135 108 25 108Z M80 156 25 52 135 52Z" opacity=".52" />
      <circle cx="80" cy="80" r="49" fill="#140d20" strokeWidth="2" />
      <path d="M4 80Q80 22 156 80Q80 138 4 80Z" fill="#ff7e71" stroke="#ffddbc" />
      <circle cx="80" cy="80" r="28" fill="#64102c" stroke="#fff0c4" />
      <path d="M80 23 93 80 80 137 67 80Z" fill="#0f0717" stroke="#ffddbc" />
      <path d="M80 58 84 80 80 102 76 80Z" fill="white" stroke="none" />
    </svg>
  );
}
function LifeBar({ event }: { event: Pick<Encounter, "hp" | "maximum"> & { spear?: string } }) {
  const infinite = event.spear === "breach" || event.spear === "armed";
  return (
    <div className="rift-life">
      <div className="flex justify-between gap-2 text-xs font-bold tabular-nums">
        <span>Vida do chefe</span>
        <span>
          {infinite ? "∞ Vida infinita" : number(event.hp) + " / " + number(event.maximum)}
        </span>
      </div>
      <div className="rift-track" aria-hidden>
        <span style={{ width: infinite ? "100%" : (100 * event.hp) / event.maximum + "%" }} />
      </div>
    </div>
  );
}

// Same opening instant as the final encounter in 0098_fim_da_era.
const finaleOpening = Date.parse("2026-12-30T00:00:00-03:00");

export function AnomalyNotice({ uid, reader = false, hideAlert = false }: { uid: string; reader?: boolean; hideAlert?: boolean }) {
  const panel = useLocation({ select: (l) => l.pathname === "/rpg" && l.hash === "anomalia" });
  const { data: event, refetch, dataUpdatedAt } = useEncounter(uid, panel ? "panel" : "shell");
  useGauge(uid, event?.season && event.state === "active" ? event.id : undefined);
  useEffect(() => {
    if (reader) return;
    // Wake the existing query at midnight, even if its idle poll is two minutes away.
    const delay = finaleOpening - Date.now();
    if (delay < 0) {
      if (dataUpdatedAt && dataUpdatedAt < finaleOpening) void refetch();
      return;
    }
    if (delay > 2_147_480_000) return;
    const timer = window.setTimeout(() => void refetch(), delay + 500);
    return () => window.clearTimeout(timer);
  }, [reader, refetch, dataUpdatedAt]);
  return (
    <>
      {!reader && (event?.prayerPending || event?.creatorReturn || event?.creatorMail || event?.creatorBlessing) && (
        <Link className="living-news" to="/rpg" hash="criador">
          {event.creatorReturn && <strong>♛ Os deuses silenciaram. O Criador retornou ao seu universo.</strong>}
          {event.creatorBlessing && <span>✧ Bênção mundial · +4 de poder</span>}
          {event.prayerPending && <strong>✦ Uma Asa pediu sua ajuda na batalha →</strong>}
          {event.creatorMail && <span>✦ Mensagem do Criador →</span>}
        </Link>
      )}
      {!reader && (event?.eclipse || event?.headline) && (
        <Link className="living-news" to="/rpg" hash="sistema-vivo">
          {event.eclipse && <strong>◐ Eclipse lunar</strong>}
          {event.headline && <span>✦ Anúncio mundial · {event.headline.text}</span>}
        </Link>
      )}
      {!reader && event?.state === "active" && isFinalBoss(event.boss) &&
        !event.cancelled && event.hp > 0 && (
          <FinaleMusic key={event.id} uid={uid} endsAt={event.endsAt} />
        )}
      {event?.spearVictory && (
        <SpearScene key={"victory-" + event.spearVictory} event={event} uid={uid} reader={reader} />
      )}
      {event?.spear ? (
        <SpearScene key={event.id} event={event} uid={uid} reader={reader} hideReminder={hideAlert} />
      ) : !reader && event && (event.summon || (event.supreme && event.state === "active")) ? (
        <SupremeReveal uid={uid} event={event} queryKey={key(uid)} />
      ) : (
        !hideAlert && !event?.summon && event?.spearVictory !== event?.id && <EncounterAlert event={event} uid={uid} reader={reader} />
      )}
    </>
  );
}

function EncounterAlert({ event, uid, reader }: { event: Encounter | null | undefined; uid: string; reader: boolean }) {
  const [visible, show] = useState("");
  const status =
    event && (event.state === "active" || (event.hits > 0 && !event.claimed))
      ? event.id + "-" + event.state
      : "";
  useEffect(() => {
    if (!status) return;
    // A background tab should not consume the alert before the reader can see it.
    const frame = requestAnimationFrame(() => {
      const storage = "eternal-anomaly:" + uid;
      try {
        if (localStorage.getItem(storage) === status) return;
        localStorage.setItem(storage, status);
      } catch {
        /* Private browsing can disable persistence. */
      }
      show(status);
    });
    return () => cancelAnimationFrame(frame);
  }, [status, uid]);
  useEffect(() => {
    if (!visible) return;
    const timeout = window.setTimeout(() => show(""), reader ? 8000 : 20000);
    return () => window.clearTimeout(timeout);
  }, [visible, reader]);
  if (!event || !status || visible !== status) return null;
  const active = event.state === "active";
  const won = event.state === "won";
  return (
    <aside
      className="rift-card rift-notice"
      data-reader={reader}
      aria-label="Aviso de Anomalia Eterna"
    >
      <button
        type="button"
        className="rift-close"
        aria-label="Fechar aviso da anomalia"
        onClick={() => show("")}
      >
        <X size={18} />
      </button>
      <div role="status">
        <div className="rift-kicker">
          {active ? "Emergência" : "Sistema"} · Anomalia #{event.id}
        </div>
        <div className="flex items-center gap-3">
          {event.season && !reader && !event.cancelled ? (
            <div className="rupture-portrait" data-ending={active ? "live" : won ? "win" : "loss"}>
              <Boss name={event.boss} phase={phaseOf(event.hp, event.maximum, event.boss)} />
            </div>
          ) : (
            <Rift />
          )}
          <div>
            <strong>
              {active
                ? "Os deuses do Eterno pedem sua ajuda"
                : event.cancelled
                  ? "Anomalia encerrada"
                  : won
                    ? "Anomalia selada"
                    : "Falha · Morte do avatar"}
            </strong>
            <p>
              {active
                ? "Derrote " + event.boss + " lendo capítulos novos."
                : event.cancelled
                  ? "Evento encerrado pela equipe. Seu progresso foi mantido."
                  : won
                    ? "Vitória contra " + event.boss + ". Resgate seu prêmio no RPG."
                    : "O avatar renascerá na próxima anomalia. Seu progresso está salvo."}
            </p>
          </div>
        </div>
        {active && !reader && (
          <>
            <LifeBar event={event} />
            <p>Recompensa desconhecida · Falha — morte simbólica</p>
          </>
        )}
      </div>
      {!reader && (
        <Link className="rift-link" to="/rpg" hash="anomalia" onClick={() => show("")}>
          {won && !event.claimed ? "Resgatar recompensa" : "Ver anomalia"}{" "}
          <span aria-hidden>→</span>
        </Link>
      )}
    </aside>
  );
}

function WingPrayer({ event, status }: { event: number; status: number }) {
  const request = useMutation({ mutationFn: () => creator({ op: "pray", payload: { event } }) });
  if (status >= 0) return <p>✧ {answers[status]}</p>;
  if (status === -1 || request.isSuccess)
    return <p>✦ Pedido enviado ao Criador. Continue lendo enquanto aguarda.</p>;
  return (
    <div className="mt-3">
      <button
        className="min-h-11 rounded-xl bg-amber-200 px-4 font-bold text-black"
        disabled={request.isPending}
        onClick={() => request.mutate()}
      >
        {request.isPending ? "Enviando…" : "Pedir ajuda ao Criador"}
      </button>
      {request.error && <p role="alert">{request.error.message}</p>}
    </div>
  );
}

export function AnomalyImpact({ hit }: { hit: AnomalyHit }) {
  if (hit.spear) return (
    <div className="rift-card rift-hit" role="status">
      {hit.spear === "victory" ? (
        <strong>Golpe final · Sua Lança do Criador destruiu Nêmesis!</strong>
      ) : (
        <strong>{hit.damage ? number(hit.damage) + " de dano · " : "Golpe bloqueado · "}Nêmesis ativou vida infinita.</strong>
      )}
      <Link className="rift-link" to="/rpg" hash="anomalia">
        {hit.spear === "victory" ? "Resgatar no RPG →" : "Ver Pacto do Criador →"}
      </Link>
    </div>
  );
  return (
    <div className="rift-card rift-hit" role="status">
      <div className="rift-kicker">
        <Swords size={14} /> {hit.hp === 0 ? "Golpe final" : "Anomalia eterna"}
      </div>
      <p>
        Você usou <strong>{hit.skill}</strong> contra {hit.boss} e causou{" "}
        <strong>{number(hit.damage)} de dano</strong>.
      </p>
      {hit.magical !== undefined && (
        <p className="rift-effects">
          {[
            hit.magical ? "Mágico" : "Físico",
            hit.passive,
            hit.twin && "Ataque duplo",
            hit.critical && "Crítico",
            hit.extra,
            hit.resonance?.boost ? "Ressonância +" + hit.resonance.boost : null,
            hit.guard ? "Defesa · " + hit.guard + "/8" : null,
            hit.mastery ? "Maestria " + hit.mastery : null,
            hit.celestial ? "Poder divino +" + hit.celestial : null,
            hit.power ? "Poder " + number(hit.power) : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      <LifeBar event={hit} />
      {hit.grace ? <p>✧ {graces[hit.grace]}</p> : null}
      {hit.creatorBoost !== undefined && (
        <p>Intervenção do Criador · +{hit.creatorBoost} no ataque antes do limite de vida</p>
      )}
      {hit.hp > 0 && hit.wingPrayer !== undefined && (
        <WingPrayer key={hit.id} event={hit.id} status={hit.wingPrayer} />
      )}
      {hit.divineLoss && hit.hitNumber && hit.hp > 0 ? (
        <DivineAppeal
          key={hit.id + ":" + hit.hitNumber}
          encounter={hit.id}
          turn={hit.hitNumber}
          loss={hit.divineLoss}
        />
      ) : null}
      {isFinalBoss(hit.boss) && hit.guard === 8 && hit.hp > 0 && (
        <p role="status">✦ Defesa perfeita! Você bloqueou a penalidade divina por completo.</p>
      )}
      {hit.divineAid ? (
        <p role="status">
          ✦ Os deuses atenderam seu pedido. O golpe incluiu +{hit.divineAid} de dano divino.
        </p>
      ) : null}
      {hit.hp === 0 && (
        <Link className="rift-link" to="/rpg" hash="anomalia">
          Vitória! Resgatar no RPG →
        </Link>
      )}
    </div>
  );
}

export function AnomalyPanel({ uid }: { uid: string }) {
  const { data: event, isError, refetch } = useEncounter(uid);
  const qc = useQueryClient();
  // The layout keeps the live gauge connected across RPG tabs.
  const reward = useMutation({
    mutationFn: (id: number) => fetchEncounter(id),
    onMutate: () => qc.cancelQueries({ queryKey: key(uid) }),
    onSuccess: (data) => {
      qc.setQueryData(key(uid), data);
      for (const name of ["wallet", "coin-history"])
        void qc.invalidateQueries({ queryKey: [name, uid] });
    },
  });
  if (isError)
    return (
      <button type="button" onClick={() => void refetch()}>
        Consultar Anomalia Eterna novamente
      </button>
    );
  if (event === undefined) return <p role="status">Consultando invasões…</p>;
  if (!event) return <p>Anomalias indisponíveis no momento.</p>;
  if (event.state === "idle") {
    return (
      <section className="rift-card rift-panel" aria-label="Temporada 1">
        <div className="rift-kicker">Temporada 1 · Em vigília</div>
        <h2>A Grande Ruptura</h2>
        <p>
          Nenhuma invasão ativa. Prepare suas habilidades na ficha e treine seu golpe. Quando um
          chefe surgir, cada novo capítulo validado vira um ataque.
        </p>
      </section>
    );
  }
  const active = event.state === "active",
    won = event.state === "won";
  return (
    <section ref={motionSurface} className="rift-card rift-panel" aria-label="Anomalia Eterna">
      {event.season && active && (
        <div className="rupture-stage">
          <Boss name={event.boss} phase={phaseOf(event.hp, event.maximum, event.boss)} />
          {event.supreme ? "Boss supremo" : grades[event.tier ?? 1]} · Fase {phaseOf(event.hp, event.maximum, event.boss)} ·{" "}
          {isFinalBoss(event.boss)
            ? ["Eclosão", "As presas", "Ruptura do tempo", "Asas do vazio", "Último eclipse"][
                phaseOf(event.hp, event.maximum, event.boss) - 1
              ]
            : event.hp <= event.maximum / 4
              ? "Núcleo exposto"
              : event.hp <= event.maximum / 2
                ? "Armadura ativa"
                : "Despertar"}
        </div>
      )}
      {event.boss === devourer && (
        <Link to="/atividade" hash="legado">
          Primeira Era · Ver prêmios e registro final →
        </Link>
      )}
      {event.season && !active && !event.cancelled && (
        <div className="rupture-ending" data-loss={!won}>
          <Boss name={event.boss} phase={isFinalBoss(event.boss) ? 5 : 3} />
          {won ? "✦ RUPTURA SELADA ✦" : "O MUNDO CAIU · RENASCEREMOS"}
        </div>
      )}
      <div className="rift-intro">
        {!event.season && <Rift />}
        <div>
          <div className="rift-kicker">
            {active
              ? "Emergência"
              : won
                ? "Vitória coletiva"
                : event.cancelled
                  ? "Encerrada pela equipe"
                  : "Tempo esgotado"}{" "}
            · Anomalia #{event.id}
          </div>
          <h2>{event.boss}</h2>
          <p>
            {event.spear
              ? event.spear === "armed"
                ? "Pacto aceito. Valide um capítulo novo para lançar a Lança do Criador."
                : "Nêmesis invadiu o sistema. Só a Lança do Criador rompe sua imortalidade."
              : active
              ? "Os deuses do Eterno pedem sua ajuda. Cada capítulo novo validado ativa uma habilidade sua contra o chefe."
              : won
                ? "A comunidade selou a fenda. O reino está a salvo."
                : event.cancelled
                  ? "Evento encerrado pela equipe. Progresso preservado."
                  : "O chefe sobreviveu. A morte do avatar é simbólica. Todo o seu progresso foi preservado."}
          </p>
          {active && event.supreme && <p>Sem prazo · Até a derrota de Nêmesis</p>}
          {active && !event.supreme && (
            <time dateTime={event.endsAt}>
              Até{" "}
              {new Date(event.endsAt).toLocaleString("pt-BR", {
                timeZone: "America/Sao_Paulo",
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              · Brasília
            </time>
          )}
        </div>
      </div>
      {active && <LifeBar event={event} />}
      {(event.spear || event.spearVictory) && (
        <SpearScene key={event.spearVictory ?? "pact"} event={event} uid={uid} manual />
      )}
      {event.season && <BoardView key={event.id} uid={uid} id={event.id} />}
      <div className="rift-stats">
        <span>
          <Users size={15} /> {number(event.fighters)}{" "}
          {event.fighters === 1 ? "participante" : "participantes"}
        </span>
        <span>
          <Swords size={15} /> Seus golpes · {number(event.hits)}
        </span>
        <span>Dano causado · {number(event.damage)}</span>
      </div>
      {active && (
        <>
          <div className="rift-stats">
            <span>
              <Gift size={15} /> {event.supreme ? "Vitória · 20 EC por participante" : "Recompensa desconhecida"}
            </span>
            {!event.supreme && (
              <span>
                <Skull size={15} /> Falha · Morte simbólica
              </span>
            )}
          </div>
          <p>
            Seus golpes alternam as técnicas equipadas. Sem nenhuma, você usa as aprendidas ou o
            Pulso de Leitura.
          </p>
          <details className="my-2 text-sm">
            <summary className="cursor-pointer font-semibold text-amber-100">
              Como minha ficha afeta o golpe?
            </summary>
            <p>
              Força aumenta o dano físico. Inteligência fortalece técnicas de Arquimago e
              Necromante. Agilidade pode dobrar o golpe, Percepção favorece críticos e Sorte pode
              ativar uma técnica extra.
            </p>
            <p>
              A cada quatro golpes o chefe contra-ataca. Resistência reduz a perda de dano nesse
              golpe. Sua classe, maestria, arma, equipamentos e poder dos Hunters também contam.
              Nenhum ponto é gasto.
            </p>
          </details>
          <Link to="/inicio" className="rift-link">
            Escolher uma leitura →
          </Link>
        </>
      )}
      {event.pending.map((item) => (
        <button
          key={item.id}
          className="rift-link"
          type="button"
          disabled={reward.isPending}
          onClick={() => reward.mutate(item.id)}
        >
          <Gift size={16} />{" "}
          <span>
            Resgatar {item.coins} Eternal Coins · #{item.id}
          </span>
        </button>
      ))}
      {reward.isError && <p role="alert">Não foi possível confirmar o resgate. Tente novamente.</p>}
      <div role="status">
        {(event.claimed || reward.isSuccess) && <p>Recompensa creditada na carteira.</p>}
      </div>
    </section>
  );
}
