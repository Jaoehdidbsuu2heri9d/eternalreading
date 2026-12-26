import { ClassMastery } from "./ClassMastery";
import { useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { paths, readingPaths, awakening } from "@/lib/awakenings";
import { LockKeyhole, RotateCcw, ChevronRight } from "lucide-react";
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
type Props = { total?: number | undefined; userId: string; notice?: string; close?: () => void };
export function EternalSystem({ userId, notice, close, total }: Props) {
  const qc = useQueryClient();
  const key = ["eternal-system", userId];
  const { mode, reducedMotion } = usePerformance();
  const [group, setGroup] = useState("Todas");
  const [selected, pick] = useState(notice);
  const [replay, setReplay] = useState(0);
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
      void qc.invalidateQueries({ queryKey: ["class-badges"] });
      void qc.invalidateQueries({ queryKey: ["class-progress", userId] });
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
  const next = readingPaths.find((p) => !rows.some((r) => r.code === p.code));
  const filtered = paths.filter((p) => {
    if (group === "Disponíveis") return rows.some((r) => r.code === p.code && !r.accepted);
    if (group === "Adquiridas") return rows.some((r) => r.code === p.code && r.accepted);
    return group === "Todas" || p.group === group;
  });
  const pending = rows.filter((r) => !r.accepted).length;
  const remaining = next && total != null ? next.goal - total : undefined;
  const active = current ?? next ?? paths[0]!;
  const motion = !reducedMotion && mode !== "light";
  return (
    <>
      {!notice && (
        <details className="es-log mb-5" style={{ "--es": active.tone } as CSSProperties}>
          <summary className="flex flex-wrap cursor-pointer items-center gap-3 p-4">
            <active.Icon size={28} className="shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="es-label">Eternal System</span>
              <strong className="block text-sm text-white">
                {current?.name ?? "Classes ocultas"}
              </strong>
            </span>
            {query.isSuccess && (
              <span className="es-track">
                {pending > 0 && (
                  <span className="es-pending">
                    {pending === 1
                      ? "1 despertar disponível"
                      : pending + " despertares disponíveis"}
                  </span>
                )}
                {next && remaining !== undefined ? (
                  <>
                    <span className="flex flex-wrap justify-between gap-1">
                      <span>Próximo rank · {next.rank}</span>
                      <span>
                        {total} / {next.goal} capítulos
                      </span>
                    </span>
                    <span
                      className="es-meter"
                      role="progressbar"
                      aria-label={"Progresso para o rank " + next.rank}
                      aria-valuenow={Math.min(total!, next.goal)}
                      aria-valuemin={0}
                      aria-valuemax={next.goal}
                    >
                      <span style={{ width: Math.min(100, (total! / next.goal) * 100) + "%" }} />
                    </span>
                    <span className="text-slate-300">
                      {remaining > 1
                        ? "Faltam " + remaining + " capítulos"
                        : remaining === 1
                          ? "Falta 1 capítulo"
                          : "Meta atingida · Aguardando confirmação"}
                    </span>
                  </>
                ) : (
                  !next && <span>Rank S · Trilha de capítulos completa</span>
                )}
              </span>
            )}
            <span className="text-xs">
              {rows.filter((r) => r.accepted).length}/{paths.length}
            </span>
            <ChevronRight size={17} />
          </summary>
          <div className="px-4 pb-4">
            {current ? (
              <ClassMastery key={current.code} userId={userId} code={current.code} />
            ) : (
              <p className="mb-3 text-xs leading-relaxed text-slate-300">
                Equipe uma classe para ativar sua missão e seus bônus. Ela ficará visível no perfil,
                no ranking e nos comentários.
              </p>
            )}
            {query.isError ? (
              <button onClick={() => void query.refetch()}>
                Sistema indisponível · Tentar novamente
              </button>
            ) : query.isPending ? (
              "Consultando o Sistema…"
            ) : (
              <>
                <label className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>
                    Classes · {filtered.length} de {paths.length}
                  </span>
                  <select
                    aria-label="Filtrar classes"
                    className="min-h-11 rounded border border-white/25 bg-slate-950 px-3 text-white"
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                  >
                    {[
                      "Todas",
                      "Disponíveis",
                      "Adquiridas",
                      ...new Set(paths.map((p) => p.group)),
                    ].map((label) => (
                      <option key={label}>{label}</option>
                    ))}
                  </select>
                </label>
                {!filtered.length && (
                  <p className="py-3 text-sm text-slate-300">
                    {group === "Disponíveis"
                      ? "Nenhuma classe aguardando despertar."
                      : "Você ainda não aceitou um despertar."}
                  </p>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  {filtered.map((p) => {
                    const status = rows.find((r) => r.code === p.code);
                    return (
                      <button
                        type="button"
                        key={p.code}
                        className="es-item"
                        data-state={
                          status?.equipped
                            ? "active"
                            : status?.accepted
                              ? "owned"
                              : status
                                ? "ready"
                                : "locked"
                        }
                        style={{ "--es": p.tone } as CSSProperties}
                        disabled={!status}
                        onClick={() => pick(p.code)}
                      >
                        <span className="es-grade">{p.rank}</span>
                        <span className="flex-1">
                          <span className="es-label">{p.group}</span>
                          <strong className="block">{status ? p.name : "Classe oculta"}</strong>
                          <span className="text-xs text-slate-300">
                            {p.condition}
                            {status &&
                              (status.equipped
                                ? " · Ativa"
                                : status.accepted
                                  ? " · Equipar"
                                  : " · Despertar")}
                          </span>
                        </span>
                        {status ? <p.Icon size={20} /> : <LockKeyhole size={15} />}
                      </button>
                    );
                  })}
                </div>
              </>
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
            <div className="es-sigil" key={String(done) + ":" + replay} aria-hidden>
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
              <svg
                className="es-wings"
                viewBox="0 0 400 200"
                fill="currentColor"
                stroke="currentColor"
              >
                {[false, true].map((mirror) => (
                  <g
                    key={String(mirror)}
                    transform={mirror ? "translate(400 0) scale(-1 1)" : undefined}
                  >
                    {Array.from(
                      { length: readingPaths.findIndex((p) => p.rank === choice.rank) + 1 },
                      (_, i) => (
                        <path
                          key={i}
                          transform={"rotate(" + -i * 12 + " 115 100)"}
                          fillOpacity={0.13 + i * 0.085}
                          d="M113 96 Q62 80 9 25 L31 62 65 81 41 75 Q74 101 113 101 L90 94 Z"
                        />
                      ),
                    )}
                  </g>
                ))}
              </svg>
              <choice.Icon size={52} strokeWidth={1.45} />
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
            <p className="text-xs">Condição cumprida · {choice.condition}</p>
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
            {row?.accepted && motion && (
              <button type="button" className="es-replay" onClick={() => setReplay((n) => n + 1)}>
                <RotateCcw size={14} /> Rever animação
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
