import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Orbit,
  Sparkles,
  Feather,
  Store,
  Castle,
  Compass,
  Crown,
  ScrollText,
  Swords,
  UserRound,
} from "lucide-react";
import { branches, type Hub } from "@/lib/rpg";
import { useEncounter } from "./EternalAnomaly";
import "./rpg-navigation.css";

const groups = [
  ["resumo", "Resumo", Compass, "Sua jornada", "Progresso e próximos passos"],
  ["personagem", "Personagem", UserRound, "Seu personagem", "Ficha, equipamento, treino e títulos"],
  [
    "rpg-classes",
    "Classes",
    Crown,
    "Classes e habilidades",
    "Escolha sua classe e desenvolva suas técnicas",
  ],
  ["rpg-missions", "Missões", ScrollText, "Missões de leitura", "Objetivos e recompensas"],
  ["anomalia", "Batalhas", Swords, "Batalhas", "Ataque lendo capítulos e ajude sua guilda"],
  ["cacadores", "Hunters", Castle, "Eternal Hunters", "Ascensão, armas, legado e ranking"],
] as const;

const world = [
  ["sistema-vivo", "Sistema Vivo", Orbit, "Sistema Vivo", "Linhagem, domínio, rivais e soberanias"],
  [
    "divindades",
    "Divindades",
    Sparkles,
    "Era das Divindades",
    "Contratos, constelações e transcendência",
  ],
  ["criador", "Criador", Feather, "Constelação do Criador", "As 12 Asas, mensagens e bênçãos"],
  ["mercado", "Mercado Negro", Store, "Mercado Negro", "Relíquias, trocas de classe e linhagem"],
] as const;

const tracks = {
  "rpg-classes": [
    ["rpg-classes", "Classe principal"],
    ["rpg-skills", "Habilidades"],
    ["despertares", "Despertares"],
  ],
  anomalia: [
    ["anomalia", "Anomalia"],
    ["rpg-boss", "Chefe mundial"],
    ["hunter-raid", "Cerco"],
  ],
} as const;

export function rpgSection(hash: string) {
  if (hash === "mercado") return "sistema-vivo";
  if (hash === "sistema-vivo" || hash === "criador") return hash;
  if (hash === "divindades" || hash === "invasao") return "divindades";
  if (hash === "hunters" || hash === "arsenal") return "cacadores";
  if (hash === "titulos") return "personagem";
  for (const [key, links] of Object.entries(tracks)) {
    if (links.some(([anchor]) => anchor === hash)) return key;
  }
  return groups.find(([id]) => id === hash)?.[0] ?? "resumo";
}

export function RpgNavigation({
  hash,
  hub,
  available,
  uid,
}: {
  hash: string;
  hub: Hub;
  available: number;
  uid: string;
}) {
  const section = rpgSection(hash);
  const destination = hash === "mercado" ? hash : section;
  const current =
    world.find(([id]) => id === destination) ?? groups.find(([id]) => id === section) ?? groups[0];
  const [, , , title, hint] = current;
  const links = section === "rpg-classes" || section === "anomalia" ? tracks[section] : null;
  return (
    <>
      <div className="rpg-guide">
        <div className="rpg-heading">
          <div>
            <small>
              Eternal RPG <span aria-hidden>✦</span> Temporada 1
            </small>
            <h1 id="rpg-heading" tabIndex={-1}>
              {title}
            </h1>
            <p>{hint}</p>
          </div>
          <strong>
            {hub.total.toLocaleString("pt-BR")} <span>capítulos</span>
          </strong>
        </div>
        <div className="rpg-directory">
          <nav className="rpg-index" aria-label="Seções do RPG">
            {groups.map(([id, name, Icon]) => (
              <Link
                key={id}
                to="/rpg"
                hash={id}
                hashScrollIntoView={false}
                activeOptions={{ includeHash: true }}
                data-current={section === id}
                aria-current={section === id ? "page" : undefined}
              >
                <Icon size={19} aria-hidden />
                {name}
                {id === "rpg-missions" && !!available && (
                  <i aria-label={available + " resgates disponíveis"}>{available}</i>
                )}
              </Link>
            ))}
          </nav>
          <nav className="rpg-world" aria-label="Mundo e mercado">
            {world.map(([id, name, Icon, label]) => (
              <Link
                key={id}
                to="/rpg"
                hash={id}
                hashScrollIntoView={false}
                activeOptions={{ includeHash: true }}
                aria-label={label}
                title={label}
                data-current={destination === id}
                aria-current={destination === id ? "page" : undefined}
              >
                <Icon size={17} aria-hidden />
                {name}
              </Link>
            ))}
          </nav>
        </div>
        {links && (
          <nav className="rpg-paths" aria-label={title}>
            {links.map(([id, name]) => (
              <Link
                key={id}
                to="/rpg"
                hash={id}
                hashScrollIntoView={false}
                activeOptions={{ includeHash: true }}
                data-current={hash === id}
                aria-current={hash === id ? "page" : undefined}
              >
                {name}
              </Link>
            ))}
          </nav>
        )}
      </div>
      {section === "personagem" && (
        <Link to="/atividade" hash="prestigio">
          ✦ Ascensão · Prestígio após o nível 100 →
        </Link>
      )}
      {section === "resumo" && <NextStep uid={uid} hub={hub} available={available} />}
    </>
  );
}

function nextAction(h: Hub, available: number): [string, string] {
  if (!h.role) return ["rpg-classes", "Escolha sua primeira classe"];
  if (available)
    return [
      "rpg-missions",
      available === 1 ? "Resgate sua recompensa" : "Resgate suas " + available + " recompensas",
    ];
  if (h.world >= 500 && h.week > 0 && !h.boss)
    return ["rpg-boss", "Receba o prêmio do chefe mundial"];
  const paths = h.bossBonus === undefined ? branches.slice(0, 2) : branches;
  if (h.points && paths.some((path) => path.some(([code]) => !h.skills.includes(code)))) {
    return ["rpg-skills", "Evolua na árvore de habilidades"];
  }
  if (h.today < 3 && !h.daily)
    return [
      "leitura",
      "Leia mais " +
        (3 - h.today) +
        (h.today === 2 ? " capítulo" : " capítulos") +
        " para a missão diária",
    ];
  return ["personagem", "Confira seus despertares e equipamentos"];
}

function NextStep({ uid, hub: h, available }: { uid: string; hub: Hub; available: number }) {
  const { data: event } = useEncounter(uid);
  const [target, action] = nextAction(h, available);
  return (
    <div className="rpg-next">
      <Link
        to={target === "leitura" ? "/favoritos" : "/rpg"}
        hash={target === "leitura" ? "" : target}
        hashScrollIntoView={false}
      >
        <span>
          <small>Próximo passo</small>
          {action}
        </span>
        <ArrowRight size={18} aria-hidden />
      </Link>
      {event && (event.pending.length > 0 || event.state === "active") && (
        <Link to="/rpg" hash="anomalia" hashScrollIntoView={false}>
          <span>
            <small>Anomalia {event.state === "active" ? "em curso" : "selada"}</small>
            {event.pending.length
              ? "Resgatar prêmio da invasão"
              : event.spear
                ? event.spear === "armed" ? "Lança do Criador pronta" : "Nêmesis · Vida infinita"
              : event.boss.split(",")[0] +
                " · " +
                Math.ceil((100 * event.hp) / event.maximum) +
                "% de vida"}
          </span>
          <Swords size={18} aria-hidden />
        </Link>
      )}
    </div>
  );
}
