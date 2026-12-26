import { StatusWindow } from "@/components/StatusWindow";
import { EternalSystem } from "@/components/EternalSystem";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type CSSProperties } from "react";
import { Gem, Check, Lock } from "lucide-react";
import { useProfile, useSession } from "@/hooks/useAuth";
import { classes, levels, honors, rpg, type Hero, type Hub } from "@/lib/rpg";
import { RpgBadge } from "@/components/RpgCrest";

export const Route = createFileRoute("/_authenticated/rpg")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Eternal RPG — Eternal Reading" }] }),
  component: Rpg,
});
const branches = [
  [
    ["sigil", "Brasão", "Recorte de cristal"],
    ["aura", "Aura", "Luz da classe"],
    ["halo", "Coroa", "Duplo anel"],
  ],
  [
    ["rune", "Runa", "Inscrição dourada"],
    ["shine", "Fulgor", "Brilho nas letras"],
    ["stars", "Constelação", "Estrelas laterais"],
  ],
] as const;
const bosses = [
  ["Leviatã das Estrelas", "astral"],
  ["Rainha dos Corvos", "corvus"],
  ["Fênix de Cinzas", "ignis"],
  ["Fera do Trovão", "volta"],
] as const;
function Rpg() {
  const { user } = useSession();
  const profile = useProfile(user);
  const qc = useQueryClient();
  const key = ["rpg", user?.id];
  const [pick, choose] = useState<Hero["role"] | null>(null);
  const hub = useQuery({
    queryKey: key,
    enabled: !!user,
    retry: false,
    refetchInterval: 60000,
    queryFn: () => rpg<Hub>("rpg_hub", {}),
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
  const selected = pick ?? h.role ?? "monarch";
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
      disabled={save.isPending}
    >
      {user && (
        <StatusWindow
          key={user.id}
          userId={user.id}
          profile={profile.data}
          hub={h}
          boss={boss[0]}
          quests={quests}
          branches={branches}
        />
      )}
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
      {user && <EternalSystem total={h.total} key={user.id} userId={user.id} />}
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
        <button disabled={h.role === selected} onClick={() => save.mutate(["class", selected])}>
          {!h.role ? "Escolher classe" : h.role === selected ? "Classe ativa" : "Confirmar troca"}
        </button>
      </div>
      {save.isError && (
        <p role="alert">A ação não foi salva. Confira o progresso atualizado e tente novamente.</p>
      )}
      <section className="rpg-panel" id="rpg-skills">
        <div className="rpg-row">
          <h2>Árvore de habilidades</h2>
          <b>
            <Gem size={15} />
            {h.points} pontos
          </b>
        </div>
        <p>
          Comece com 1 ponto e ganhe mais 1 a cada 5 capítulos até o 30º. Cada melhoria custa 1 e
          aparece no brasão. Abra cada caminho em ordem.
        </p>
        {branches.map((path) => (
          <div className="rpg-path" key={path[0][0]}>
            {path.map(([code, label, hint], i) => {
              const active = h.skills.includes(code),
                locked = !h.role || h.points < 1 || (i > 0 && !h.skills.includes(path[i - 1]![0]));
              const Icon = active ? Check : locked ? Lock : Gem;
              return (
                <button
                  key={code}
                  disabled={active || locked}
                  data-active={active}
                  onClick={() => save.mutate(["skill", code])}
                >
                  <Icon size={16} />
                  <span>
                    {label}
                    <small>{hint}</small>
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </section>
      <section
        id="rpg-boss"
        className="rpg-scene"
        style={{ backgroundImage: "url(/collections/supreme/" + boss[1] + "-banner.webp)" }}
      >
        <div>
          <small>Chefe mundial · Semana de {h.cycle.split("-").reverse().join("/")}</small>
          <h2>{boss[0]}</h2>
          <p>Cada capítulo novo validado tira 1 de vida. Você causou {h.week} de dano.</p>
          <progress max={500} value={Math.max(0, 500 - h.world)} aria-label="Vida restante" />
          <p>
            {Math.max(0, 500 - h.world)} / 500 PV · Participe para ganhar 2 pontos e um título na
            vitória.
          </p>
          {claim("boss", h.world >= 500 && h.week > 0)}
        </div>
      </section>
      <h2 id="rpg-missions">Missões de leitura</h2>
      <p>Virada à meia-noite de Brasília. A semana começa na segunda. A missão secreta é única.</p>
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
            {claim(key, count >= goal)}
          </article>
        ))}
      </div>
      <section className="rpg-panel">
        <small>Invasão semanal</small>
        <h2>{h.opponentName ? "Cerco a " + h.opponentName : "Mobilize sua guilda"}</h2>
        {h.opponent ? (
          <>
            <p>
              Ataque {h.attack} × {h.defense} Defesa inimiga
            </p>
            <p>
              Uma investida por pessoa a cada semana. Poder igual à contribuição semanal, limitado a
              10 por capítulo e 300 por investida. Vence a maior soma no fim da semana.
            </p>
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
      <section className="rpg-panel">
        <h2>Títulos secretos</h2>
        <p>
          Complete a missão semanal, descubra a secreta, participe de uma vitória mundial ou invada
          uma guilda.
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
    </fieldset>
  );
}
