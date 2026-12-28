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
type Settings = {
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
async function admin(action: "view" | "start" | "schedule", value?: string) {
  const { data, error } = await supabase.rpc("admin_anomaly", {
    p_action: action,
    ...(value ? { p_value: value } : {}),
  });
  if (error || !data) throw new Error("Não foi possível confirmar a operação.");
  return data as unknown as Settings;
}

export function AdminAnomaly() {
  const qc = useQueryClient();
  const [mode, selectMode] = useState<Settings["mode"]>();
  const [boss, selectBoss] = useState("");
  const [confirm, ask] = useState(false);
  const { data, isPending, refetch } = useQuery({
    queryKey: key,
    queryFn: () => admin("view"),
    retry: false,
    refetchInterval: 60_000,
  });
  const save = useMutation({
    mutationFn: (action: "start" | "schedule") => admin(action, action === "start" ? boss : mode),
    onMutate: () => qc.cancelQueries({ queryKey: key }),
    onSuccess: (result) => {
      qc.setQueryData(key, result);
      selectMode(undefined);
      void qc.invalidateQueries({ queryKey: ["eternal-anomaly"] });
    },
    onError: () => void refetch(),
    onSettled: () => ask(false),
  });
  if (!data)
    return isPending ? (
      <p>Consultando a agenda…</p>
    ) : (
      <Button onClick={() => void refetch()}>Recarregar agenda de anomalias</Button>
    );
  const selected = mode ?? data.mode;
  const disabled = !!data.availableAt || data.active || selected !== data.mode;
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
            {data.hp?.toLocaleString("pt-BR")} de vida · até {date(data.endsAt)}
          </p>
        )}
        <p>
          {data.nextAt
            ? "Próxima abertura automática a partir de " + date(data.nextAt)
            : "Abertura automática desligada"}
        </p>
        {data.availableAt && <p>Início manual liberado em {date(data.availableAt)}</p>}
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
          variant="secondary"
          disabled={selected === data.mode}
          onClick={() => save.mutate("schedule")}
        >
          Salvar frequência
        </Button>
        <div className="space-y-3 border-t border-border pt-4">
          <label className="block font-semibold" htmlFor="anomaly-boss">
            Início manual
          </label>
          <select
            id="anomaly-boss"
            disabled={disabled}
            value={boss}
            onChange={(e) => {
              selectBoss(e.target.value);
              ask(false);
              save.reset();
            }}
            className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
          >
            <option value="">Chefe aleatório</option>
            {bosses.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          {!disabled && confirm ? (
            <div className="space-y-3" role="group" aria-label="Confirmação">
              <p className="text-sm">
                Avisar todos os leitores e abrir a anomalia por até {data.mode === "daily" ? 8 : 24}{" "}
                horas? O início redefine a contagem da agenda.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => save.mutate("start")}>Confirmar início</Button>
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
      {save.isError && (
        <p role="alert">
          A ação não foi confirmada. Confira a agenda e a permissão de administrador.
        </p>
      )}
      {save.isSuccess && (
        <p role="status">
          {save.variables === "start" ? "Anomalia iniciada." : "Frequência salva."}
        </p>
      )}
    </section>
  );
}
