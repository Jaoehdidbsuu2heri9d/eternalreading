import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Gift } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Encounter } from "../EternalAnomaly";
import { Boss, phaseOf } from "./Boss";
import "./supreme.css";

export function SupremeReveal({
  event,
  uid,
  queryKey,
}: {
  event: Encounter;
  uid: string;
  queryKey: string[];
}) {
  const qc = useQueryClient();
  const [stage, setStage] = useState<"waiting" | "closed" | "reward" | "revealed">("waiting");
  const revealed = stage === "revealed";
  const close = () => setStage("closed");
  const summon = useMutation({
    retry: false,
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("awaken_supreme");
      if (error) throw error;
      const result = data as unknown as Encounter;
      if (!result?.supreme || result.state !== "active") throw new Error("Confronto indisponível");
      return result;
    },
    onSuccess: async (result) => {
      await qc.cancelQueries({ queryKey });
      qc.setQueryData(queryKey, result);
      setStage("revealed");
      for (const name of ["wallet", "coin-history", "rupture-board"])
        void qc.invalidateQueries({ queryKey: [name, uid] });
    },
    onError: () => void qc.invalidateQueries({ queryKey }),
  });

  useEffect(() => {
    if (!event.summon) return;
    const storage = "supreme-offer:" + uid;
    function show() {
      if (document.hidden || document.querySelector('[role="dialog"],[role="alertdialog"]')) return;
      window.clearInterval(timer);
      try {
        if (sessionStorage.getItem(storage)) return setStage("closed");
        sessionStorage.setItem(storage, "seen");
      } catch {
        // The server still remembers a successful reveal in private browsing.
      }
      setStage("reward");
    }
    const timer = window.setInterval(show, 1000);
    return () => window.clearInterval(timer);
  }, [uid, event.summon]);

  if (stage === "waiting" || (stage === "closed" && !event.summon)) return null;
  return (
    <>
      {stage === "closed" && (
        <button
          type="button"
          className="rift-notice supreme-reminder"
          onClick={() => setStage("reward")}
        >
          <Gift size={18} /> Recompensas da batalha final
        </button>
      )}
      <Dialog
        open={stage !== "closed"}
        onOpenChange={(open) => {
          if (!open && !summon.isPending) close();
        }}
      >
        <DialogContent className="supreme-card" data-breach={revealed}>
          <div key={stage} className="supreme-scene" aria-live="polite">
            <p className="supreme-code">
              {revealed ? "[ ERRO NO SISTEMA ]" : "[ AVISO DO SISTEMA ]"}
            </p>
            {revealed ? (
              <Boss name={event.boss} phase={phaseOf(event.hp, event.maximum, event.boss)} />
            ) : (
              <div className="supreme-seal">
                <Gift size={44} strokeWidth={1.4} />
              </div>
            )}
            <DialogTitle className="supreme-title">
              {revealed
                ? "A entidade divina devorou os sistemas da Eternal."
                : "Resgate as recompensas da batalha final"}
            </DialogTitle>
            <DialogDescription className="supreme-description">
              {revealed
                ? "O boss supremo apareceu!"
                : "O Devorador de Eras caiu. Uma mensagem selada aguarda você."}
            </DialogDescription>
            {revealed ? (
              <>
                <div className="supreme-stats">
                  <strong>{event.boss}</strong>
                  <span>
                    {event.hp < event.maximum && event.hp.toLocaleString("pt-BR") + " / "}
                    {event.maximum.toLocaleString("pt-BR")} PV · Sem prazo
                  </span>
                </div>
                <p>
                  Cada capítulo novo validado causa dano. Na vitória, cada participante pode
                  resgatar <b>20 EC</b>.
                </p>
                <Link className="supreme-action" to="/explorar" onClick={close}>
                  Começar a ler
                </Link>
                <Link className="supreme-later" to="/rpg" hash="anomalia" onClick={close}>
                  Ver batalha no RPG
                </Link>
              </>
            ) : (
              <>
                {summon.isError && (
                  <p role="alert">Não foi possível abrir a mensagem. Tente novamente.</p>
                )}
                <button
                  className="supreme-action"
                  disabled={summon.isPending}
                  onClick={() => summon.mutate()}
                >
                  {summon.isPending ? "Abrindo…" : "Resgatar recompensas"}
                </button>
                <button className="supreme-later" disabled={summon.isPending} onClick={close}>
                  Ver depois
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
