import { snapshot, recoverRead, pollDelay } from "@/lib/optimized-reads";
import { RpgNavigation, rpgSection } from "@/components/RpgNavigation";
import { SystemV2 } from "@/components/SystemV2";
import { AnomalyPanel } from "@/components/EternalAnomaly";
import { Hunters } from "@/components/Hunters";
import { StatusWindow } from "@/components/StatusWindow";
import { EternalSystem } from "@/components/EternalSystem";
import { createFileRoute, Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useState, type CSSProperties } from "react";
import { RpgSkills } from "@/components/RpgSkills";
import { useProfile, useSession } from "@/hooks/useAuth";
import { branches as allPaths, classes, levels, honors, rpg, type Hero, type Hub } from "@/lib/rpg";
import { RpgBadge } from "@/components/RpgCrest";

export const Route = createFileRoute("/_authenticated/rpg")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Eternal RPG — Eternal Reading" }] }),
  component: Rpg,
});
const Circle = lazy(() => import("@/components/creator/Circle"));
const Living = lazy(() => import("@/components/living/Living"));
const Divinities = lazy(()=>import("@/components/divinity/Divinities").then(m=>({default:m.Divinities})));
const bosses = [
  ["Leviatã das Estrelas", "astral"],
  ["Rainha dos Corvos", "corvus"],
  ["Fênix de Cinzas", "ignis"],
  ["Fera do Trovão", "volta"],
] as const;
function Rpg() {
  const { user } = useSession();
  const hash = useLocation({ select: (location) => location.hash });
  const section = rpgSection(hash);
  const navigate = useNavigate();
  const open = (hash: string) => void navigate({ to: "/rpg", hash, hashScrollIntoView: false });
  const profile = useProfile(user);
  const qc = useQueryClient();
  const key = ["rpg", user?.id];
  const [pick, choose] = useState<Hero["role"] | null>(null);
  const hub = useQuery<Hub>({
    queryKey: key,
    enabled: !!user,
    ...recoverRead,
    staleTime: 60000,
    refetchInterval: q => pollDelay(90000, q.state.status === "error" ? 1 : 0),
    queryFn: ({ signal }) => snapshot(request => rpg<Hub>("rpg_hub", {}, request), signal),
  });
  const save = useMutation({
    mutationFn: ([p_action, p_code]: [string, string]) => rpg<Hub>("rpg_hub", { p_action, p_code }),
    onSuccess: (data) => {
      qc.setQueryData(key, data);
      choose(null);
      void qc.invalidateQueries({ queryKey: ["rpg-card", user?.id] });
    },
    onError: () => void hub.refetch(),
  });
  const h = hub.data;
  useEffect(() => {
    if (!hash || !h?.cycle) return;
    const target = document.getElementById(hash) ?? document.getElementById("rpg-heading");
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [hash, h?.cycle]);
  if (!h?.cycle)
    return (
      <div className="p-6">
        {hub.isPending ? (
          "Abrindo o salão…"
        ) : (
          <button onClick={() => void hub.refetch()}>
            Eternal RPG indisponível. Tentar novamente
          </button>
        )}
      </div>
    );
  const selected = (hash === "rpg-classes" ? pick : null) ?? h.role ?? "monarch";
  const branches = h.bossBonus === undefined ? allPaths.slice(0, 2) : allPaths;
  const stage = levels.filter((n) => n <= h.total).length;
  const next = levels[stage];
  const spec = classes[selected];
  const boss = bosses[Math.floor(Date.parse(h.cycle) / 604800000) % bosses.length]!;
  const quests = [
    ["daily", "Diária", "Leia 3 capítulos", h.today, 3, 1],
    ["weekly", "Semanal", "Leia 15 capítulos", h.week, 15, 2],
    [
      "secret",
      "Secreta",
      h.secret || h.variety >= 5
        ? "Cinco mundos em uma semana"
        : "Explore cinco obras diferentes nesta semana",
      h.variety,
      5,
      2,
    ],
  ] as const;
  const claim = (code: "daily" | "weekly" | "secret" | "boss", ready: boolean) => (
    <button disabled={!h.role || !ready || !!h[code]} onClick={() => save.mutate(["claim", code])}>
      {h[code] ? "Resgatado" : ready ? "Resgatar" : "Em andamento"}
    </button>
  );
  return (
    <fieldset
      className="rpg"
      style={{ "--rune": spec.tone } as CSSProperties}
      data-update-block={pick ? true : undefined}
      disabled={save.isPending}
    >
      {user && (
        <RpgNavigation
          uid={user.id}
          hub={h}
          hash={hash}
          available={
            h.role ? quests.filter(([key, , , count, goal]) => !h[key] && count >= goal).length : 0
          }
        />
      )}
      {section === "criador" && user && (
        <Suspense fallback={<p>Abrindo o firmamento…</p>}><Circle key={user.id} uid={user.id} /></Suspense>
      )}
      {section === "sistema-vivo" && user && (
        <Suspense fallback={<p>Abrindo seu universo…</p>}><Living key={user.id+hash} market={hash==="mercado"} uid={user.id} /></Suspense>
      )}
      {section === "divindades" && user && (
        <Suspense fallback={<p>Abrindo o grimório…</p>}><Divinities key={user.id + hash} uid={user.id} world={hash === "invasao"} /></Suspense>
      )}
      {save.isError && (
        <p role="alert">A ação não foi salva. Confira o progresso atualizado e tente novamente.</p>
      )}
      {section === "resumo" && user && (
        <StatusWindow
          key={"status-" + user.id}
          userId={user.id}
          profile={profile.data}
          hub={h}
          boss={boss[0]}
          quests={quests}
          branches={branches}
          open={open}
        />
      )}
      {section === "cacadores" && user && (
        <Hunters
          key={hash}
          uid={user.id}
          hub={h}
          initial={hash === "hunters" ? "Guerra" : hash === "arsenal" ? "Arsenal" : "Ascensão"}
        />
      )}
      {section === "personagem" && user && (
        <SystemV2 key={user.id} uid={user.id} hub={h} openWeapons={() => open("arsenal")} />
      )}
      {hash === "rpg-classes" && (
        <>
          <section
            id="rpg-classes"
            className="rpg-scene"
            style={{ backgroundImage: "url(/collections/supreme/" + spec.art + "-banner.webp)" }}
          >
            <div>
              <small>Salão de classes · {selected === h.role ? "Equipada" : "Prévia"}</small>
              <h2 className="my-3">{spec.name}</h2>
              <RpgBadge hero={{ role: selected, stage, skills: h.skills, honor: h.honor }} />
              <p>
                {h.total} capítulos validados ·{" "}
                {next ? next - h.total + " para evoluir" : "Estágio máximo"}
              </p>
              <progress value={h.total} max={next ?? h.total} aria-label="Evolução da classe" />
            </div>
          </section>
          <div className="rpg-classes">
            {Object.entries(classes).map(([code, { Icon, name }]) => (
              <button
                key={code}
                aria-pressed={code === selected}
                onClick={() => choose(code as Hero["role"])}
              >
                <Icon size={20} />
                {name}
              </button>
            ))}
          </div>
          <div className="rpg-row">
            <p>Trocar de classe mantém suas habilidades e altera o brasão do perfil.</p>
            <button disabled={h.role === selected} onClick={() => h.role ? open("mercado") : save.mutate(["class", selected])}>
              {!h.role
                ? "Escolher classe"
                : h.role === selected
                  ? "Classe ativa"
                  : "Mercado Negro · 30.000 EC"}
            </button>
          </div>
          <Link to="/rpg" hash="rpg-skills" hashScrollIntoView={false}>
            Abrir árvore de habilidades · {h.points}{" "}
            {h.points === 1 ? "ponto livre" : "pontos livres"}
          </Link>
        </>
      )}
      {hash === "despertares" && user && (
        <EternalSystem total={h.total} key={user.id} userId={user.id} />
      )}
      {hash === "rpg-skills" && (
        <RpgSkills
          hub={h}
          pending={save.isPending}
          open={open}
          learn={async (code) => {
            try {
              return (await save.mutateAsync(["skill", code])).skills.includes(code);
            } catch {
              return false;
            }
          }}
        />
      )}
      {hash === "anomalia" && user && <AnomalyPanel key={"anomaly-" + user.id} uid={user.id} />}
      {hash === "rpg-boss" && (
        <section
          id="rpg-boss"
          className="rpg-scene"
          style={{ backgroundImage: "url(/collections/supreme/" + boss[1] + "-banner.webp)" }}
        >
          <div>
            <small>Chefe mundial · Semana de {h.cycle.split("-").reverse().join("/")}</small>
            <h2>{boss[0]}</h2>
            <p>
              Você causou {h.week + (h.bossBonus ?? 0)} de dano · {h.week} por leitura e{" "}
              {h.bossBonus ?? 0} por habilidades.
            </p>
            <progress max={500} value={Math.max(0, 500 - h.world)} aria-label="Vida restante" />
            <p>
              {Math.max(0, 500 - h.world)} / 500 PV · Participe para ganhar 2 pontos e um título na
              vitória.
            </p>
            {claim("boss", h.world >= 500 && h.week > 0)}
          </div>
        </section>
      )}
      {hash === "rpg-missions" && (
        <>
          {!h.role && (
            <Link to="/rpg" hash="rpg-classes" hashScrollIntoView={false}>
              Escolha uma classe para resgatar recompensas
            </Link>
          )}
          <Link to="/conquistas" hash="pactos">Sistema · Ver pactos e presentes divinos →</Link>
          <p id="rpg-missions">
            Virada à meia-noite de Brasília. A semana começa na segunda. A missão secreta é única.
          </p>
          <div className="rpg-quests">
            {quests.map(([key, label, text, count, goal, reward]) => (
              <article className="rpg-panel" key={key}>
                <small>
                  {label} · +{reward} ◆
                </small>
                <h3>{text}</h3>
                <p>
                  {h[key] ? goal : Math.min(count, goal)} / {goal}
                </p>
                <progress
                  aria-label={"Progresso · " + label}
                  value={h[key] ? goal : Math.min(goal, count)}
                  max={goal}
                />
                {claim(key, count >= goal)}
              </article>
            ))}
          </div>
          <Link to="/favoritos">Continuar lendo na biblioteca</Link>
        </>
      )}
      {hash === "hunter-raid" && (
        <section id="hunter-raid" className="rpg-panel">
          <small>Invasão semanal</small>
          <h2>{h.opponentName ? "Cerco a " + h.opponentName : "Mobilize sua guilda"}</h2>
          {h.opponent ? (
            <>
              <p>
                Ataque {h.attack} × {h.defense} Defesa inimiga
              </p>
              <p>
                Uma investida por pessoa a cada semana. Poder base pela contribuição semanal,
                limitado a 10 por capítulo e 300 por investida. Vence a maior soma no fim da semana.
              </p>
              {h.raidPct !== undefined && !h.sent && (
                <p>
                  Base {h.baseStrike} · Bônus de cerco {h.raidPct}% · Limite de 300 de dano.
                </p>
              )}
              <button
                disabled={!h.role || !h.strike || !!h.sent}
                onClick={() => save.mutate(["raid", h.opponent!])}
              >
                {h.sent ? "Investida enviada · " + h.sent : "Invadir · " + h.strike + " de dano"}
              </button>
            </>
          ) : (
            <p>
              {h.guild
                ? "Sem adversário nesta rodada. Pontue na guerra para entrar no próximo pareamento."
                : "Entre numa guilda para disputar o cerco."}
            </p>
          )}
          {h.previous && (
            <p>
              Último cerco contra {h.previous.against} · {h.previous.score} × {h.previous.defense} ·{" "}
              {h.previous.score > h.previous.defense
                ? "Vitória"
                : h.previous.score === h.previous.defense
                  ? "Empate"
                  : "Derrota"}
            </p>
          )}
          <Link to="/faccoes">Ver guildas →</Link>
        </section>
      )}
      {section === "personagem" && (
        <section id="titulos" className="rpg-panel">
          <h2>Títulos secretos</h2>
          <p>
            Complete a missão semanal, descubra a secreta, participe de uma vitória mundial ou
            invada uma guilda.
          </p>
          <div className="flex flex-wrap gap-2">
            {h.titles.map((t) => (
              <button
                key={t}
                aria-pressed={t === h.honor}
                onClick={() => save.mutate(["honor", h.honor === t ? "" : t])}
              >
                {honors[t]}
                {t === h.honor ? " · Remover" : ""}
              </button>
            ))}
          </div>
        </section>
      )}
    </fieldset>
  );
}
