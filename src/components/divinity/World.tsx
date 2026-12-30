import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Eye, Orbit, Sparkles } from "lucide-react";
import { LivingSignal } from "../living/Signal";
import { EncounterDialog } from "./EncounterDialog";
import { bosses, stories, divine, ranks, type Portal, type Signal, type Siege } from "./data";
import "./world.css";

function invasionWindow() {
  const hour = new Date().getUTCHours();
  return hour === 23 || hour === 0;
}
export function DivineWorld({ uid }: { uid: string }) {
  const [awake, wake] = useState(invasionWindow);
  useEffect(() => {
    const check = () => wake(invasionWindow());
    const timer = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  const q = useQuery({
    queryKey: ["divinity", uid, "world"],
    queryFn: () => divine<Siege>("world"),
    enabled: awake,
    refetchInterval: awake ? 60000 : false,
    retry: false,
  });
  const raid = q.data;
  if (!awake || !raid?.live || !raid.hp) return null;
  return (
    <Link className="dv-alert" to="/rpg" hash="invasao">
      <Eye size={18} aria-hidden /> Invasão · {bosses[raid.boss]} <span>{raid.hp} / 150</span>{" "}
    </Link>
  );
}

export function WorkPortal({ uid, work }: { uid: string; work: string }) {
  const qc = useQueryClient();
  const key = ["divinity", uid, "portal", work];
  const q = useQuery({
    queryKey: key,
    queryFn: () => divine<Portal>("work", 0, work),
    staleTime: 15000,
    retry: false,
  });
  const raid = useQuery<Siege>({ queryKey: ["divinity", uid, "world"], enabled: false });
  const take = useMutation({
    mutationFn: () => divine<Portal>("portal", 0, work),
    onSuccess: (data) => {
      qc.setQueryData(key, data);
      void qc.invalidateQueries({ queryKey: ["divinity", uid, "hub"] });
    },
    onError: () => void q.refetch(),
  });
  const p = q.data;
  if (!p?.tier) return null;
  const ready = p.progress >= p.goal && p.mine > 0;
  return (
    <section className="dv-portal" aria-label="Portal dimensional" data-tier={p.tier}>
      <div className="dv-door">
        <Orbit size={32} aria-hidden />
        <strong>{ranks[p.tier]}</strong>
      </div>
      <div className="min-w-0 flex-1">
        <strong>
          Portal {ranks[p.tier]} · {p.reward} {p.reward === 1 ? "fragmento" : "fragmentos"}
        </strong>
        <p>
          {p.tier === 4
            ? "Meta coletiva · leia pelo menos 1 capítulo"
            : p.tier === 5
              ? p.mine
                ? "Enigma · leia em três dias diferentes"
                : "Enigma · leia para revelar a condição"
              : "Capítulos novos nesta obra"}{" "}
          · até domingo
        </p>
        <div className="flex items-center gap-2">
          <progress
            aria-label="Progresso do portal"
            max={p.goal}
            value={Math.min(p.goal, p.progress)}
          />{" "}
          {p.progress}/{p.goal}
        </div>
        {invasionWindow() && raid.data?.live && raid.data.hp > 0 && (
          <span>◈ O invasor observa esta obra.</span>
        )}
        {p.claimed ? (
          <span role="status">✦ Tesouro recebido</span>
        ) : (
          ready && (
            <button type="button" disabled={take.isPending} onClick={() => take.mutate()}>
              Resgatar tesouro
            </button>
          )
        )}
        {take.isError && !p.claimed && <p role="alert">Confira a meta e tente novamente.</p>}
      </div>
    </section>
  );
}

export function DivineSignal({ signal: s }: { signal: Signal }) {
  const prior = s.encounter || s.choice || s.contract || s.damage || s.sealed || s.ready;
  if (!prior && !s.living) return null;
  return (
    <aside className="dv-signal">
      {s.living && <LivingSignal signal={s.living} />}
      {s.choice && s.encounter?.kind !== "choose" && stories[s.story - 1] && (
        <EncounterDialog key={s.story} index={s.story} />
      )}
      {prior ? <Link
        to="/rpg"
        hash={
          s.damage && !s.encounter && !s.choice && !s.contract && !s.ready && !s.sealed
            ? "invasao"
            : "divindades"
        }
      >
        <Sparkles size={16} aria-hidden /> Sistema ·{" "}
        {s.sealed
          ? "Arte proibida selada. Inicie a purificação"
          : s.encounter && (!s.choice || s.encounter.kind === "choose")
            ? "Ver encontro no RPG"
            : s.choice
              ? "Uma decisão aguarda você"
              : s.contract
                ? "Uma constelação ofereceu um contrato"
                : s.ready
                  ? "Ascensão disponível"
                  : "Invasão"}
        {s.damage > 0 && <span> · {s.damage} de dano ao invasor</span>} →
      </Link> : null}
    </aside>
  );
}
