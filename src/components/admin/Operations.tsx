import { publishedBuild } from "@/lib/silent-update";
import { era } from "@/lib/era";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
const faults = {
  blank: "Conteúdo vazio por 10 s",
  gpu: "Contexto gráfico perdido",
  stall: "Travamento prolongado",
  discard: "Aba descartada pelo navegador",
  script: "Erro de execução",
  promise: "Falha assíncrona",
  image: "Imagem não carregou",
  sync: "Sincronização",
};
type Metrics = {
  online: number;
  errors: {
    kind: keyof typeof faults;
    title: string | null;
    number: number;
    page_no: number | null;
    affected: number;
    last_seen: string;
  }[];
  scheduled: number;
  storage: { original: number | null; stored: number | null; files: number | null };
  dropoff: { title: string; number: number; started: number; stopped: number }[];
};
async function metrics(live: boolean) {
  const { data, error } = await (supabase as SupabaseClient).rpc("admin_operations", {
    p_live: live,
  });
  if (error || typeof data?.online !== "number") throw new Error("Indicadores indisponíveis");
  return data as Metrics;
}
const bytes = (b: number) =>
  b < 1e6
    ? (b / 1000).toFixed(1) + " KB"
    : b < 1e9
      ? (b / 1e6).toFixed(2) + " MB"
      : (b / 1e9).toFixed(3) + " GB";
type DatabaseHealth = {
  sampled: string;
  reset: string | null;
  clients: number;
  capacity: number;
  waiting: number;
  rollbacks: number;
  deadlocks: number;
  temporary: number;
  progress: number | null;
};

type ReleaseCounts = {
  sampled: string;
  current: number;
  older: number;
  unknown: number;
  older_web: number;
  older_app: number;
};

function ReleaseStatus() {
  const report = useQuery({
    queryKey: ["admin-live-updates"],
    enabled: false,
    retry: false,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const build = await publishedBuild(signal);
      const { data, error } = await (supabase as SupabaseClient)
        .rpc("admin_live_updates", { p_build: build }).abortSignal(signal);
      if (error || !data) throw new Error(error?.code === "PGRST202"
        ? "Aplique a migração 0120 para consultar as versões."
        : "Não foi possível consultar as versões agora.");
      return { build, counts: data as ReleaseCounts };
    },
  });
  const row = report.data?.counts;
  return (
    <details>
      <summary className="cursor-pointer font-bold">Eternal Live Update · versões em uso</summary>
      <p className="mt-2 text-muted-foreground">
        Último sinal por conta nos últimos 10 minutos. Sessões sem versão identificada ficam separadas.
      </p>
      <button type="button" className="my-3 rounded-full border px-4 py-2 disabled:opacity-60"
        disabled={report.isFetching} onClick={() => void report.refetch({ cancelRefetch: false })}>
        {report.isFetching ? "Consultando…" : "Consultar versões"}
      </button>
      {report.error && <p role="alert">{report.error.message}</p>}
      {row && report.data && <div className="space-y-2" aria-live="polite">
        <p>Versão publicada em {new Date(report.data.build).toLocaleString("pt-BR")}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl border p-3">Atualizada <b>{row.current}</b></div>
          <div className="rounded-xl border p-3">Versão antiga <b>{row.older}</b></div>
          <div className="rounded-xl border p-3">Sem identificação <b>{row.unknown}</b></div>
        </div>
        <p>Versões antigas no site · {row.older_web} / no app · {row.older_app}</p>
        <p className="text-muted-foreground">Amostra de {new Date(row.sampled).toLocaleString("pt-BR")}</p>
      </div>}
    </details>
  );
}

function DatabaseStatus() {
  const health = useQuery({
    queryKey: ["ops-database"],
    enabled: false,
    retry: false,
    queryFn: async () => {
      const { data, error } = await (supabase as SupabaseClient).rpc("admin_database_health");
      if (error || !data) throw new Error(error?.code === "PGRST202"
        ? "Aplique a migração 0119 para consultar o banco."
        : "Consulta indisponível. Tente novamente em alguns instantes.");
      return data as DatabaseHealth;
    },
  });
  const row = health.data;
  return (
    <details>
      <summary className="cursor-pointer font-bold">Banco de dados · Eternal Optimize V3</summary>
      <button type="button" className="my-3 rounded-full border px-4 py-2 disabled:opacity-60"
        disabled={health.isFetching} onClick={() => void health.refetch({ cancelRefetch: false })}>
        {health.isFetching ? "Consultando…" : "Verificar agora"}
      </button>
      {health.error && <p role="alert">{health.error.message}</p>}
      {row && <div className="space-y-2" aria-live="polite">
        <p>Última amostra em {new Date(row.sampled).toLocaleString("pt-BR")}</p>
        <p className={row.clients >= row.capacity * 0.8 || row.waiting ? "text-amber-400" : ""}>
          {row.clients}/{row.capacity} conexões · {row.waiting} aguardando bloqueio
        </p>
        <p>Contadores acumulados{row.reset ? " desde " + new Date(row.reset).toLocaleString("pt-BR") : " (início desconhecido)"}</p>
        <p>{row.progress ?? "—"} gravações de progresso · {row.rollbacks} reversões · {row.deadlocks} impasses · {bytes(row.temporary)} temporários</p>
        <p className="text-muted-foreground">Compare amostras ao longo do tempo. Esses totais não medem a carga atual de CPU ou disco.</p>
      </div>}
    </details>
  );
}

export function Operations({ alerts }: { alerts: boolean }) {
  const issues = useQuery({
    queryKey: ["ops-era"],
    queryFn: () =>
      era<
        {
          kind: keyof typeof faults;
          platform: string;
          browser: string;
          screen: string;
          affected: number;
        }[]
      >("health"),
    staleTime: 60000,
    retry: false,
  });
  const live = useQuery({
    queryKey: ["ops-live"],
    queryFn: () => metrics(true),
    refetchInterval: q => q.state.status === "error" ? 60000 : 10000,
    retry: false,
  });
  const report = useQuery({
    queryKey: ["ops-month"],
    queryFn: () => metrics(false),
    enabled: !alerts,
    staleTime: 60000,
    retry: false,
  });
  const [inventory, set] = useState<{ bytes: number; objects: number } | null>(null);
  const [status, notify] = useState("");
  const [scanning, setScanning] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function scan() {
    if (controller.current) {
      controller.current.abort();
      return;
    }
    const task = new AbortController();
    controller.current = task;
    setScanning(true);
    set(null);
    notify("Consultando R2…");
    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      if (!token) throw new Error();
      let cursor: string | null = null,
        total = 0,
        count = 0;
      do {
        const response = await fetch(
          "/api/public/media/_usage" + (cursor ? "?cursor=" + encodeURIComponent(cursor) : ""),
          { headers: { Authorization: "Bearer " + token }, signal: task.signal, cache: "no-store" },
        );
        if (!response.ok) throw new Error();
        const chunk = (await response.json()) as {
          bytes: number;
          objects: number;
          next: string | null;
        };
        if (chunk.next && chunk.next === cursor) throw new Error();
        total += chunk.bytes;
        count += chunk.objects;
        cursor = chunk.next;
        notify(count.toLocaleString("pt-BR") + " objetos verificados…");
      } while (cursor);
      set({ bytes: total, objects: count });
      notify("");
    } catch {
      notify(
        task.signal.aborted
          ? "Consulta cancelada."
          : "Não foi possível medir. Confira a conexão e a permissão de listar o bucket R2.",
      );
    } finally {
      controller.current = null;
      setScanning(false);
    }
  }
  const s = report.data?.storage;
  return (
    <div className="surface-panel space-y-4 rounded-2xl border p-4 text-sm">
      <h2 className="text-lg font-bold">Saúde da leitura</h2>
      <ReleaseStatus />
      <DatabaseStatus />
      <details>
        <summary className="cursor-pointer font-bold">
          Falhas por dispositivo · últimas 24 h
        </summary>
        <p>
          Última ocorrência por conta e tipo de falha. Conteúdo vazio é um indício, não uma
          confirmação de falha gráfica.
        </p>
        {issues.isError
          ? "Consulta indisponível"
          : issues.data?.length === 0
            ? "Nenhuma ocorrência"
            : issues.data?.map((i) => (
                <p
                  key={[i.kind, i.browser, i.platform, i.screen].join("-")}
                  className="border-b py-2"
                >
                  {faults[i.kind]} · {i.screen} · {i.platform} / {i.browser} · <b>{i.affected}</b>
                </p>
              ))}
      </details>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label="Eternal Engine">
        {(["gpu", "stall", "discard"] as const).map((kind) => (
          <div key={kind} className="rounded-lg border border-border p-3 text-sm">
            {faults[kind]}
            <b className="block text-xl">
              {live.data?.errors.find((e) => e.kind === kind)?.affected ?? (live.data ? "0" : "—")}
            </b>
            <small>Leitores nos alertas recentes</small>
          </div>
        ))}
      </div>
      <p>
        <strong className="text-primary">{live.data?.online ?? "—"} leitores ativos</strong> ·
        últimos 90 segundos · atualização a cada 10 s
      </p>
      {live.isError && (
        <p role="alert">Monitor indisponível. Confira as permissões e a migração 0071.</p>
      )}
      <details open={alerts}>
        <summary className="cursor-pointer py-2">
          Falhas nas últimas 24 h · {live.data?.errors.length ?? "—"} grupos
        </summary>
        <p className="text-xs text-muted-foreground">
          Último alerta de cada tipo por leitor. Falhas de imagem também podem indicar conexão
          instável.
        </p>
        {live.data?.errors.map((e, i) => (
          <p key={i} className="border-b py-2">
            {faults[e.kind]} {e.title && " · " + e.title + " · cap. " + e.number}{" "}
            {e.page_no && " · pág. " + e.page_no} · {e.affected} leitor(es) ·{" "}
            {new Date(e.last_seen).toLocaleString("pt-BR")}
          </p>
        ))}
      </details>
      {!alerts && (
        <>
          <p>Publicações agendadas · {report.data?.scheduled ?? "—"}</p>
          <h3 className="font-semibold">Cloudflare R2</h3>
          <button
            className="min-h-11 rounded-xl border px-3 hover:bg-secondary"
            onClick={() => void scan()}
          >
            {scanning ? "Cancelar consulta" : "Medir armazenamento"}
          </button>
          <p role="status">{status}</p>
          {inventory && (
            <strong>
              {inventory.objects} objetos · {bytes(inventory.bytes)} · US${" "}
              {((inventory.bytes / 1e9) * 0.015).toFixed(4)}/mês bruto
            </strong>
          )}
          <p className="text-xs text-muted-foreground">
            Estimativa com volume constante no R2 Standard a US$ 0,015/GB-mês. Exclui franquia e
            operações. A consulta lista o bucket em blocos de até 1.000 objetos.
          </p>
          {s?.original && s.stored !== null ? (
            <p>
              Últimos 30 dias · {s.files} imagens medidas · {bytes(s.original)} → {bytes(s.stored)}{" "}
              · economia de {bytes(s.original - s.stored)} (
              {(100 * (1 - s.stored / s.original)).toFixed(1)}%)
            </p>
          ) : (
            <p>Sem medições de envio disponíveis.</p>
          )}
          <details>
            <summary className="cursor-pointer py-2">
              Possível abandono por capítulo · últimos 30 dias
            </summary>
            <p className="text-xs text-muted-foreground">
              Até 25 capítulos com mais interrupções. Considera históricos sem atualização há 24 h,
              com menos de 95% e sem conclusão validada.
            </p>
            {report.data?.dropoff.map((r, i) => (
              <p key={i} className="border-b py-2">
                {r.title} · cap. {r.number} · {r.stopped} de {r.started} (
                {Math.round((100 * r.stopped) / r.started)}%)
              </p>
            ))}
            {report.data?.dropoff.length === 0 && <p>Nenhum histórico no período.</p>}
          </details>
          {report.isError && <p>Relatório indisponível.</p>}
        </>
      )}
    </div>
  );
}
