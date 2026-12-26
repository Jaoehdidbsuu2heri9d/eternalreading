import { useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { paths, awakening } from "@/lib/awakenings";
import { LockKeyhole, Check, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePerformance } from "@/components/PerformanceProvider";
import { supabase } from "@/integrations/supabase/client";
import "./eternal-system.css";

async function system(code?: string) {
  const { data, error } = await supabase.rpc(
    "eternal_system",
    code === undefined ? {} : { p_activate: code },
  );
  if (error) throw error;
  return data ?? [];
}
type Props = { userId: string; notice?: string; close?: () => void };
export function EternalSystem({ userId, notice, close }: Props) {
  const qc = useQueryClient();
  const key = ["eternal-system", userId];
  const { mode, reducedMotion } = usePerformance();
  const [selected, pick] = useState(notice);
  const query = useQuery({
    queryKey: key,
    queryFn: () => system(),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const save = useMutation({
    mutationFn: (code: string) => system(code),
    onSuccess: (data) => {
      qc.setQueryData(key, data);
      if (!data.some((r) => r.equipped)) dismiss();
    },
  });
  const rows = query.data ?? [];
  const current = awakening(rows.find((r) => r.equipped)?.code ?? "");
  const choice = awakening(selected ?? "");
  const row = rows.find((r) => r.code === selected);
  const done = save.isSuccess && !!row?.equipped;
  const dismiss = () => {
    pick(undefined);
    save.reset();
    close?.();
  };
  const active = current ?? paths[0]!;
  const motion = !reducedMotion && mode !== "light";
  return (
    <>
      {!notice && (
        <details className="es-log mb-5" style={{ "--es": active.tone } as CSSProperties}>
          <summary className="flex cursor-pointer items-center gap-3 p-4">
            <active.Icon size={28} className="shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="es-label">Eternal System</span>
              <strong className="block text-sm text-white">
                {current?.name ?? "Despertares de leitura"}
              </strong>
            </span>
            <span className="text-xs">
              {rows.filter((r) => r.accepted).length}/{paths.length}
            </span>
            <ChevronRight size={17} />
          </summary>
          <div className="px-4 pb-4">
            <p className="mb-3 text-xs leading-relaxed text-slate-300">
              Aceite uma classe oculta para exibi-la no seu salão. Sua classe de combate e suas
              habilidades continuam iguais.
            </p>
            {query.isError ? (
              <button onClick={() => void query.refetch()}>
                Sistema indisponível · Tentar novamente
              </button>
            ) : query.isPending ? (
              "Consultando o Sistema…"
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {paths.map((p) => {
                  const status = rows.find((r) => r.code === p.code);
                  return (
                    <button
                      type="button"
                      key={p.code}
                      className="es-item"
                      style={{ "--es": p.tone } as CSSProperties}
                      disabled={!status}
                      onClick={() => pick(p.code)}
                    >
                      {status ? <p.Icon size={20} /> : <LockKeyhole size={17} />}
                      <span className="flex-1">
                        <strong className="block">
                          {status ? p.name : "Classe oculta · " + p.rank}
                        </strong>
                        <span className="text-xs text-slate-300">
                          {p.goal === 1 ? "1 capítulo" : p.goal + " capítulos"}
                          {status &&
                            (status.equipped
                              ? " · Ativa"
                              : status.accepted
                                ? " · Equipar"
                                : " · Despertar")}
                        </span>
                      </span>
                      {status && <ChevronRight size={16} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </details>
      )}
      {choice && (
        <Dialog
          open
          onOpenChange={(v) => {
            if (!v) dismiss();
          }}
        >
          <DialogContent
            className="es-window"
            style={{ "--es": choice.tone } as CSSProperties}
            data-motion={motion}
          >
            <div className="es-label">[ Notificação do Sistema ]</div>
            <div className="es-sigil" key={String(done)} aria-hidden>
              <svg viewBox="0 0 200 200" fill="none" stroke="currentColor">
                <circle cx="100" cy="100" r="89" strokeDasharray="1 6" strokeWidth="5" />
                <circle cx="100" cy="100" r="81" />
                <circle cx="100" cy="100" r="58" strokeDasharray="40 6" />
                {[0, 45, 90, 135].map((angle) => (
                  <path
                    key={angle}
                    transform={"rotate(" + angle + " 100 100)"}
                    d="M100 3 115 37 100 24 85 37Z M100 197 115 163 100 176 85 163Z M100 27 173 100 100 173 27 100Z"
                    strokeOpacity=".68"
                  />
                ))}
              </svg>
              {done ? <Check size={56} /> : <choice.Icon size={52} strokeWidth={1.45} />}
            </div>
            <div className="es-label" role="status">
              {done
                ? "Despertar concluído"
                : row?.equipped
                  ? "Classe ativa"
                  : row?.accepted
                    ? "Classe adquirida"
                    : "Classe oculta desbloqueada"}
            </div>
            <DialogTitle className="text-balance text-2xl font-black text-white sm:text-3xl">
              {choice.name}
            </DialogTitle>
            <div className="es-rank">
              ◆ Rank {choice.rank} · {choice.rarity} ◆
            </div>
            <DialogDescription className="text-pretty text-sm text-slate-200">
              {done ? "Sua classe oculta está ativa no Eternal RPG." : choice.line}
            </DialogDescription>
            <p className="text-xs">
              Condição cumprida ·{" "}
              {choice.goal === 1 ? "1 capítulo lido" : choice.goal + " capítulos lidos"}
            </p>
            {save.isError && (
              <p role="alert" className="text-sm text-red-200">
                Falha ao salvar. Tente novamente.
              </p>
            )}
            {query.isError || (!query.isFetching && !row) ? (
              <button className="es-accept" onClick={() => void query.refetch()}>
                Sincronizar novamente
              </button>
            ) : (
              <button
                type="button"
                className="es-accept"
                disabled={!row || save.isPending}
                onClick={() => (done ? dismiss() : save.mutate(row?.equipped ? "" : choice.code))}
              >
                {save.isPending
                  ? "Salvando…"
                  : done
                    ? "Continuar"
                    : !row
                      ? "Sincronizando…"
                      : row.equipped
                        ? "Desequipar classe"
                        : row.accepted
                          ? "Equipar classe"
                          : "Aceitar despertar"}
              </button>
            )}
            {!done && (
              <button
                type="button"
                className="min-h-10 text-xs text-slate-300 hover:text-white"
                onClick={dismiss}
              >
                {row?.accepted ? "Voltar" : "Depois · Ver em Conquistas"}
              </button>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
