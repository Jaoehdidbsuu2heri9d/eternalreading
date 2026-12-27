import { useState, type CSSProperties } from "react";
import { BookOpen, ChevronsUp, Diamond, Gem, Orbit, ScanLine, Swords, Target } from "lucide-react";
import { getAccountRank } from "@/lib/account-ranks";
import { levelProgress, type Profile } from "@/lib/types";
import { classes, honors, stages, levels, type Hub } from "@/lib/rpg";
import { awakening } from "@/lib/awakenings";
import { useAwakenings, useClassProgress } from "@/lib/character-status";
import { usePerformance } from "./PerformanceProvider";
import "./status-window.css";

type Props = {
  userId: string;
  profile: Profile | null | undefined;
  hub: Hub;
  boss: string;
  quests: readonly (readonly [
    "daily" | "weekly" | "secret",
    string,
    string,
    number,
    number,
    number,
  ])[];
  branches: readonly (readonly (readonly [string, string, string])[])[];
};
const panels = ["Atributos", "Habilidades", "Missões"];
function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div
      className="sw-meter"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <i style={{ width: value + "%" }} />
    </div>
  );
}

export function StatusWindow({ userId, profile, hub: h, boss, quests, branches }: Props) {
  const [tab, setTab] = useState(0);
  const { mode, reducedMotion } = usePerformance();
  const inventory = useAwakenings(userId);
  const hidden = awakening(inventory.data?.find((x) => x.equipped)?.code ?? "");
  const mastery = useClassProgress(userId, hidden?.code ?? "").data;
  const role = h.role ? classes[h.role] : null;
  const Emblem = role?.Icon ?? Orbit;
  const xp = profile ? levelProgress(profile.xp, profile.level) : null;
  const rank = profile ? getAccountRank(profile.level) : null;
  const stage = levels.filter((n) => n <= h.total).length;
  const available = quests.filter(([key, , , count, goal]) => !h[key] && count >= goal).length;
  const target = !h.role ? "classes" : tab === 1 ? "skills" : tab === 2 ? "missions" : "boss";
  const jump = () => {
    const el = document.getElementById("rpg-" + target);
    if (el) {
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "start", behavior: reducedMotion ? "instant" : "smooth" });
    }
  };
  return (
    <section
      className="sw"
      data-motion={!reducedMotion && mode !== "light"}
      style={{ "--signal": role?.tone ?? "#73edff" } as CSSProperties}
      aria-labelledby="status-title"
    >
      <header>
        <ScanLine size={17} /> Eternal System <span>◆</span> <h1 id="status-title">Status</h1>
      </header>
      <div className="sw-layout">
        <div
          className="sw-identity"
          style={
            role
              ? {
                  backgroundImage:
                    "linear-gradient(90deg,#05101ff7, #05101f73),linear-gradient(0deg,#05101f,transparent 80%), url(/collections/supreme/" +
                    role.art +
                    "-banner.webp)",
                }
              : undefined
          }
        >
          <div className="sw-seal" aria-hidden>
            <Emblem size={33} />
          </div>
          <div className="sw-overline">
            {profile ? "Nível " + profile.level + " · " + rank?.name : "Ficha de leitor"}
          </div>
          <strong className="sw-name">
            {profile?.display_name || profile?.username || "Eternal RPG"}
          </strong>
          <div>{role ? role.name + " · " + stages[stage] : "Classe por escolher"}</div>
          {h.honor && <div className="sw-accent">« {honors[h.honor]} »</div>}
          {xp && profile && (
            <div className="sw-exp">
              <div className="sw-split">
                <span>{profile.xp.toLocaleString("pt-BR")} XP</span>
                <span>
                  Nv. {profile.level + 1} · {Math.floor(xp.pct)}%
                </span>
              </div>
              <Meter label="Experiência no nível" value={xp.pct} />
              <span>Faltam {Math.max(0, xp.next - profile.xp).toLocaleString("pt-BR")} XP</span>
            </div>
          )}
        </div>
        <div className="sw-body">
          <div className="sw-nav" role="group" aria-label="Painéis de status">
            {panels.map((label, i) => (
              <button key={label} type="button" aria-pressed={tab === i} onClick={() => setTab(i)}>
                {label}
                {i === 2 && available > 0 && h.role && <i aria-label="Resgate disponível" />}
              </button>
            ))}
          </div>
          <div key={tab} className="sw-sheet">
            {tab === 0 && (
              <>
                <div className="sw-grid">
                  {(
                    [
                      [BookOpen, "Capítulos", h.total],
                      [Diamond, "Pontos livres", h.points],
                      [Swords, "Dano semanal", h.week + (h.bossBonus ?? 0)],
                      [Target, "Obras na semana", h.variety],
                    ] as const
                  ).map(([Icon, label, value]) => (
                    <div key={label}>
                      <Icon size={16} />
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
                <div className="sw-line">
                  <span>Classe oculta</span>
                  <strong>
                    {hidden
                      ? hidden.name + " · " + hidden.rank
                      : inventory.isError
                        ? "Indisponível"
                        : inventory.isPending
                          ? "Consultando…"
                          : "Nenhuma equipada"}
                  </strong>
                </div>
                {mastery && (
                  <div className="sw-line">
                    <span>Maestria</span>
                    <strong>
                      {["Iniciante", "Ascendente", "Mestre"][mastery.mastery]}
                      {mastery.branch === "sage"
                        ? " · Sábio"
                        : mastery.branch === "fortune"
                          ? " · Caçador"
                          : ""}
                    </strong>
                  </div>
                )}
                <div className="sw-line">
                  <span>{boss}</span>
                  <strong>{Math.max(0, 500 - h.world)} / 500 PV</strong>
                </div>
                <Meter label="Vida do chefe mundial" value={Math.max(0, 500 - h.world) / 5} />
              </>
            )}
            {tab === 1 && (
              <>
                <div className="sw-split">
                  <strong>
                    {branches.length === 2 ? "Brasão" : "Habilidades"} · {h.skills.length}/
                    {branches.length * 3}
                  </strong>
                  <span>{h.points} pontos livres</span>
                </div>
                {branches.map((path) => (
                  <div className="sw-tree" key={path[0]?.[0]}>
                    {path.map(([key, label, desc]) => (
                      <div key={key} data-learned={h.skills.includes(key)} title={desc}>
                        <Gem size={17} />
                        {label}
                        <span>{h.skills.includes(key) ? "Ativa" : "Pendente"}</span>
                      </div>
                    ))}
                  </div>
                ))}
                {mastery && (
                  <div className="sw-line">
                    <span>Passiva · {["Ritmo", "Fortuna", "Descoberta"][mastery.skill]}</span>
                    <strong>{mastery.used}/10 hoje</strong>
                  </div>
                )}
              </>
            )}
            {tab === 2 &&
              quests.map(([key, label, text, count, goal, reward]) => (
                <div key={key}>
                  <div className="sw-split">
                    <strong>
                      {label} · +{reward} ◆
                    </strong>
                    <span>
                      {h[key] ? "Resgatada" : count >= goal ? "Concluída" : count + " / " + goal}
                    </span>
                  </div>
                  <div>{text}</div>
                  <Meter label={label} value={h[key] ? 100 : Math.min(100, (count / goal) * 100)} />
                </div>
              ))}
          </div>
          <button className="sw-jump" type="button" onClick={jump}>
            <ChevronsUp size={16} />
            {!role
              ? "Definir classe"
              : tab === 1
                ? "Gerenciar habilidades"
                : tab === 2
                  ? "Ver missões e recompensas"
                  : "Ver chefe mundial"}
          </button>
        </div>
      </div>
    </section>
  );
}
