import { SystemV2 } from "./SystemV2";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { classes, rpg, type Hub } from "@/lib/rpg";
import { HunterWeapon } from "./HunterIdentity";
import { crowns, weapons, secondClasses, legacies, type Weapon, type Path2 } from "@/lib/hunters";
import { usePerformance } from "./PerformanceProvider";

type Hunter = {
  week: string;
  role: Hub["role"];
  power: number;
  second: Path2 | "";
  stars: number;
  weapon: Weapon | "";
  weapons: Weapon[];
  reads: number;
  cycle: number;
  mastery: number;
  history: { date: string; star: number; reads: number }[];
};
type War = {
  wars: {
    week: string;
    mine: boolean;
    name: string;
    points: number;
    damage: number;
    pos: number;
  }[];
  crowns: { week: string; username: string; title: keyof typeof crowns; score: number }[];
};
const tabs = ["Ascensão", "Arsenal", "Guerra", "Legado", "Tronos", "Poder"] as const;
const num = (n: number) => n.toLocaleString("pt-BR");
const date = (s: string) => s.slice(0, 10).split("-").reverse().join("/");
const lands = ["Cidadela Solar", "Vale da Lua", "Portão do Abismo"];
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[];
export function Hunters({ uid, hub }: { uid: string; hub: Hub }) {
  const qc = useQueryClient();
  const [tab, select] = useState<(typeof tabs)[number]>(() =>
    typeof location !== "undefined" && location.hash === "#hunters" ? "Guerra" : "Ascensão",
  );
  const [confirm, ask] = useState("");
  const { ready, hidden, reducedMotion, protectedMode } = usePerformance();
  const key = ["hunters", uid, hub.role, hub.total, hub.skills.length, hub.cycle];
  const query = useQuery({
    queryKey: key,
    queryFn: () => rpg<Hunter>("hunters_hub", {}),
    retry: false,
    staleTime: 30000,
  });
  const h = query.data;
  const save = useMutation({
    mutationFn: ([p_action, p_code]: [string, string]) =>
      rpg<Hunter>("hunters_hub", { p_action, p_code }),
    onSuccess: (data) => {
      qc.setQueryData(key, data);
      void qc.invalidateQueries({ queryKey: ["system-v2", uid], refetchType: "none" });
      ask("");
      void qc.invalidateQueries({ queryKey: ["hunter-marks"] });
      void qc.invalidateQueries({ queryKey: ["hunter-power"] });
    },
    onError: () => {
      ask("");
      void query.refetch();
    },
  });
  const war = useQuery({
    queryKey: ["hunter-war", uid, hub.cycle, hub.sent],
    enabled: tab === "Guerra" || tab === "Tronos",
    staleTime: 60000,
    retry: false,
    queryFn: () => rpg<War>("hunters_hub", { p_action: "war" }),
  });
  const ranking = useQuery({
    queryKey: ["hunter-power", uid, hub.cycle, h?.power],
    enabled: tab === "Poder" && !!h,
    staleTime: 60000,
    retry: false,
    queryFn: () =>
      rpg<{ username: string; power: number }[]>("hunters_hub", { p_action: "ranking" }),
  });
  const tier = Math.floor((h?.power ?? 0) / 1000);
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    if (!tier) return;
    const id = "eternal-hunters-" + uid;
    try {
      if (Number(localStorage.getItem(id)) >= tier) return;
      const timer = setTimeout(() => {
        setFlash(tier);
        try {
          localStorage.setItem(id, String(tier));
        } catch {
          /* optional */
        }
      }, 0);
      return () => clearTimeout(timer);
    } catch {
      return;
    }
  }, [tier, uid]);
  const week = h?.week;
  const boss = week
    ? ["Quimera", "Hidra", "Basilisco", "Titã"][
        Math.abs(Math.floor(Date.parse(week) / 604800000)) % 4
      ]
    : null;
  const board = tab === "Poder" ? ranking : tab === "Guerra" || tab === "Tronos" ? war : null;
  const moving = ready && !hidden && !protectedMode && !reducedMotion;
  const stage = (h?.reads ?? 0) >= 250 ? 3 : (h?.reads ?? 0) >= 75 ? 2 : 1;
  const panel = (
    <section className="hunters" id="hunters" data-motion={moving}>
      <header>
        <div>
          <small>Eternal Hunters · {week ? date(week) : "RPG"}</small>
          <h2>{h?.role ? num(h.power) + " de poder" : "Salão dos caçadores"}</h2>
          {h?.role && (
            <p>
              {classes[h.role].name} {h.second && " / " + secondClasses[h.second]} · {num(h.reads)}{" "}
              capítulos {h.stars > 0 && " · " + "★".repeat(h.stars)}
            </p>
          )}
          {flash > 0 && flash === tier && (
            <strong key={flash} role="status" className="hunt-limit">
              ✦ Limite superado · {num(tier * 1000)}
            </strong>
          )}
        </div>
        <div className="hunt-art">
          <HunterWeapon weapon={h?.weapon || "blade"} stage={stage} />
        </div>
      </header>
      <nav aria-label="Eternal Hunters">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              select(t);
              ask("");
              save.reset();
            }}
            disabled={save.isPending}
          >
            {t}
          </button>
        ))}
      </nav>
      <div className="hunt-body">
        {query.isPending && <p>Consultando o salão…</p>}
        {query.isError && (
          <button onClick={() => void query.refetch()}>
            Hunters indisponível · Tentar de novo
          </button>
        )}
        {save.isError && (
          <p role="alert">Ação não confirmada. Confira o progresso e tente novamente.</p>
        )}
        {board?.isPending && <p>Consultando a temporada…</p>}
        {board?.isError && (
          <button onClick={() => void board.refetch()}>Tentar carregar novamente</button>
        )}
        {h && !h.role && !board && <a href="#rpg-classes">Escolha uma classe para começar ↓</a>}
        {h?.role && tab === "Ascensão" && (
          <>
            <h3>Segundo despertar</h3>
            <p>
              Com 100 capítulos você pode escolher uma segunda classe permanente. A primeira
              continua livre para troca. Cada despertar soma 350 de poder.
            </p>
            <progress aria-label="Segundo despertar" max={100} value={h.reads} />
            <div className="hunt-grid">
              {keys(secondClasses).map((path) => (
                <article key={path}>
                  <strong>{secondClasses[path]}</strong>
                  <p>
                    {path === "sentinel"
                      ? "Bastião · +20 por habilidade"
                      : path === "reaper"
                        ? "Colheita · +1 a cada 2 capítulos"
                        : "Visão · +200 com maestria 2"}
                  </p>
                  <button
                    disabled={
                      !!h.second ||
                      h.reads < 100 ||
                      (path === "oracle" && h.mastery < 2) ||
                      save.isPending
                    }
                    onClick={() => (confirm === path ? save.mutate(["awaken", path]) : ask(path))}
                  >
                    {h.second === path
                      ? "Despertada"
                      : h.second
                        ? "Outra via escolhida"
                        : confirm === path
                          ? "Confirmar escolha permanente"
                          : "Despertar " + secondClasses[path]}
                  </button>
                </article>
              ))}
            </div>
            <p>
              Passivas limitadas a 200 de poder. A classe oculta exige maestria 2 no Eternal System.
            </p>
            <h3>Habilidades lendárias</h3>
            <p>
              {h.reads >= 50 ? "◆" : "◇"} Ruptura astral · 50 capítulos · +80
              <br />
              {h.reads >= 150 ? "◆" : "◇"} Eclipse absoluto · 150 capítulos · +120
            </p>
            <p>
              +10 por capítulo validado, +75 por habilidade da árvore e +150 por grau de maestria
              ativa. O poder mede sua evolução no ranking.
            </p>
          </>
        )}
        {h?.role && tab === "Arsenal" && (
          <>
            <h3>Arsenal · Grau {stage} de 3</h3>
            <p>
              As armas ganham asas aos 75 capítulos e um halo aos 250. Equipe uma para exibi-la no
              perfil e nos comentários.
            </p>
            <div className="hunt-grid">
              {keys(weapons).map((w) => (
                <article key={w} style={{ color: weapons[w][1] }}>
                  <HunterWeapon weapon={w} stage={stage} />
                  <strong>{weapons[w][0]}</strong>
                  <p>{weapons[w][2]}</p>
                  <button
                    aria-pressed={h.weapon === w}
                    disabled={save.isPending || !h.weapons.includes(w)}
                    onClick={() => save.mutate(["weapon", h.weapon === w ? "" : w])}
                  >
                    {h.weapon === w ? "Remover" : h.weapons.includes(w) ? "Equipar" : "Bloqueada"}
                  </button>
                </article>
              ))}
            </div>
          </>
        )}
        {h?.role && tab === "Legado" && (
          <>
            <h3>
              {legacies[h.stars] || "Primeiro renascimento"} · {h.stars}/5 ★
            </h3>
            <p>
              Ganhe uma estrela, +500 de poder, título permanente e aura de prestígio a cada ciclo
              de 250 capítulos. Só o contador do ciclo volta a zero. XP, nível e itens continuam com
              você.
            </p>
            {h.stars < 5 && (
              <>
                <progress max={250} value={h.cycle} aria-label="Prestígio" />
                <p>{h.cycle} capítulos neste ciclo</p>
                <button
                  disabled={h.cycle < 250 || save.isPending}
                  onClick={() =>
                    confirm === "star" ? save.mutate(["rebirth", String(h.stars + 1)]) : ask("star")
                  }
                >
                  {confirm === "star"
                    ? "Confirmar reinício do ciclo"
                    : "Renascer como " + legacies[h.stars + 1]}
                </button>
              </>
            )}
            {h.history.map((row) => (
              <p key={row.star}>
                ★ {legacies[row.star]} · {date(row.date)} · {row.reads} capítulos
              </p>
            ))}
          </>
        )}
        {tab === "Guerra" && war.data && (
          <>
            <h3>{boss} do Cerco · 500 de vida por guilda</h3>
            <p>
              Os pontos da guilda e os danos de invasão abatem o chefe. Na virada semanal, quem
              pontuou em uma guilda vitoriosa libera a Lança do Cerco. Os três maiores placares de
              pontos conquistam territórios. O primeiro rende o brasão de campeão por uma semana.
            </p>
            <Link to="/faccoes">Ver guildas</Link> <a href="#hunter-raid">Fazer invasão ↓</a>
            <h3>Top 3 e sua guilda · últimas 9 rodadas</h3>
            {!war.data.wars.length && <p>Aguardando as primeiras contribuições.</p>}
            {war.data.wars.map((row) => (
              <article key={row.week + row.pos}>
                <strong>
                  {row.pos}º {row.name} {row.mine && "· Sua guilda"} · {num(row.points)} pts
                </strong>
                <p>
                  {date(row.week)} ·{" "}
                  {row.week === week ? "Em disputa" : (lands[row.pos - 1] ?? "Sem território")} ·{" "}
                  {row.damage >= 500 ? "Chefe derrotado" : row.damage + "/500 de dano"}
                </p>
                <progress aria-label={"Dano de " + row.name} max={500} value={row.damage} />
              </article>
            ))}
          </>
        )}
        {tab === "Tronos" && war.data && (
          <>
            <h3>Seis títulos mundiais</h3>
            <p>
              Um titular por trono, definido na segunda à meia-noite de Brasília pelos resultados da
              semana anterior. Empates usam o menor identificador de conta.
            </p>
            <div className="hunt-grid">
              {keys(crowns).map((t) => {
                const win = war.data.crowns.find((c) => c.title === t && c.week === week);
                return (
                  <article key={t}>
                    <strong>♛ {crowns[t][0]}</strong>
                    <p>{crowns[t][1]}</p>
                    {win ? (
                      <Link to="/perfil/$username" params={{ username: win.username }}>
                        {win.username} · {win.score}
                      </Link>
                    ) : (
                      "Em disputa"
                    )}
                  </article>
                );
              })}
            </div>
            <details>
              <summary>Histórico de reinados</summary>
              {war.data.crowns
                .filter((c) => c.week !== week)
                .map((c) => (
                  <p key={c.week + c.title}>
                    {date(c.week)} · {crowns[c.title][0]} · {c.username}
                  </p>
                ))}
            </details>
          </>
        )}
        {tab === "Poder" && ranking.data && (
          <>
            <h3>Ranking de poder · Top 20</h3>
            {!ranking.data.length && <p>Ainda não há caçadores pontuando.</p>}
            {ranking.data.map((r, i) => (
              <div className="rpg-row" key={r.username}>
                <Link to="/perfil/$username" params={{ username: r.username }}>
                  #{i + 1} {r.username}
                </Link>
                <strong>{num(r.power)}</strong>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
  return (
    <>
      <SystemV2
        key={uid}
        uid={uid}
        hub={hub}
        weapon={h?.weapon ?? ""}
        openWeapons={() => {
          select("Arsenal");
          ask("");
          document.getElementById("hunters")?.scrollIntoView({ block: "start" });
        }}
      />
      {panel}
    </>
  );
}
