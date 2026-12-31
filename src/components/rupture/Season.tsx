import { snapshot } from "@/lib/optimized-reads";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import "./rupture.css";

type Mission = {
  code: string;
  label: string;
  hint: string;
  goal: number;
  progress: number;
  owned: boolean;
};
type Hero = {
  power: number;
  missions: Mission[];
  resonance: {
    stage: number;
    mantle: string | null;
    combo: number;
    boost: number;
    next: number | null;
  };
};
type Hit = { skill: string; raw: number; extra: string | null; critical: boolean; twin: boolean };
const number = (x: number) => x.toLocaleString("pt-BR");
async function hero<T>(action: string, code = "", id?: string) {
  const { data, error } = await supabase.rpc("rupture_hero", {
    p_action: action,
    p_code: code,
    ...(id ? { p_player: id } : {}),
  });
  if (error) throw error;
  return data as unknown as T;
}
export function Power({ id }: { id: string }) {
  const { data } = useQuery({
    queryKey: ["rupture-power", id],
    queryFn: () => hero<Hero>("power", "", id),
    retry: false,
    staleTime: 60000,
  });
  return data?.power ? (
    <span className="rupture-power">⚔ {number(data.power)} de poder</span>
  ) : null;
}
export function Training({ uid, revision }: { uid: string; revision: number }) {
  const qc = useQueryClient(),
    [round, setRound] = useState(0);
  const { data: h } = useQuery({
    queryKey: ["rupture-hero", uid, revision],
    queryFn: () => hero<Hero>("view"),
    retry: false,
    staleTime: 15000,
  });
  const train = useMutation({
    mutationFn: () => hero<Hit>("train", String(round % 1000)),
    onSuccess: () => setRound((x) => x + 1),
  });
  const claim = useMutation({
    mutationFn: (code: string) => hero<Hero>("claim", code),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["system-v2", uid] });
      void qc.invalidateQueries({ queryKey: ["rupture-hero", uid] });
    },
  });
  if (!h?.resonance) return null;
  const r = h.resonance,
    t = train.data;
  return (
    <div className="rupture-box">
      <small>SEGUNDO DESPERTAR · TEMPORADA 1</small>
      <h3>{number(h.power)} de poder</h3>
      {r.mantle ? (
        <p>
          {r.mantle} · estágio {r.stage}/3{" "}
          {r.next ? "· Evolui aos " + r.next + " capítulos" : "· Evolução máxima"}
        </p>
      ) : (
        <p>Equipe uma classe adicional para evoluir com as leituras.</p>
      )}
      <p>
        {r.combo} técnicas da classe · +{r.boost} de dano. Combine duas ou mais técnicas do mesmo
        despertar para ativar o bônus.
      </p>
      <div className="rupture-tools">
        <button type="button" disabled={train.isPending} onClick={() => train.mutate()}>
          Treinar golpe
        </button>
        <span>Simulação sem custo ou prêmio</span>
      </div>
      {t && (
        <p role="status" key={round}>
          Golpe {round} · {t.skill} {t.critical && "· Crítico"} {t.twin && "· Duplo"}{" "}
          {t.extra && "· " + t.extra} · {t.raw} de dano
        </p>
      )}
      <details>
        <summary>
          Missões secretas · {h.missions.filter((m) => m.owned).length}/{h.missions.length}
        </summary>
        {h.missions.map((m) => (
          <div className="rupture-line" key={m.code}>
            <span>
              {m.hint}
              <br />
              {m.progress >= m.goal ? m.label : "Recompensa oculta"}
            </span>
            {m.owned ? (
              "Recebida"
            ) : m.progress < m.goal ? (
              m.progress + "/" + m.goal
            ) : (
              <button type="button" disabled={claim.isPending} onClick={() => claim.mutate(m.code)}>
                Resgatar
              </button>
            )}
          </div>
        ))}
      </details>
      {(train.isError || claim.isError) && (
        <p role="alert">Falha de conexão com o sistema. Tente novamente.</p>
      )}
    </div>
  );
}
type Board = {
  id: number;
  history: { id: number; boss: string; damage: number; outcome: string; ends_at: string }[];
  players: { name: string; damage: number }[];
  guilds: { name: string; damage: number }[];
};
export function BoardView({ uid, id }: { uid: string; id: number }) {
  const [past, choose] = useState(id),
    [guilds, toggle] = useState(false);
  const { data, refetch, isError } = useQuery({
    queryKey: ["rupture-board", uid, past],
    staleTime: 30000,
    queryFn: ({ signal }) => snapshot(async request => {
      const { data, error } = await supabase.rpc("rupture_board", { p_event: past }).abortSignal(request);
      if (error) throw error;
      return data as unknown as Board;
    }, signal),
    retry: false,
    refetchInterval: past === id ? 30000 : false,
  });
  if (isError) return <button onClick={() => void refetch()}>Tentar carregar classificação</button>;
  if (!data?.history) return null;
  const rows = guilds ? data.guilds : data.players;
  const current = data.history.find((x) => x.id === past);
  return (
    <div className="rupture-box">
      <label>
        Histórico de invasões
        <select value={past} onChange={(e) => choose(Number(e.target.value))}>
          {data.history.map((x) => (
            <option key={x.id} value={x.id}>
              #{x.id} · {x.boss.split(",")[0]} · {x.outcome}
            </option>
          ))}
        </select>
      </label>
      {current && (
        <p>
          {current.ends_at === "infinity" ? "Sem prazo" : new Date(current.ends_at).toLocaleDateString("pt-BR")} · Seu dano{" "}
          {number(current.damage)}
        </p>
      )}
      <div className="rupture-tools">
        {["Leitores", "Guildas"].map((label, i) => (
          <button
            key={label}
            type="button"
            aria-pressed={guilds === !!i}
            onClick={() => toggle(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
      {guilds && <p>O dano conta para a guilda do primeiro golpe de cada leitor nesta invasão.</p>}
      {rows.length === 0 ? (
        <p>Nenhum golpe registrado.</p>
      ) : (
        <ol>
          {rows.map((row, i) => (
            <li key={i} className="rupture-line">
              <span>
                {i + 1} · {row.name}
              </span>
              <b>{number(row.damage)}</b>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
