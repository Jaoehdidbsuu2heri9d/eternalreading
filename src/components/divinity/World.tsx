import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Eye, Orbit, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogTrigger,
  DialogTitle,
  DialogContent,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import {
  bosses,
  choices,
  stories,
  divine,
  ranks,
  type Portal,
  type Signal,
  type Siege,
} from "./data";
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
  if (!s.choice && !s.contract && !s.damage && !s.sealed && !s.ready) return null;
  return (
    <aside className="dv-signal">
      {s.choice && stories[s.story - 1] && <ReadingChoice key={s.story} index={s.story} />}
      <Link
        to="/rpg"
        hash={
          s.damage && !s.choice && !s.contract && !s.ready && !s.sealed ? "invasao" : "divindades"
        }
      >
        <Sparkles size={16} aria-hidden /> Sistema ·{" "}
        {s.sealed
          ? "Arte proibida selada. Inicie a purificação"
          : s.choice
            ? "Uma decisão aguarda você"
            : s.contract
              ? "Uma constelação ofereceu um contrato"
              : s.ready
                ? "Ascensão disponível"
                : "Invasão"}
        {s.damage > 0 && <span> · {s.damage} de dano ao invasor</span>} →
      </Link>
    </aside>
  );
}

function ReadingChoice({ index }: { index: number }) {
  const qc = useQueryClient();
  const [pick, setPick] = useState(0);
  const story = stories[index - 1]!;
  const save = useMutation({
    mutationFn: () => divine("choose", index * 10 + pick),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["divinity"] });
      void qc.invalidateQueries({ queryKey: ["divine-marks"] });
    },
    retry: false,
  });
  return (
    <Dialog>
      <DialogTrigger className="min-h-11 rounded-xl border border-amber-300/30 px-3 text-sm font-bold text-amber-200">
        {save.isSuccess ? "Ver decisão" : "Escolher destino"}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-2xl border-amber-200/30 bg-[#120f20] text-stone-100">
        <DialogTitle>{story[1]}</DialogTitle>
        <DialogDescription className="text-stone-300">
          {save.isSuccess
            ? "Gravado no grimório"
            : "Escolha permanente. Você também pode decidir mais tarde no RPG."}
        </DialogDescription>
        {save.isSuccess ? (
          <strong>{story[pick + 1]}</strong>
        ) : (
          <>
            {choices.map((hint, i) => (
              <button
                type="button"
                key={hint}
                disabled={save.isPending}
                aria-pressed={pick === i + 1}
                className="min-h-11 rounded-xl border border-white/20 p-3 text-left aria-pressed:border-amber-300 aria-pressed:bg-amber-300/10"
                onClick={() => setPick(i + 1)}
              >
                {story[i + 2]}
                <span className="block text-xs text-amber-100">{hint}</span>
              </button>
            ))}
            {save.isError && (
              <p role="alert">Confira o grimório. A decisão pode já ter sido registrada.</p>
            )}
            <button
              type="button"
              className="min-h-11 rounded-xl bg-amber-200 font-bold text-slate-950 disabled:opacity-50"
              disabled={!pick || save.isPending}
              onClick={() => save.mutate()}
            >
              Confirmar escolha
            </button>
          </>
        )}
        <DialogClose className="min-h-11">Continuar lendo</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
