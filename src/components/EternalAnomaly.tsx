import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, Swords, X, Users, Skull } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import "./eternal-anomaly.css";

export type AnomalyHit = {
  id: number;
  boss: string;
  skill: string;
  damage: number;
  hp: number;
  maximum: number;
  magical?: boolean;
  critical?: boolean;
  twin?: boolean;
  extra?: string | null;
  guard?: number;
  passive?: string | null;
  power?: number;
  mastery?: number;
};
type Encounter = Pick<AnomalyHit, "id" | "boss" | "hp" | "maximum" | "damage"> & {
  state: "idle" | "active" | "won" | "lost";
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
export function useEncounter(uid: string, panel = false) {
  return useQuery({
    queryKey: key(uid),
    enabled: !!uid,
    queryFn: () => fetchEncounter(),
    staleTime: 45_000,
    refetchOnWindowFocus: true,
    retry: false,
    refetchInterval: ({ state: { data } }) => {
      if (!data) return false;
      const interval = panel && data.state === "active" ? 30 : 120;
      return Math.max(1, Math.min(interval, data.refresh)) * 1000;
    },
  });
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
function LifeBar({ event }: { event: Pick<Encounter, "hp" | "maximum"> }) {
  return (
    <div className="rift-life">
      <div className="flex justify-between gap-2 text-xs font-bold tabular-nums">
        <span>Vida do chefe</span>
        <span>
          {number(event.hp)} / {number(event.maximum)}
        </span>
      </div>
      <div className="rift-track" aria-hidden>
        <span style={{ width: (100 * event.hp) / event.maximum + "%" }} />
      </div>
    </div>
  );
}

export function AnomalyNotice({ uid, reader = false }: { uid: string; reader?: boolean }) {
  const { data: event } = useEncounter(uid);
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
          <Rift />
          <div>
            <strong>
              {active
                ? "Os deuses do Eterno pedem sua ajuda"
                : won
                  ? "Anomalia selada"
                  : "Falha · Morte do avatar"}
            </strong>
            <p>
              {active
                ? "Derrote " + event.boss + " lendo capítulos novos."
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
        <Link className="rift-link" to="/rpg" onClick={() => show("")}>
          {won && !event.claimed ? "Resgatar recompensa" : "Ver anomalia"}{" "}
          <span aria-hidden>→</span>
        </Link>
      )}
    </aside>
  );
}

export function AnomalyImpact({ hit }: { hit: AnomalyHit }) {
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
            hit.guard ? "Defesa · " + hit.guard + "/8" : null,
            hit.mastery ? "Maestria " + hit.mastery : null,
            hit.power ? "Poder " + number(hit.power) : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      <LifeBar event={hit} />
      {hit.hp === 0 && (
        <Link className="rift-link" to="/rpg">
          Vitória! Resgatar no RPG →
        </Link>
      )}
    </div>
  );
}

export function AnomalyPanel({ uid }: { uid: string }) {
  const { data: event, isError, refetch } = useEncounter(uid, true);
  const qc = useQueryClient();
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
  if (!event || event.state === "idle") return null;
  const active = event.state === "active",
    won = event.state === "won";
  return (
    <section className="rift-card rift-panel" aria-label="Anomalia Eterna">
      <div className="rift-intro">
        <Rift />
        <div>
          <div className="rift-kicker">
            {active ? "Emergência" : won ? "Vitória coletiva" : "Tempo esgotado"} · Anomalia #
            {event.id}
          </div>
          <h2>{event.boss}</h2>
          <p>
            {active
              ? "Os deuses do Eterno pedem sua ajuda. Cada capítulo novo validado ativa uma habilidade sua contra o chefe."
              : won
                ? "A comunidade selou a fenda. O reino está a salvo."
                : "O chefe sobreviveu. A morte do avatar é simbólica. Todo o seu progresso foi preservado."}
          </p>
          {active && (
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
              <Gift size={15} /> Recompensa desconhecida
            </span>
            <span>
              <Skull size={15} /> Falha · Morte simbólica
            </span>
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
