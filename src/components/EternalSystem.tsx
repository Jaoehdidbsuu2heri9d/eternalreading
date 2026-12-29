import { ClassMastery } from "./ClassMastery";
import { useId, useState, type CSSProperties } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { paths, readingPaths, awakening } from "@/lib/awakenings";
import { LockKeyhole, RotateCcw, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePerformance } from "@/components/PerformanceProvider";
import { system, useAwakenings } from "@/lib/character-status";
import "./eternal-system.css";

type Props = { total?: number | undefined; userId: string; notice?: string; close?: () => void };
export function EternalSystem({ userId, notice, close, total }: Props) {
  const qc = useQueryClient();
  const key = ["eternal-system", userId];
  const { mode, reducedMotion, hidden, protectedMode } = usePerformance();
  const [group, setGroup] = useState("Todas");
  const [selected, pick] = useState(notice);
  const [replay, setReplay] = useState(0);
  const query = useAwakenings(userId);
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
  const motion = !reducedMotion && !hidden && !protectedMode;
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
            data-lite={mode === "light"}
            data-awake={done}
          >
            <div className="es-label es-transmission">[ Notificação do Sistema ]</div>
            <AwakeningSigil
              key={String(done) + ":" + replay}
              Icon={choice.Icon}
              wings={readingPaths.findIndex((p) => p.rank === choice.rank) + 1}
            />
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

export function AwakeningSigil({ Icon, wings }: { Icon: typeof LockKeyhole; wings: number }) {
  const id = useId();
  const feathers = [
    "M126 102 Q64 91 6 19 L27 68 70 92 49 72 96 100Z",
    "M120 104 53 85 13 67 38 98 83 108 64 96Z",
    "M123 106 60 111 22 103 50 122 86 121Z",
    "M124 108 85 124 41 130 66 139 95 130Z",
    "M123 110 91 137 64 146 83 148 106 133Z",
    "M127 109 107 137 87 156 110 146Z",
  ];
  return (
    <div className="es-sigil" aria-hidden>
      <svg viewBox="0 0 200 200" fill="none" stroke="currentColor">
        <defs>
          <linearGradient id={id + "-edge"} x1="0%" x2="75%" y1="0%" y2="100%">
            <stop stopColor="white" />
            <stop offset=".35" stopColor="currentColor" />
            <stop offset=".6" stopColor="currentColor" stopOpacity=".35" />
            <stop offset="1" stopColor="white" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="92" strokeDasharray="1 5.02" strokeWidth="5" opacity=".62" />
        <circle cx="100" cy="100" r="86" strokeWidth=".8" />
        <circle cx="100" cy="100" r="79" strokeDasharray="35 6.36" strokeWidth="2" />
        <circle cx="100" cy="100" r="61" fill="#09091d" />
        <circle cx="100" cy="100" r="54" strokeDasharray=".7 3.53" strokeWidth="3" />
        {[0, 30, 60, 90, 120, 150].map((angle) => (
          <g key={angle} transform={"rotate(" + angle + " 100 100)"}>
            <path
              d="M100 16 142 27 173 58 184 100 173 142 142 173 100 184 58 173 27 142 16 100 27 58 58 27Z"
              opacity=".09"
            />
            <path d="M100 18 171 141 29 141Z" strokeOpacity=".52" />
            <path fill="#121028" d="M100 5 106 21 100 31 94 21Z M100 195 106 179 100 169 94 179Z" />
            <path
              fill="currentColor"
              d="M100 10 102 21 100 25 98 21Z M100 190 102 179 100 175 98 179Z"
            />
          </g>
        ))}
        <path
          d="M100 37 155 69 155 131 100 163 45 131 45 69Z"
          stroke={"url(#" + id + "-edge)"}
          strokeWidth="2"
        />
      </svg>
      <svg className="es-wings" viewBox="0 0 400 200" fill="currentColor" stroke="currentColor">
        <defs>
          <linearGradient id={id + "-wing"} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#fff" />
            <stop offset=".22" stopColor="currentColor" />
            <stop offset=".6" stopColor="currentColor" stopOpacity=".22" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".8" />
          </linearGradient>
        </defs>
        {[false, true].map((mirror) => (
          <g key={String(mirror)} transform={mirror ? "translate(400 0) scale(-1 1)" : undefined}>
            {feathers.slice(0, Math.max(1, wings)).map((d, i) => (
              <path key={i} d={d} fill={"url(#" + id + "-wing)"} strokeWidth="1.1" />
            ))}
            <polygon points="100,104 120,94 129,104 120,114" fill="#171431" />
            <polygon points="110,104 120,99 124,104 120,109" fill="white" />
          </g>
        ))}
        <g className="es-embers" fill="white">
          {[
            [23, 139],
            [62, 53],
            [97, 71],
            [120, 166],
            [144, 23],
            [256, 26],
            [319, 61],
            [355, 45],
            [288, 153],
            [363, 134],
          ].map(([x, y], i) => (
            <path
              key={i}
              transform={"translate(" + x + " " + y + ") scale(" + (i % 3 === 0 ? 1 : 0.55) + ")"}
              d="M0 -7 1 -1 6 0 1 1 0 7 -1 1 -6 0 -1 -1Z"
            />
          ))}
        </g>
      </svg>
      <Icon className="es-mark" size={52} strokeWidth={1.5} />
    </div>
  );
}
