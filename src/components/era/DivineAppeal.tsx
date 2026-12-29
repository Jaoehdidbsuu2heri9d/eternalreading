import { useMutation } from "@tanstack/react-query";
import { Flame, Sparkles } from "lucide-react";
import { eternalSupabase } from "@/lib/eternal-database";

export function DivineAppeal({
  encounter,
  turn,
  loss,
}: {
  encounter: number;
  turn: number;
  loss: number;
}) {
  const prayer = useMutation({
    retry: false,
    mutationFn: async () => {
      const { data, error } = await eternalSupabase.rpc("ask_divine_aid", {
        p_encounter: encounter,
        p_hit: turn,
      });
      if (error) throw error;
      return data;
    },
  });
  const blessed = !!prayer.data;
  const Icon = blessed ? Sparkles : Flame;
  return (
    <section
      aria-label="Penalidade divina"
      className={
        "motion-safe:animate-in motion-safe:fade-in mt-3 border-l-2 px-3 py-2 " +
        (blessed
          ? "border-amber-300 bg-amber-300/10 text-amber-200"
          : "border-rose-400 bg-rose-400/10 text-rose-200")
      }
    >
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
        <Icon size={16} aria-hidden className="shrink-0" /> Aviso do Sistema
      </div>
      <div role="status" className="mt-1 text-sm leading-relaxed">
        {prayer.isSuccess ? (
          blessed ? (
            <>
              <b>Prece atendida</b>
              <div>
                Os deuses do Eterno devolverão +{prayer.data} de dano no próximo golpe deste
                confronto.
              </div>
            </>
          ) : (
            "O confronto terminou ou você já atacou de novo."
          )
        ) : (
          <>
            <b>Penalidade divina · Selo do Devorador</b>
            <div>
              O Devorador recebeu seu golpe, mas o selo drenou {loss} de força. Peça ajuda antes do
              próximo ataque para recuperá-la.
            </div>
          </>
        )}
      </div>
      {prayer.isError && (
        <div role="alert" className="text-sm">
          A prece não chegou. Tente de novo.
        </div>
      )}
      {!prayer.isSuccess && (
        <button
          type="button"
          disabled={prayer.isPending}
          onClick={() => prayer.mutate()}
          className="mt-2 min-h-11 w-full rounded-lg border border-amber-200/40 bg-amber-200/10 px-2 py-2 text-sm font-bold text-amber-100 hover:bg-amber-200/20 disabled:opacity-60"
        >
          {prayer.isPending ? "Enviando prece…" : "Pedir ajuda aos deuses"}
        </button>
      )}
    </section>
  );
}
