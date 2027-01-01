import { useState } from "react";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/common/EButton";
import { navigationReport, markBaseline } from "@/lib/navigation-samples";

const schema = z.object({
  at: z.string(),
  costs: z.array(z.object({ name: z.string(), calls: z.number(), ms: z.number() })).nullable(),
  devices: z.array(
    z.object({
      kind: z.string(),
      platform: z.string(),
      browser: z.string(),
      screen: z.string(),
      n: z.number(),
    }),
  ),
  faults: z.record(z.string(), z.number()),
});
const labels: Record<string, string> = {
  script: "Erro de execução",
  promise: "Falha assíncrona",
  image: "Imagens",
  gpu: "Contexto gráfico",
  sync: "Sincronização",
  stall: "Travamentos",
  discard: "Abas descartadas",
  blank: "Conteúdo vazio por 10 s",
};
export function PerformanceV5() {
  const [nav, refresh] = useState(navigationReport);
  const [snapshot, set] = useState<z.infer<typeof schema>>();
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  async function inspect() {
    refresh(navigationReport());
    wait(true);
    warn("");
    try {
      const response = await (supabase as SupabaseClient).rpc("admin_performance_v5");
      if (response.error) throw response.error;
      set(schema.parse(response.data));
    } catch {
      warn(
        "Não foi possível consultar o banco. Verifique a permissão de administrador e a migração 0122.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="space-y-3 border-t border-border pt-4 text-sm">
      <h3 className="font-semibold">Eternal Optimize V5</h3>
      <p className="text-muted-foreground">
        Tempo médio de navegação nesta aba até a primeira pintura após a troca de tela. Dados e
        imagens podem terminar depois. A referência fica apenas neste dispositivo.
      </p>
      {nav.at !== null && <p>Referência de {new Date(nav.at).toLocaleString("pt-BR")}</p>}
      {nav.rows.length === 0 && <p>Visite telas da Eternal nesta aba para coletar tempos.</p>}
      {nav.rows.map((r) => (
        <p key={r.name}>
          {r.name} · {r.current === null ? "Sem amostra" : r.current + " ms (" + r.count + ")"}
          {r.previous !== null && " · Antes " + r.previous + " ms"}
        </p>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={!nav.rows.some((r) => r.count)}
          onClick={() => {
            if (markBaseline()) {
              refresh(navigationReport());
              warn("");
            } else warn("O navegador bloqueou a gravação da referência.");
          }}
        >
          Salvar referência e reiniciar
        </Button>
        <Button variant="outline" disabled={busy} onClick={inspect}>
          {busy ? "Consultando…" : "Consultar desempenho"}
        </Button>
      </div>
      {error && <p role="status">{error}</p>}
      {snapshot && (
        <>
          <h4 className="font-semibold">Banco · {new Date(snapshot.at).toLocaleString("pt-BR")}</h4>
          <p>Alertas nas últimas 24 h · último por leitor e tipo</p>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
            {Object.entries(labels).map(([k, title]) => (
              <span key={k}>
                {title} · {snapshot.faults[k] ?? 0}
              </span>
            ))}
          </div>
          {!!snapshot.devices.length && (
            <details>
              <summary className="cursor-pointer py-2">Detalhar por tela e dispositivo</summary>
              {snapshot.devices.map((d) => (
                <p key={[d.kind, d.screen, d.platform, d.browser].join("/")}>
                  {labels[d.kind] ?? d.kind} · {d.screen} · {d.platform} / {d.browser} · {d.n}
                </p>
              ))}
            </details>
          )}
          <p className="text-muted-foreground">
            Consultas monitoradas por tempo médio. Totais acumulados desde a última redefinição das
            estatísticas do PostgreSQL.
          </p>
          {snapshot.costs?.length ? (
            snapshot.costs.map((item) => (
              <p key={item.name} className="break-all">
                {item.name} · {item.ms} ms · {item.calls} chamadas
              </p>
            ))
          ) : (
            <p>Sem estatísticas de consultas disponíveis.</p>
          )}
        </>
      )}
    </div>
  );
}
