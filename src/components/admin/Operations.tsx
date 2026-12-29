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
    refetchInterval: 10000,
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
