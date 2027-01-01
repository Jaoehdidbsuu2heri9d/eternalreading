import { useEncounter } from "../EternalAnomaly";
import { invaders } from "../rupture/Boss";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/common/EButton";
import { supabase } from "@/integrations/supabase/client";

const modes = {
  weekly: ["Semanal", "24 horas de evento a cada 7 dias"],
  daily: ["Diária", "8 horas de evento a cada 24 horas"],
  manual: ["Somente manual", "Apenas a equipe inicia o evento"],
};
const bosses = [
  "Varkhos, o Devorador de Páginas",
  "Névara, a Voz do Vazio",
  "Orun, o Último Carrasco",
  "Nix, a Senhora do Eclipse",
];
type Command = "start" | "schedule" | "end" | "plan" | "unplan";
type Settings = {
  season?: number;
  id?: number;
  appointment?: string | null;
  chosen?: string | null;
  mode: keyof typeof modes;
  boss: string | null;
  active: boolean;
  availableAt: string | null;
  nextAt: string | null;
  endsAt: string | null;
  hp: number | null;
};
const date = (s: string) =>
  new Date(s).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
const key = ["admin-anomaly"];
async function admin(action: "view" | Command, value?: string) {
  const request = supabase.rpc("admin_anomaly", {
    p_action: action,
    ...(value ? { p_value: value } : {}),
  });
  const timeout = AbortSignal.timeout?.(15_000);
  const { data, error } = await (timeout ? request.abortSignal(timeout) : request);
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "O banco não encontrou a função de gerenciamento. Confira se o SQL 0096 foi aplicado após o 0095 e recarregue a agenda.",
      );
    }
    if (error.code === "42501") throw new Error("Sua conta precisa de permissão de administrador.");
    if (error.code === "PGRST301" || error.code === "PGRST303")
      throw new Error("Sessão expirada. Entre novamente para gerenciar as anomalias.");
    if (error.code === "P0001" && action === "plan")
      throw new Error("Confira a data futura, o chefe e o intervalo mínimo de 24 horas.");
    if (error.code === "P0001" && error.message.includes("24 horas")) {
      throw new Error(
        "Uma anomalia já foi iniciada nas últimas 24 horas. Confira a próxima liberação.",
      );
    }
    throw new Error(
      "Não foi possível confirmar a operação. Verifique a conexão e atualize a agenda.",
    );
  }
  if (
    !data ||
    typeof data !== "object" ||
    !("mode" in data) ||
    typeof data["mode"] !== "string" ||
    !Object.hasOwn(modes, data["mode"]) ||
    !("active" in data) ||
    typeof data["active"] !== "boolean"
  ) {
    throw new Error("A agenda veio incompleta. Atualize a página e tente novamente.");
  }
  return data as unknown as Settings;
}

function revealConfirmation(node: HTMLDivElement | null) {
  node?.scrollIntoView({ block: "center" });
}

export function AdminAnomaly({uid = ""}: {uid?: string}) {
  const { data: encounter } = useEncounter(uid);
  const qc = useQueryClient();
  const [mode, selectMode] = useState<Settings["mode"]>();
  const [boss, selectBoss] = useState("");
  const [when, setWhen] = useState("");
  const [confirm, ask] = useState(false);
  const { data, error, isPending, isFetching, refetch } = useQuery({
    queryKey: key,
    queryFn: () => admin("view"),
    retry: false,
    networkMode: "always",
    refetchInterval: ({ state }) => {
      const until = state.data?.availableAt;
      if (!until) return 60_000;
      const remaining = Date.parse(until) - Date.now();
      return remaining > 0 ? Math.min(60_000, remaining + 250) : 60_000;
    },
  });
  const save = useMutation({
    networkMode: "always",
    mutationFn: (action: Command) =>
      admin(
        action,
        action === "plan"
          ? JSON.stringify({ at: when + ":00-03:00", boss })
          : action === "end"
            ? String(data?.id)
            : action === "start"
              ? boss
              : action === "schedule"
                ? mode
                : undefined,
      ),
    onMutate: () => qc.cancelQueries({ queryKey: key }),
    onSuccess: (result, action) => {
      qc.setQueryData(key, result);
      if (action === "schedule") selectMode(undefined);
      void qc.invalidateQueries({ queryKey: ["eternal-anomaly"] });
    },
    onError: () => void refetch(),
    onSettled: () => ask(false),
  });
  const refresh = () => {
    ask(false);
    save.reset();
    void refetch();
  };
  if (!data || error)
    return isPending ? (
      <p role="status">Consultando a agenda…</p>
    ) : (
      <section className="space-y-3 rounded-xl border border-border p-4">
        <p role="alert">{error?.message || "Agenda indisponível."}</p>
        <Button type="button" disabled={isFetching} onClick={refresh}>
          {isFetching ? "Consultando…" : "Recarregar agenda de anomalias"}
        </Button>
      </section>
    );
  const selected = mode ?? data.mode;
  const dirty = selected !== data.mode;
  const disabled = !!data.availableAt || data.active || !!data.appointment;
  return (
    <section
      className="space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6"
      aria-label="Controle da Anomalia Eterna"
    >
      <div>
        <h2 className="text-xl font-bold">Anomalia Eterna</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Máximo de um início a cada 24 horas em todo o site. Horários de Brasília.
        </p>
      </div>
      <div className="space-y-1 rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm">
        <strong>{data.active ? data.boss : "Nenhuma anomalia ativa"}</strong>
        {data.active && data.endsAt && (
          <p>
            {encounter?.spear && encounter.id === data.id ? "∞ Vida infinita" : data.hp?.toLocaleString("pt-BR") + " de vida"} · {data.endsAt === "infinity" ? "sem prazo" : "até " + date(data.endsAt)}
          </p>
        )}
        <p>
          {data.endsAt === "infinity" ? "A agenda aguarda o fim do confronto supremo." : data.nextAt
            ? "Próxima abertura automática a partir de " + date(data.nextAt)
            : "Abertura automática desligada"}
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={save.isPending || isFetching}
          onClick={refresh}
        >
          {isFetching ? "Consultando…" : "Atualizar agenda"}
        </Button>
      </div>
      <fieldset disabled={save.isPending} className="min-w-0 space-y-3">
        <legend className="font-semibold">Frequência</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.entries(modes).map(([id, [title, copy]]) => (
            <label
              key={id}
              className="flex cursor-pointer items-start gap-2 rounded-xl border border-border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10"
            >
              <input
                type="radio"
                name="anomaly-mode"
                checked={selected === id}
                onChange={() => {
                  selectMode(id as Settings["mode"]);
                  ask(false);
                  save.reset();
                }}
                className="mt-1 accent-primary"
              />
              <span>
                <strong>{title}</strong>
                <span className="mt-1 block text-xs text-muted-foreground">{copy}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Mudar a frequência reinicia a contagem da próxima abertura e mantém o evento atual.
        </p>
        <Button
          type="button"
          variant="secondary"
          disabled={!dirty}
          onClick={() => save.mutate("schedule")}
        >
          {save.isPending && save.variables === "schedule" ? "Salvando…" : "Salvar frequência"}
        </Button>
        <div className="space-y-3 border-t border-border pt-4">
          <label className="block font-semibold" htmlFor="anomaly-boss">
            Início manual
          </label>
          {data.active && (
            <p className="text-sm">
              Já existe uma anomalia ativa. Apenas um chefe pode lutar por vez.
            </p>
          )}
          {data.availableAt && (
            <p className="text-sm">
              Início manual liberado em {date(data.availableAt)} (Brasília).
            </p>
          )}
          {dirty && (
            <p className="text-sm">
              Frequência ainda não salva. Para iniciar com a nova frequência, salve antes. A atual é{" "}
              {modes[data.mode][0]}.
            </p>
          )}
          <select
            id="anomaly-boss"
            value={boss}
            onChange={(e) => {
              selectBoss(e.target.value);
              ask(false);
              save.reset();
            }}
            className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
          >
            <option value="">Chefe aleatório</option>
            {(data.season ? [...bosses, ...invaders] : bosses).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          {data.season && (
            <div className="rupture-box">
              {data.active && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Encerrar a invasão sem decretar vitória? O dano ficará no histórico e o intervalo será mantido.",
                      )
                    )
                      save.mutate("end");
                  }}
                >
                  Encerrar invasão
                </Button>
              )}
              {data.appointment ? (
                <>
                  <p>
                    Agendada para {date(data.appointment)} · {data.chosen || "Chefe aleatório"}.
                    Para iniciar agora cancele o agendamento.
                  </p>
                  <Button type="button" onClick={() => save.mutate("unplan")}>
                    Cancelar agendamento
                  </Button>
                </>
              ) : (
                <>
                  <label>
                    Agendar o chefe selecionado · Brasília
                    <input
                      type="datetime-local"
                      value={when}
                      onChange={(e) => setWhen(e.target.value)}
                    />
                  </label>
                  <p>
                    Esta data substitui a próxima abertura. O evento começa no primeiro acesso a
                    partir do horário marcado.
                  </p>
                  <Button
                    type="button"
                    disabled={!when || dirty}
                    onClick={() => save.mutate("plan")}
                  >
                    Agendar invasão
                  </Button>
                </>
              )}
            </div>
          )}
          {!disabled && confirm ? (
            <div
              ref={revealConfirmation}
              className="space-y-3"
              role="group"
              aria-label="Confirmação"
            >
              <p className="text-sm">
                Iniciar com {boss || "chefe aleatório"} por até {data.mode === "daily" ? 8 : 24}{" "}
                horas e avisar todos os leitores? A agenda {modes[data.mode][0]} será contada a
                partir deste início.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={() => save.mutate("start")}>
                  {save.isPending && save.variables === "start" ? "Iniciando…" : "Confirmar início"}
                </Button>
                <Button variant="secondary" onClick={() => ask(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <Button
              disabled={disabled}
              onClick={() => {
                ask(true);
                save.reset();
              }}
            >
              Iniciar anomalia
            </Button>
          )}
        </div>
      </fieldset>
      {save.isError && <p role="alert">{save.error.message}</p>}
      {save.isSuccess && (
        <p role="status">
          {
            {
              start: "Anomalia iniciada.",
              schedule: "Frequência salva.",
              plan: "Invasão agendada.",
              unplan: "Agendamento cancelado.",
              end: "Invasão encerrada.",
            }[save.variables]
          }
        </p>
      )}
    </section>
  );
}
