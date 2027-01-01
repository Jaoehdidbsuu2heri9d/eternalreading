import { PerformanceV5 } from "./PerformanceV5";
import { useEffect, useState } from "react";
import { Activity, Database, RefreshCw } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { labels, scopes, type AdminAction, type Scope } from "@/lib/cache/policy";
import type { manageSharedReads } from "@/lib/cache/cache.functions";

const resources = {
  home: "Início",
  catalog: "Catálogo",
  work: "Obras",
  chapters: "Capítulos",
  latest: "Lançamentos",
  genres: "Gêneros",
  scans: "Scans",
  readable: "Obras disponíveis",
  daily: "Leitores do dia",
  ranking: "Ranking",
  guilds: "Guildas",
  shop: "Loja",
} as const;
const states: Record<string, string> = {
  unknown: "Aguardando teste",
  online: "Conectado",
  offline: "Indisponível",
  invalid: "Credenciais inválidas",
  quota: "Limite do provedor",
  budget: "Limite preventivo",
  disabled: "Desativado",
  missing: "Secrets ausentes",
};
type Report = Awaited<ReturnType<typeof manageSharedReads>>;
async function load(action: AdminAction) {
  const { manageSharedReads } = await import("@/lib/cache/cache.functions");
  return manageSharedReads({ data: action });
}
const format = (n: number) => n.toLocaleString("pt-BR");
export function AdminCache() {
  const [report, setReport] = useState<Report>();
  const [pending, setPending] = useState(true);
  const [error, setError] = useState(false);
  const [group, setGroup] = useState<Scope>("latest");
  useEffect(() => {
    let active = true;
    load({ action: "status" })
      .then((data) => {
        if (active) setReport(data);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setPending(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function run(action: AdminAction) {
    setPending(true);
    setError(false);
    try {
      setReport(await load(action));
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  const total = report ? report.hits + report.misses : 0;
  return (
    <section
      aria-busy={pending}
      className="min-w-0 space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Activity className="text-primary" size={20} />
          Desempenho e Cache
        </h2>
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => run({ action: "status" })}
        >
          <RefreshCw size={15} />
          Atualizar dados
        </Button>
      </div>
      <div role="status" className="text-sm">
        {pending
          ? "Consultando…"
          : error
            ? "Não foi possível concluir. Confira o acesso de administrador e a migração 0121."
            : report?.message}
      </div>
      {report && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 font-semibold">
                <Database size={16} />
                Upstash Redis · {states[report.state]}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {report.lastAt
                  ? `Última tentativa em ${new Date(report.lastAt).toLocaleString("pt-BR")} · ${report.lastMs} ms`
                  : "Sem medição de latência"}
              </p>
            </div>
            <Button
              disabled={pending || report.blockedUntil > report.sampled}
              onClick={() => run({ action: "ping" })}
            >
              Testar conexão
            </Button>
          </div>
          {report.blockedUntil > report.sampled && (
            <p className="text-sm text-amber-400">
              Proteção ativa até {new Date(report.blockedUntil).toLocaleString("pt-BR")}. O banco
              continua atendendo as leituras.
            </p>
          )}
          {!report.versionsReady && (
            <p className="text-sm text-amber-400">
              Cache compartilhado em espera. Confira as Secrets, a configuração e a migração 0121.
            </p>
          )}
          <section className="space-y-2 rounded-xl border border-border p-3">
            <h3 className="font-semibold">Eternal Optimize V6 · Cache por área</h3>
            <p className="text-xs text-muted-foreground">
              Desde o início desta instância. A taxa do Redis considera apenas buscas respondidas,
              inclusive novas tentativas. As leituras locais e agrupadas aparecem separadamente.
            </p>
            {report.byKind?.length ? (
              <div className="grid gap-2 md:grid-cols-2">
                {report.byKind.map((row) => {
                  const gets = row.hits + row.misses;
                  return (
                    <div key={row.kind} className="min-w-0 rounded-lg bg-secondary/60 p-3 text-sm">
                      <strong>{resources[row.kind]}</strong>
                      <p>
                        {gets
                          ? "Redis · " +
                            format(row.hits) +
                            " de " +
                            format(gets) +
                            " (" +
                            (row.hits / gets).toLocaleString("pt-BR", {
                              style: "percent",
                              maximumFractionDigits: 1,
                            }) +
                            ")"
                          : "Redis sem amostras"}
                      </p>
                      <p>
                        Local · {format(row.local)} · Agrupadas · {format(row.joined)}
                      </p>
                      <p>Buscas no banco · {format(row.loads)}</p>
                      {(row.bypass > 0 || row.errors > 0) && (
                        <p className="text-amber-400">
                          Desvios para o cliente · {format(row.bypass)} · Falhas de acesso ·{" "}
                          {format(row.errors)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm">Nenhuma leitura nesta instância.</p>
            )}
          </section>
          <dl className="grid grid-cols-2 gap-2 lg:grid-cols-3">
            {[
              ["Acertos no Redis", format(report.hits)],
              ["Buscas sem resultado", format(report.misses)],
              [
                "Aproveitamento Redis",
                total
                  ? (report.hits / total).toLocaleString("pt-BR", {
                      style: "percent",
                      maximumFractionDigits: 1,
                    })
                  : "—",
              ],
              ["Acertos locais", format(report.localHits)],
              ["Leituras agrupadas", format(report.joined)],
              ["Consultas evitadas (est.)", format(report.avoided)],
              ["Falhas no Redis", format(report.failures)],
              ["Retornos ao banco", format(report.fallbacks)],
              ["Comandos tentados", format(report.commands)],
              ["Consultas de versão", format(report.checks)],
              ["Buscas na origem", format(report.loads)],
              ["Itens recusados", format(report.rejected)],
            ].map(([name, value]) => (
              <div className="rounded-xl border border-border bg-background/50 p-3" key={name}>
                <dt className="text-xs text-muted-foreground">{name}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Amostra da instância que respondeu, desde{" "}
            {new Date(report.started).toLocaleString("pt-BR")}. Pode mudar a cada consulta. A
            estimativa soma acertos e leituras agrupadas bem-sucedidas antes do custo de
            autenticação e das consultas de versão.
          </p>
          <div className="space-y-2 rounded-xl bg-secondary/60 p-4 text-sm">
            <h3 className="font-semibold">Orçamento mensal do ambiente</h3>
            {report.reserved > 0 ? (
              <>
                <p>
                  {format(report.reserved)} de {format(report.limit)} comandos reservados ·{" "}
                  {report.month} UTC
                </p>
                <progress
                  className="h-2 w-full accent-primary"
                  value={Math.min(report.reserved, report.limit)}
                  max={report.limit}
                />
                {report.reserved >= report.limit * 0.8 && (
                  <p className="text-amber-400">
                    Atenção, as reservas alcançaram 80% ou mais do limite preventivo.
                  </p>
                )}
              </>
            ) : (
              <p>Sem amostra de reservas nesta instância.</p>
            )}
            <p className="text-xs text-muted-foreground">
              Última reserva observada em blocos de 32. Pode incluir saldo sem uso. Consulte o
              Upstash para ver o consumo real do plano, armazenamento e tráfego.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
            <label className="min-w-0 flex-1 text-sm">
              Grupo de cache
              <select
                className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-2"
                value={group}
                onChange={(e) => setGroup(e.target.value as Scope)}
              >
                {scopes.map((scope) => (
                  <option key={scope} value={scope}>
                    {labels[scope]}
                  </option>
                ))}
              </select>
            </label>
            <Button
              variant="outline"
              disabled={pending || !report.versionsReady}
              onClick={() => run({ action: "expire", scope: group })}
            >
              Invalidar grupo
            </Button>
          </div>
        </>
      )}
      <PerformanceV5 />
    </section>
  );
}
