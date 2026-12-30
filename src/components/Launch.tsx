import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Crown, Gift, LockKeyhole, Megaphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { equipPieces, refreshCosmetics } from "@/lib/cosmetic-collections";
import type { CosmeticRow } from "@/lib/cosmetics";
import { firstDawn } from "@/lib/era";
import { usePerformance } from "./PerformanceProvider";
import { DawnFrame } from "./cosmetics/DawnFrame";
import "./launch.css";

type State = {
  day: number;
  paused?: boolean;
  seconds?: number;
  number?: number;
  reads: number;
  claimed: string[];
  amount?: number;
};
const daily = [2, 3, 4, 5, 6, 7, 10];
const goals = [
  [100, 5],
  [500, 10],
  [1000, 15],
] as const;
async function launch(action = "view"): Promise<State> {
  const { data, error } = await (supabase as SupabaseClient).rpc("eternal_launch", { action });
  if (error || typeof data?.day !== "number") throw new Error("Evento indisponível.");
  return data;
}
function Countdown({ until, refresh }: { until: number; refresh: () => unknown }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => {
      tick(Date.now());
      if (Date.now() >= until) {
        clearInterval(timer);
        void refresh();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [until, refresh]);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return (
    <strong className="tabular-nums">
      {Math.floor(left / 86400)}d{" "}
      {[Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":")}
    </strong>
  );
}
export default function Launch({ uid, home }: { uid: string; home: boolean }) {
  const client = useQueryClient();
  const key = ["eternal-launch", uid];
  const query = useQuery({
    queryKey: key,
    queryFn: () => launch(),
    retry: 1,
    staleTime: 60000,
    refetchInterval: (q) =>
      !q.state.data || q.state.data.paused || q.state.data.day > 7
        ? false
        : home && q.state.data.day > 0
          ? 60000
          : 300000,
  });
  const data = query.data;
  const active = !!data && !data.paused && data.day > 0 && data.day <= 7;
  const [panel, show] = useState<"intro" | "rewards" | null>(null);
  const [message, say] = useState("");
  const { mode, hidden, reducedMotion, frameMotion } = usePerformance();
  const motion = !hidden && !reducedMotion && mode !== "light" && frameMotion !== "off";
  useEffect(() => {
    if (!active || hidden) return;
    const seen = "dawn-intro:" + uid;
    try {
      if (localStorage.getItem(seen)) return;
    } catch {
      return;
    }
    // Wait for the anniversary dialog to close before presenting the launch.
    const timer = setInterval(() => {
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return;
      clearInterval(timer);
      try {
        localStorage.setItem(seen, "1");
      } catch {
        return;
      }
      show("intro");
    }, 800);
    return () => clearInterval(timer);
  }, [uid, active, hidden]);
  useEffect(() => {
    if (panel !== "intro") return;
    const timer = setTimeout(() => show(null), motion ? 7500 : 12000);
    return () => clearTimeout(timer);
  }, [panel, motion]);
  const claim = useMutation({
    mutationFn: async (id: string) => {
      if (id !== "equip") return launch(id);
      const { data: parts, error } = await supabase
        .from("cosmetics")
        .select("*")
        .eq("collection_slug", "first-dawn")
        .eq("active", true);
      if (error || parts?.length !== 8) throw new Error("Coleção indisponível.");
      await equipPieces(uid, parts as CosmeticRow[]);
      return null;
    },
    onMutate: () => say(""),
    onSuccess: async (result) => {
      if (!result) {
        say("Conjunto equipado!");
        await refreshCosmetics(client);
        return;
      }
      await client.cancelQueries({ queryKey: key });
      client.setQueryData(key, result);
      say("Você recebeu " + result.amount + " Eternal Coins!");
      for (const name of ["wallet", "coin-history"])
        void client.invalidateQueries({ queryKey: [name, uid] });
    },
    onError: (_, action) => {
      say(
        action === "equip"
          ? "Não foi possível equipar o conjunto. Confira seu inventário."
          : "Não conseguimos confirmar. Confira o saldo e tente novamente.",
      );
      void query.refetch();
    },
  });
  if (data?.paused) {
    if (!home) return null;
    return (
      <aside
        aria-label="Aviso de lançamento"
        className="mx-auto my-4 flex w-[calc(100%-2rem)] max-w-6xl gap-3 rounded-2xl border border-amber-300/30 bg-[#171226] p-4 sm:px-6"
      >
        <Megaphone aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-300" />
        <div>
          <h2 className="font-bold text-amber-100">Lançamento da Eternal em {firstDawn.opening}</h2>
          <p className="mt-1 text-sm leading-relaxed text-violet-100">
            A beta continua aberta e seu progresso será mantido. O Primeiro Alvorecer terá sete dias
            de baús, missões e recompensas.
          </p>
        </div>
      </aside>
    );
  }
  if (!data || data.day > 7) return null;
  const number = data.number ? "#" + String(data.number).padStart(4, "0") : "";
  function reward(id: string, label: string, amount: number, locked = false) {
    const claimed = data?.claimed?.includes(id);
    return (
      <button
        key={id}
        className="dawn-prize"
        disabled={claimed || locked || claim.isPending}
        onClick={() => claim.mutate(id)}
      >
        {locked ? <LockKeyhole size={16} /> : <Gift size={16} />}
        <span>{label}</span>
        <b>
          {claimed
            ? "Recebido"
            : claim.isPending && claim.variables === id
              ? "Abrindo…"
              : "+" + amount + " EC"}
        </b>
      </button>
    );
  }
  return (
    <>
      {active && <span className="dawn-season" hidden />}
      {home && (
        <button className="dawn-ribbon" onClick={() => show("rewards")}>
          <span>
            <small>ETERNAL READING / 1.0</small>
            <strong>{active ? "Primeiro Alvorecer" : "Lançamento da Eternal"}</strong>
            {!active && (
              <time className="mt-1 block" dateTime="2027-01-04T00:00:00-03:00">
                {firstDawn.opening}
              </time>
            )}
          </span>
          <span>
            {active ? (
              <>
                <small>{number ? "FUNDADOR " + number : "DIA " + data.day + " / 7"}</small>Ver
                recompensas →
              </>
            ) : (
              <>
                <small>FALTAM</small>
                <Countdown
                  until={query.dataUpdatedAt + (data.seconds ?? 0) * 1000}
                  refresh={query.refetch}
                />
              </>
            )}
          </span>
        </button>
      )}
      <Dialog
        open={!!panel}
        onOpenChange={(v) => {
          if (!v) show(null);
        }}
      >
        <DialogContent className="dawn-panel" data-intro={panel === "intro" && motion}>
          <div className="dawn-sky">
            <div className="dawn-seal">
              <Crown aria-hidden size={40} />
              <DawnFrame active={motion} />
            </div>
          </div>
          <div className="px-5 pb-6 text-center">
            <small>ETERNAL READING / {active ? "VERSÃO 1.0" : "BETA"}</small>
            <DialogTitle className="mt-1 font-serif text-3xl text-amber-100">
              {panel === "intro" ? "Uma nova era começa agora." : "Primeiro Alvorecer"}
            </DialogTitle>
            <DialogDescription className="my-3 text-sm text-violet-100">
              {!active
                ? `A Eternal 1.0 chega em ${firstDawn.opening}. Seu progresso continua. De 4 a 10 de janeiro, abra baús e complete missões. Quem se cadastrou até 30/12/2026 recebe as oito peças de fundador, com a moldura numerada por ordem de cadastro.`
                : number
                  ? "Fundador " +
                    number +
                    " · As oito peças já estão no seu inventário. Obrigado por escrever o começo dessa história."
                  : "Durante a semana de lançamento, abra seu baú e leia com a comunidade para liberar mais recompensas."}
            </DialogDescription>
            {panel === "intro" && (
              <p className="mb-4 text-sm text-amber-100">
                Os registros da beta foram eternizados. Bem-vindos à Eternal Reading 1.0.
              </p>
            )}
            {panel !== "intro" && (
              <Link
                to="/atividade"
                hash="legado"
                onClick={() => show(null)}
                className="inline-flex min-h-11 items-center text-amber-200 font-bold"
              >
                {active ? "Meu legado, mural e missões →" : "Ver o legado da beta →"}
              </Link>
            )}
            {panel === "intro" ? (
              <button className="dawn-action" onClick={() => show("rewards")}>
                Entrar na celebração
              </button>
            ) : !active ? (
              <p className="text-sm text-amber-200">
                Moldura alada · Brasão da Beta · Primeira Geração · Capa · Aura · Borda · Fundo ·
                Tema
              </p>
            ) : (
              <>
                {number && (
                  <button
                    className="dawn-action"
                    disabled={claim.isPending}
                    onClick={() => claim.mutate("equip")}
                  >
                    Equipar as oito peças
                  </button>
                )}
                <div className="dawn-receipt" role="status">
                  {message}
                </div>
                {number && reward("beta", "Baú de despedida da beta", 30)}
                {reward("launch", "Baú de lançamento", 20)}
                <h3>Dia {data.day} de 7 · Renova à meia-noite de Brasília</h3>
                <div className="dawn-days">
                  {daily.map((n, i) => (
                    <span key={n} aria-current={data.day === i + 1 ? "date" : undefined}>
                      {data.claimed.includes("day-" + (i + 1)) ? "✓" : "+" + n}
                    </span>
                  ))}
                </div>
                {reward("day-" + data.day, "Presente de hoje", daily[data.day - 1]!)}
                <h3>Leituras da comunidade · {data.reads} / 1.000</h3>
                <progress className="w-full accent-amber-300" value={data.reads} max="1000" />
                {goals.map(([goal, amount]) =>
                  reward("goal-" + goal, goal + " capítulos", amount, data.reads < goal),
                )}
                <p className="mt-3 text-xs text-violet-200">
                  Resgates até {firstDawn.closing}. Cada capítulo registrado aproxima todos da
                  próxima meta.
                </p>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
