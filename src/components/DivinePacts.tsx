import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  BookOpen,
  Check,
  ChevronDown,
  Crown,
  Flame,
  Gift,
  Moon,
  Sprout,
  Waves,
  Wind,
  X,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { rarities } from "@/lib/reading-drops";
import { usePerformance } from "./PerformanceProvider";
import "./divine-pacts.css";

const gods = [
  {
    name: "Aion",
    title: "Deus dos Registros",
    icon: BookOpen,
    color: "#ffdb93",
    line: "Cada missão que você conclui escreve uma linha no meu arquivo.",
  },
  {
    name: "Nárea",
    title: "Deusa das Marés",
    icon: Waves,
    color: "#79e5ff",
    line: "Ouvi o ritmo da sua leitura até no fundo do oceano.",
  },
  {
    name: "Sélith",
    title: "Deusa da Lua Partida",
    icon: Moon,
    color: "#c3b0ff",
    line: "Seu olhar encontrou a passagem entre as duas metades da lua.",
  },
  {
    name: "Vulkar",
    title: "Deus da Forja Rubra",
    icon: Flame,
    color: "#ff997d",
    line: "Cada página que você vira atiça a chama da minha forja.",
  },
  {
    name: "Eron",
    title: "Deus dos Ecos",
    icon: Wind,
    color: "#91edd6",
    line: "As vozes destas páginas repetiram seu nome até eu escutar.",
  },
  {
    name: "Rael",
    title: "Deus da Tempestade",
    icon: Zap,
    color: "#a8caff",
    line: "Por um instante, sua concentração silenciou meu trovão.",
  },
  {
    name: "Iria",
    title: "Deusa do Jardim Astral",
    icon: Sprout,
    color: "#ffafd9",
    line: "Onde seu olhar pousou, uma estrela criou raízes.",
  },
];
const feats = ["", "atenção", "ritmo de leitura", "constância", "dedicação"];
const goals = [
  "",
  "capítulos",
  "capítulos no mesmo dia",
  "dias diferentes de leitura",
  "capítulos",
];
const kinds = { active: "Ativa", passive: "Passiva", ultimate: "Suprema" };
type Art = {
  slot: number;
  label: string;
  goal: number;
  current: number;
  level: number;
  kind: keyof typeof kinds;
  rarity: number;
};
type Pact = { id: number; mantle: string; complete: boolean; arts: Art[] };
export type PactSign = { work: string; title: string; patron: number; slot: number; label: string };
type Claim = { patron: number; slot: number };
const pending = (a: Art) => !a.level && a.current >= a.goal;
const theme = (id: number) => ({ "--pact": gods[id]!.color }) as CSSProperties;

async function pacts(work?: string, claim?: Claim) {
  const { data, error } = await (supabase as SupabaseClient).rpc("system_pacts", {
    p_work: work ?? null,
    p_patron: claim?.patron ?? null,
    p_slot: claim?.slot ?? null,
  });
  if (error || !Array.isArray(data) || !data.length) throw new Error("Pactos indisponíveis");
  return data as Pact[];
}
function useClaim(uid: string, work?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (claim: Claim) => pacts(work, claim),
    onSuccess: (data) => {
      qc.setQueryData(["system-pacts", uid, work ?? "journal"], data);
      void qc.invalidateQueries({ queryKey: ["system-pacts", uid], refetchType: "none" });
      for (const key of ["system-v2", "rupture-hero", "rupture-power"])
        void qc.invalidateQueries({ queryKey: [key, uid] });
    },
  });
}

function Seal({ id }: { id: number }) {
  const Icon = gods[id]!.icon;
  return (
    <span className="pact-seal" aria-hidden>
      <Icon size={22} strokeWidth={1.6} />
    </span>
  );
}

export function PactNotice({
  uid,
  sign,
  close,
}: {
  uid: string;
  sign: PactSign;
  close: () => void;
}) {
  const claim = useClaim(uid, sign.work);
  const god = gods[sign.patron]!;
  const { protectedMode, reducedMotion, hidden } = usePerformance();
  const complete = claim.data?.[0]?.complete;
  useEffect(() => {
    if (claim.isPending || hidden) return;
    const timer = window.setTimeout(close, claim.isSuccess ? 4800 : 12000);
    return () => window.clearTimeout(timer);
  }, [close, claim.isPending, claim.isSuccess, hidden]);
  return (
    <aside
      className="pact-panel pact-toast"
      style={theme(sign.patron)}
      data-motion={!protectedMode && !reducedMotion && !hidden}
      role="status"
      aria-label="Presente divino"
    >
      <button
        type="button"
        aria-label="Fechar presente"
        className="absolute right-0 top-0 grid size-10 place-items-center"
        onClick={close}
      >
        <X size={16} />
      </button>
      <div className="flex items-center gap-3 pr-6">
        <Seal id={sign.patron} />
        <div>
          <small>AVISO DO SISTEMA</small>
          <h3>
            {god.name} · {god.title}
          </h3>
        </div>
      </div>
      {claim.isSuccess ? (
        <p>
          Você recebeu <b>{sign.label}</b> no Códice.{" "}
          {complete && (
            <>
              Classe liberada · <b>{claim.data[0]?.mantle}</b>
            </>
          )}
        </p>
      ) : (
        <>
          <p>
            {god.name} viu você lendo <b>{sign.title}</b> e reconheceu sua {feats[sign.slot]}.
          </p>
          <p className="italic">“{god.line}”</p>
          <button
            type="button"
            className="pact-take"
            disabled={claim.isPending}
            onClick={() => claim.mutate({ patron: sign.patron, slot: sign.slot })}
          >
            <Gift size={16} />
            {claim.isPending ? "Recebendo…" : "Receber " + sign.label}
          </button>
          <p className="text-xs">
            {claim.isError
              ? "Falha ao receber. Tente novamente ou abra o Sistema."
              : "Também disponível na obra e em Sistema → Pactos divinos."}
          </p>
        </>
      )}
    </aside>
  );
}

export function DivinePacts({ uid, work }: { uid: string; work?: string }) {
  const q = useQuery({
    queryKey: ["system-pacts", uid, work ?? "journal"],
    queryFn: () => pacts(work),
    staleTime: 60000,
    retry: false,
  });
  const claim = useClaim(uid, work);
  const [selected, show] = useState<number | null>(null);
  if (!q.data)
    return work ? null : q.isError ? (
      <p role="alert">
        Não foi possível consultar os pactos.{" "}
        <button className="underline" onClick={() => void q.refetch()}>
          Tentar novamente
        </button>
      </p>
    ) : (
      <p role="status">Consultando pactos…</p>
    );
  const list = q.data;
  const initial = list.find((p) => p.arts.some(pending)) ?? list[0]!;
  const current = selected ?? (work && !initial.arts.some(pending) ? -1 : initial.id);
  return (
    <section
      aria-label={work ? "Pacto da obra" : "Pactos divinos"}
      className="my-4 min-w-0 space-y-3"
    >
      {!work && (
        <div className="space-y-2 text-sm">
          <h2 className="text-xl font-bold">Pactos divinos</h2>
          <p>
            Aion acompanha suas missões. Cada obra tem um dos outros seis deuses. Complete cada
            desafio em uma única obra. Vale o melhor resultado entre as obras do mesmo deus.
          </p>
          <p className="text-muted-foreground">
            Cada habilidade é única por deus. Receba as quatro para liberar a classe. Os dias seguem
            o horário de Brasília.
          </p>
          <Link
            to="/rpg"
            hash="personagem"
            className="inline-flex min-h-11 items-center font-semibold text-primary"
          >
            Abrir personagem no RPG →
          </Link>
        </div>
      )}
      {list.map((p) => {
        const god = gods[p.id]!,
          count = p.arts.filter(pending).length,
          open = current === p.id;
        const earned = p.arts.filter((a) => a.level).length;
        const active = claim.variables?.patron === p.id;
        return (
          <div key={p.id} className="pact-panel" style={theme(p.id)}>
            <button
              type="button"
              className="pact-header"
              aria-expanded={open}
              onClick={() => show(open ? -1 : p.id)}
            >
              <Seal id={p.id} />
              <span className="min-w-0 flex-1">
                <small>
                  {work ? "PACTO DA OBRA" : "PACTO"} · {earned}/4
                </small>
                <strong className="block">
                  {god.name} · {god.title}
                </strong>
                {count > 0 && (
                  <span className="pact-ready">
                    <Gift size={14} />
                    {count === 1 ? "1 presente disponível" : count + " presentes disponíveis"}
                  </span>
                )}
                {p.complete && (
                  <span className="pact-ready">
                    <Crown size={14} />
                    {p.mantle}
                  </span>
                )}
              </span>
              <ChevronDown size={18} className={open ? "rotate-180" : ""} />
            </button>
            {open && (
              <div className="px-4 pb-4">
                {work && count > 0 && (
                  <p>
                    <b>{god.name}</b> viu você lendo esta obra e deixou um presente.
                  </p>
                )}
                <p className="italic">“{god.line}”</p>
                <p>
                  <Crown size={15} className="mr-1 inline" />
                  {p.complete
                    ? "Classe liberada"
                    : "Receba as quatro habilidades para liberar"} · <b>{p.mantle}</b>
                </p>
                {work && (
                  <p>
                    Progresso nesta obra. As habilidades já recebidas valem para todas as obras de{" "}
                    {god.name}.
                  </p>
                )}
                {p.arts.map((a) => (
                  <div key={a.slot} className="pact-skill">
                    <div className="min-w-0 flex-1">
                      <small>
                        {kinds[a.kind]} · {rarities[a.rarity]}
                      </small>
                      <strong className="block">{a.label}</strong>
                      <div className="text-xs text-slate-300">
                        {Math.min(a.current, a.goal)}/{a.goal}{" "}
                        {p.id === 0 ? "missões concluídas" : goals[a.slot]}
                      </div>
                      {!a.level && (
                        <progress
                          aria-label={a.label}
                          max={a.goal}
                          value={Math.min(a.current, a.goal)}
                        />
                      )}
                    </div>
                    {a.level > 0 ? (
                      <span className="pact-ready">
                        <Check size={16} />
                        Nv. {a.level}
                      </span>
                    ) : (
                      pending(a) && (
                        <button
                          type="button"
                          className="pact-take"
                          aria-label={"Receber " + a.label}
                          disabled={claim.isPending}
                          onClick={() => {
                            show(p.id);
                            claim.mutate({ patron: p.id, slot: a.slot });
                          }}
                        >
                          {claim.isPending && active && claim.variables?.slot === a.slot
                            ? "Recebendo…"
                            : "Receber"}
                        </button>
                      )
                    )}
                  </div>
                ))}
                {active && claim.isError && (
                  <p role="alert">Falha ao receber. Verifique a conexão e tente novamente.</p>
                )}
                {active && claim.isSuccess && (
                  <p role="status">
                    Habilidade salva no Códice. {p.complete && "Classe liberada · " + p.mantle}
                  </p>
                )}
                {work && (
                  <Link
                    to="/conquistas"
                    hash="pactos"
                    className="inline-flex min-h-11 items-center text-sm font-semibold"
                  >
                    Ver todos os pactos →
                  </Link>
                )}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
