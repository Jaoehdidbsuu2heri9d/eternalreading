import { Link } from "@tanstack/react-router";
import { motionSurface } from "@/hooks/use-near-viewport";
import { ReadingDropDialog, type ReadingDrop } from "./ReadingDropDialog";
import { Training } from "./rupture/Season";
import {
  attributes as attrs,
  rarities,
  secretCondition,
  tones,
  type Interference,
} from "@/lib/reading-drops";
import { useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BookOpen,
  Crown,
  Diamond,
  Gem,
  Shield,
  Sparkles,
  Swords,
  Zap,
  X,
  ScrollText,
  Heart,
  Droplet,
  WandSparkles,
  Backpack,
  Eye,
  Footprints,
  Clover,
  Volume2,
  VolumeX,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { classes, type Hero, type Hub } from "@/lib/rpg";
import { weapons, type Weapon } from "@/lib/hunters";
import { usePerformance } from "./PerformanceProvider";
import "./system-v2.css";

const icons = [Swords, Footprints, Shield, WandSparkles, Eye, Clover];
const kinds = {
  active: "Ativa",
  passive: "Passiva",
  ultimate: "Suprema",
  exclusive: "Exclusiva",
  armor: "Armadura",
  accessory: "Acessório",
  relic: "Relíquia",
  class: "Classe",
};
const slots = { active: 4, passive: 3, ultimate: 1, exclusive: 1 };
const symbols = {
  active: Swords,
  passive: Shield,
  ultimate: Zap,
  exclusive: Crown,
  armor: Shield,
  accessory: Diamond,
  relic: Gem,
  class: Sparkles,
};
const tabs = ["Ficha", "Despertar", "Códice", "Mochila"];
const seals = [Activity, Crown, BookOpen, Backpack];
type Item = {
  code: string;
  label: string;
  kind: keyof typeof kinds;
  school: Hero["role"] | null;
  stat: number;
  bundle?: string | null;
  boost: number;
  goal: number;
  rarity: number;
};
type Sheet = {
  role: Hero["role"];
  revision: number;
  reads: number;
  points: number;
  pending?: ReadingDrop[];
  skies?: Record<string, Interference>;
  fragments: number;
  stones: number;
  stats: number[];
  allocation: number[];
  unlocked: string[];
  mantle: string;
  learned: Record<string, number>;
  equipped: string[];
  gear: Record<string, number>;
  worn: Record<string, string>;
  catalog: Item[];
  weapon: Weapon | "" | null;
  hp: number;
  mp: number;
};
async function request(action = "view", code = "", revision?: number) {
  const { data, error } = await (supabase as SupabaseClient).rpc("system_v2_hub", {
    p_action: action,
    p_code: code,
    p_revision: revision ?? null,
  });
  if (error || !data?.catalog) throw new Error("Ficha indisponível");
  return data as Sheet;
}
export function SystemV2({
  uid,
  hub,
  openWeapons,
}: {
  uid: string;
  hub: Hub;
  openWeapons: () => void;
}) {
  const [tab, setTab] = useState(-1);
  const [filter, filterBy] = useState("");
  const [school, schoolBy] = useState("");
  const [term, search] = useState("");
  const [celestial, onlyCelestial] = useState(false);
  const [owned, onlyOwned] = useState(false);
  const [amount, step] = useState(1);
  const [sound, toggleSound] = useState(() => {
    try {
      return localStorage.getItem("eternal-drop-sound") === "on";
    } catch {
      return false;
    }
  });
  const [offer, inspect] = useState<ReadingDrop | null>(null);
  const [message, notify] = useState("");
  const { reducedMotion, mode, protectedMode, hidden } = usePerformance();
  const qc = useQueryClient();
  const key = ["system-v2", uid, hub.role, hub.total];
  const query = useQuery({
    queryKey: key,
    enabled: tab >= 0 && !!hub.role,
    retry: false,
    staleTime: 30000,
    queryFn: () => request(),
  });
  const s = query.data;
  const save = useMutation({
    mutationFn: ({ action, code }: { action: string; code: string }) =>
      request(action, code, s?.revision),
    onSuccess: (data, { action, code }) => {
      void qc.invalidateQueries({ queryKey: ["system-v2", uid], refetchType: "none" });
      qc.setQueryData(key, data);
      void qc.invalidateQueries({ queryKey: ["rupture-power", uid] });
      const item = data.catalog.find((i) => i.code === code);
      const result =
        action === "accept_pending"
          ? "Despertares recebidos"
          : action === "upgrade"
            ? "Maestria elevada"
            : action === "claim"
              ? "Item recebido"
              : action === "reset"
                ? "Pontos devolvidos"
                : action === "allocate"
                  ? "Atributos salvos"
                  : data.equipped.includes(code) ||
                      data.mantle === code ||
                      Object.values(data.worn).includes(code)
                    ? "Equipado"
                    : "Removido";
      notify(item ? result + " · " + item.label : result);
    },
    onError: () => {
      notify("");
      void query.refetch();
    },
  });
  function act(action: string, code = "") {
    if (!save.isPending) save.mutate({ action, code });
  }
  function change(i: number) {
    setTab(i);
    filterBy("");
    schoolBy("");
    search("");
    onlyOwned(false);
    onlyCelestial(false);
    notify("");
    save.reset();
  }
  const offers = new Map(s?.pending?.flatMap((d) => d.items.map((i) => [i.code, d] as const)));
  const mantle = s?.catalog.find((i) => i.code === s.mantle);
  const equipped = (i: Item) =>
    s?.equipped.includes(i.code) || s?.worn[i.kind] === i.code || s?.mantle === i.code;
  const level = (i: Item) =>
    s?.learned[i.code] ?? s?.gear[i.code] ?? Number(s?.unlocked.includes(i.code));
  const used: Record<string, number> = {};
  for (const i of s?.catalog ?? []) {
    if (i.school && equipped(i)) used[i.kind] = (used[i.kind] ?? 0) + 1;
  }
  const usage = (kind: string) => used[kind] ?? 0;
  const nextClass = s?.catalog.find(
    (i) => i.kind === "class" && /^(?:r\d+-0$|veil-)/.test(i.code) && i.goal > s.reads && !level(i),
  );
  const list = s?.catalog
    .filter(
      (i) =>
        level(i) > 0 ||
        (!i.code.startsWith("rift-") &&
          !i.code.startsWith("pact-") &&
          (!/^(?:r\d+|veil)-/.test(i.code) || i.goal <= s.reads)),
    )
    .filter((i) =>
      tab === 1 ? i.kind === "class" : tab === 2 ? !!i.school : !i.school && i.kind !== "class",
    )
    .filter(
      (i) =>
        (!filter || i.kind === filter) &&
        (!school || school === i.school) &&
        (!owned || level(i) > 0) &&
        (!celestial || !!s.skies?.[i.code]) &&
        [i.label, s.skies?.[i.code]?.deity, s.skies?.[i.code]?.constellation]
          .join(" ")
          .toLocaleLowerCase("pt-BR")
          .includes(term.trim().toLocaleLowerCase("pt-BR")),
    );
  const expanded = s?.catalog.some((i) => i.code === "r1-0");
  const motion = !reducedMotion && !protectedMode && !hidden && mode !== "light";
  return (
    <section
      ref={motionSurface}
      className="sv2"
      aria-label="Eternal System V3"
      data-motion={motion}
      style={
        {
          "--rune": mantle ? tones[mantle.rarity] : hub.role ? classes[hub.role].tone : "#94edff",
        } as CSSProperties
      }
    >
      <header>
        <div>
          <small>ETERNAL SYSTEM / V3 · A GRANDE RUPTURA</small>
          <h2>{mantle?.label ?? (hub.role ? classes[hub.role].name : "Primeiro despertar")}</h2>
        </div>
        {tab >= 0 && (
          <button aria-label="Fechar ficha" disabled={save.isPending} onClick={() => change(-1)}>
            <X size={17} />
          </button>
        )}
      </header>
      <nav aria-label="Personagem">
        {tabs.map((label, i) => {
          const Icon = seals[i]!;
          return (
            <button
              key={label}
              disabled={save.isPending}
              aria-pressed={tab === i}
              onClick={() => change(tab === i ? -1 : i)}
            >
              <Icon size={18} />
              {label}
            </button>
          );
        })}
      </nav>
      {tab < 0 ? (
        <p>Distribua atributos, desperte classes e monte seu conjunto de habilidades.</p>
      ) : !hub.role ? (
        <Link to="/rpg" hash="rpg-classes" hashScrollIntoView={false}>
          Escolher classe principal
        </Link>
      ) : !s ? (
        query.isError ? (
          <p role="alert">
            Ficha indisponível. Seu progresso da beta continua no salão.
            <button onClick={() => void query.refetch()}>Tentar novamente</button>
          </p>
        ) : (
          <p role="status">Consultando o Sistema…</p>
        )
      ) : (
        <fieldset disabled={save.isPending} className="sv-body">
          {offer && (
            <ReadingDropDialog
              inRpg
              key={offer.id}
              drop={offer}
              uid={uid}
              close={() => inspect(null)}
            />
          )}
          {!!s.pending?.length && (
            <button onClick={() => inspect(s.pending![0]!)}>
              <ScrollText size={16} />
              {s.pending.length}{" "}
              {s.pending.length === 1 ? "descoberta pendente" : "descobertas pendentes"} · Abrir
            </button>
          )}
          {s.pending && s.pending.length > 1 && (
            <button onClick={() => act("accept_pending")}>
              Aceitar todas as {s.pending.length} descobertas
            </button>
          )}
          <div className="sv-totals">
            <b>
              <Heart size={15} /> HP {s.hp}
            </b>
            <b>
              <Droplet size={15} /> MP {s.mp}
            </b>
            <span>{s.reads} capítulos</span>
          </div>
          {expanded && tab === 0 && <Training uid={uid} revision={s.revision} />}
          {save.isError || query.isError ? (
            <p role="alert">
              Não foi possível confirmar a ficha. Confira o saldo antes de tentar novamente.{" "}
              <button onClick={() => void query.refetch()}>Atualizar</button>
            </p>
          ) : null}
          {message && (
            <div key={s.revision} role="status" className="sv-flash">
              <Sparkles size={17} />
              {message}
            </div>
          )}
          {tab === 0 ? (
            <>
              <h3>{s.points} pontos de atributo</h3>
              <p>
                +1 a cada 3 capítulos, até 600 extras. Redistribua sem custo. Os talentos da beta
                usam pontos próprios.
              </p>
              <div className="sv-actions">
                {[1, 5, 10].map((n) => (
                  <button key={n} aria-pressed={amount === n} onClick={() => step(n)}>
                    +{n}
                  </button>
                ))}
                <button disabled={!s.allocation.some(Boolean)} onClick={() => act("reset")}>
                  Devolver pontos
                </button>
              </div>
              <div className="sv-grid">
                {attrs.map((name, i) => {
                  const Icon = icons[i]!;
                  return (
                    <article key={name}>
                      <div className="sv-line">
                        <Icon size={18} />
                        <strong>{name}</strong>
                        <em>{s.stats[i]}</em>
                      </div>
                      <p>{s.allocation[i]} distribuídos</p>
                      <button
                        disabled={s.points < amount}
                        onClick={() => act("allocate", i + 1 + ":" + amount)}
                      >
                        +{amount} {name}
                      </button>
                    </article>
                  );
                })}
              </div>
              <h3>Equipado agora</h3>
              <p>
                {classes[s.role].name} · {mantle?.label ?? "Sem classe adicional"} ·{" "}
                {s.weapon ? weapons[s.weapon][0] : "Sem arma"}
              </p>
              <div className="sv-tags">
                {s.catalog
                  .filter((i) => equipped(i) && i.kind !== "class")
                  .map((i) => (
                    <button
                      key={i.code}
                      onClick={() => {
                        change(i.school ? 2 : 3);
                        search(i.label);
                      }}
                    >
                      {i.label} {i.kind === "exclusive" && s.role !== i.school ? "· inativa" : ""}
                    </button>
                  ))}
              </div>
              <p>
                Força e resistência elevam HP. Inteligência e percepção elevam MP. Os atributos
                também influenciam seus golpes nas anomalias.
              </p>
            </>
          ) : (
            <>
              {tab === 1 ? (
                <>
                  <div className="sv-line">
                    <h3>
                      {s.unlocked.length}/
                      {1 +
                        s.catalog.filter((i) => i.kind === "class" && i.code !== "hidden")
                          .length}{" "}
                      classes adicionais
                    </h3>
                    <button
                      aria-pressed={sound}
                      onClick={() => {
                        toggleSound(!sound);
                        try {
                          localStorage.setItem("eternal-drop-sound", sound ? "off" : "on");
                        } catch {
                          /* optional */
                        }
                      }}
                    >
                      {sound ? <Volume2 size={16} /> : <VolumeX size={16} />} Som{" "}
                      {sound ? "ligado" : "desligado"}
                    </button>
                  </div>
                  <p>
                    Ao terminar capítulos, desperte classes e habilidades. Equipe uma classe
                    adicional sem perder sua classe principal ou seus despertares da beta.
                  </p>
                  {nextClass && (
                    <p>
                      Próxima classe oculta aos {nextClass.goal} capítulos ·{" "}
                      {s.catalog.filter((i) => i.bundle === nextClass.code).length} habilidades,
                      incluindo uma suprema.
                    </p>
                  )}
                  {!s.catalog.some((i) => i.code === "hidden") && (
                    <p>
                      ◇ Uma classe secreta aguarda quem dominar um caminho da beta e ultrapassar os
                      249 capítulos.
                    </p>
                  )}
                </>
              ) : tab === 2 ? (
                <>
                  <h3>
                    Códice · {Object.keys(s.learned).length}/
                    {s.catalog.filter((i) => i.school).length}
                  </h3>
                  <p>
                    {s.fragments} fragmentos. As habilidades surgem ao concluir capítulos. Cada 2
                    capítulos rendem 1 fragmento para evoluir.
                  </p>
                  <p>
                    As técnicas dão bônus ao equipar. Exclusivas exigem a classe principal indicada.
                    Ao trocar de classe, remova a exclusiva inativa para liberar a vaga.
                  </p>
                  <div className="sv-actions">
                    {s.skies && (
                      <button aria-pressed={celestial} onClick={() => onlyCelestial(!celestial)}>
                        ✧ Interferências · {Object.keys(s.skies).length}/50
                      </button>
                    )}
                    {Object.entries(slots).map(([k, v]) => (
                      <button
                        key={k}
                        aria-pressed={filter === k}
                        onClick={() => filterBy(filter === k ? "" : k)}
                      >
                        {kinds[k as keyof typeof slots]} {usage(k)}/{v}
                      </button>
                    ))}
                  </div>
                  {celestial && (
                    <p>
                      Conclua capítulos novos para atrair a atenção de dez deuses. Explore obras,
                      leia em dias diferentes e avance no destino. A Sorte aumenta a chance de
                      encontrar um sinal. Os nomes só aparecem após o encontro.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <h3>
                    Inventário · {Object.keys(s.gear).length}/{expanded ? 22 : 12}
                  </h3>
                  <p>
                    {s.stones} pedras de evolução · +1 a cada 5 capítulos. Use uma peça de cada
                    tipo. Trocar mantém a anterior na mochila.
                  </p>
                  <button onClick={openWeapons}>
                    <Swords size={16} />
                    {s.weapon ? weapons[s.weapon][0] : "Escolher arma"} · Arsenal Hunters ↓
                  </button>
                  <div className="sv-actions">
                    {(["armor", "accessory", "relic"] as const).map((k) => (
                      <button
                        key={k}
                        aria-pressed={filter === k}
                        onClick={() => filterBy(filter === k ? "" : k)}
                      >
                        {kinds[k]}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {tab !== 1 && (
                <div className="sv-search">
                  <input
                    type="search"
                    aria-label="Pesquisar no catálogo"
                    placeholder="Buscar pelo nome"
                    value={term}
                    onChange={(e) => search(e.target.value)}
                  />
                  {tab === 2 && (
                    <select
                      value={school}
                      aria-label="Escola"
                      onChange={(e) => schoolBy(e.target.value)}
                    >
                      <option value="">Todas as escolas</option>
                      {Object.entries(classes).map(([k, c]) => (
                        <option value={k} key={k}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button aria-pressed={owned} onClick={() => onlyOwned(!owned)}>
                    Só adquiridos
                  </button>
                </div>
              )}
              <div key={[tab, filter, school, term, owned].join(":")} className="sv-grid sv-list">
                {list?.map((i) => {
                  const secret = s.skies?.[i.code];
                  const Icon = symbols[i.kind],
                    lv = level(i),
                    on = equipped(i),
                    isClass = i.kind === "class",
                    locked = s.reads < i.goal;
                  const wrong = i.kind === "exclusive" && i.school !== s.role;
                  const full = i.school && usage(i.kind) >= slots[i.kind as keyof typeof slots];
                  const cost = i.school ? s.fragments : s.stones;
                  return (
                    <article
                      key={i.code}
                      style={{ "--tone": tones[i.rarity] } as CSSProperties}
                      data-worn={!!on}
                    >
                      <small>
                        <Icon size={15} /> {rarities[i.rarity]} · {kinds[i.kind]}
                      </small>
                      <h3>{i.label}</h3>
                      <p>
                        {i.school && classes[i.school].name + " · "}+{i.boost + Math.max(0, lv - 1)}{" "}
                        {attrs[i.stat - 1]}
                        {lv > 0 && !isClass && " · Nv. " + lv + "/5"}
                      </p>
                      {secret && (
                        <details className="text-sm">
                          <summary className="cursor-pointer py-2">
                            ✧ {secret.constellation}
                          </summary>
                          <strong>{secret.title}</strong>
                          <p>
                            {secret.deity} · {secret.story}
                          </p>
                          <p>
                            {secretCondition(secret)} · Encontrada no capítulo validado nº{" "}
                            {secret.total}
                          </p>
                        </details>
                      )}
                      {i.bundle && (
                        <p>
                          Conjunto · {s.catalog.find((c) => c.code === i.bundle)?.label ?? "Oculto"}
                        </p>
                      )}
                      {!lv ? (
                        isClass || i.school ? (
                          <button
                            disabled={!offers.has(i.code)}
                            onClick={() => inspect(offers.get(i.code) ?? null)}
                          >
                            {offers.has(i.code)
                              ? isClass
                                ? "Ver despertar"
                                : "Ver habilidade"
                              : locked
                                ? i.goal + " capítulos"
                                : "Aguardando sincronização"}
                          </button>
                        ) : (
                          <button disabled={locked} onClick={() => act("claim", i.code)}>
                            {locked ? i.goal + " capítulos" : "Resgatar"}
                          </button>
                        )
                      ) : (
                        <>
                          <button
                            aria-pressed={!!on}
                            disabled={!on && (wrong || !!full)}
                            onClick={() => act("equip", i.code)}
                          >
                            {on
                              ? wrong
                                ? "Remover inativa"
                                : "Remover"
                              : wrong
                                ? "Troque a classe"
                                : full
                                  ? "Sem vaga"
                                  : "Equipar"}
                          </button>
                          {!isClass && lv < 5 && (
                            <button disabled={cost < lv} onClick={() => act("upgrade", i.code)}>
                              Evoluir · {lv} {i.school ? "frag." : lv === 1 ? "pedra" : "pedras"}
                            </button>
                          )}
                        </>
                      )}
                    </article>
                  );
                })}
              </div>
              {!list?.length && <p>Nenhum item com esses filtros.</p>}
            </>
          )}
        </fieldset>
      )}
    </section>
  );
}
