import { useState } from "react";
import { classes } from "@/lib/rpg";
import type { LivingState } from "./api";

type Run = (op: string, arg: string) => void;
const races = [
  "Humano primordial",
  "Dragão ancestral",
  "Demônio superior",
  "Serafim caído",
  "Vampiro verdadeiro",
  "Entidade desconhecida",
];
const field =
  "rounded-lg bg-black/40 px-3 py-2 text-white border border-amber-200/30 min-h-11 min-w-0 max-w-full";

export function Exchanges({
  data,
  run,
  pending,
}: {
  data: LivingState;
  run: Run;
  pending: boolean;
}) {
  return (
    <article
      style={{
        background: "radial-gradient(ellipse at top right,#593344 0%,transparent 62%),#151020",
        borderColor: "#cc965866",
      }}
    >
      <small>
        ◈ Banca da Eternal · {(data.balance ?? 0).toLocaleString("pt-BR")} EC disponíveis
      </small>
      <h3>Mercado Negro</h3>
      <p>
        Cada troca custa 30.000 Eternal Coins. Você mantém o progresso e as habilidades. Classes
        secretas continuam exclusivas da leitura.
      </p>
      <div className="grid gap-4 mt-4 sm:grid-cols-2">
        {(["reclass", "rebirth"] as const).map((op) => {
          const role = op === "reclass";
          const current = role ? data.role : data.realm.lineage;
          const choices = role
            ? Object.entries(classes).map(([id, c]) => [id, c.name])
            : races.map((x) => [x, x]);
          const label = role ? "Classe base" : "Raça · linhagem";
          return (
            <form
              key={op + current}
              className="grid gap-2 rounded-xl border border-amber-100/15 bg-black/20 p-3"
              onSubmit={(e) => {
                e.preventDefault();
                const next = String(new FormData(e.currentTarget).get("next"));
                const name = choices.find(([id]) => id === next)?.[1];
                if (
                  current &&
                  name &&
                  window.confirm(
                    "Trocar para " + name + " por 30.000 EC? Esta compra é definitiva.",
                  )
                )
                  run(op, JSON.stringify({ current, next, request: crypto.randomUUID() }));
              }}
            >
              <strong className="text-amber-100">{label}</strong>
              {current ? (
                <>
                  <span>Atual · {choices.find(([id]) => id === current)?.[1] ?? current}</span>
                  <select className={field} aria-label={label} name="next" defaultValue="" required>
                    <option value="" disabled>
                      Escolher destino
                    </option>
                    {choices
                      .filter(([id]) => id !== current)
                      .map(([id, name]) => (
                        <option className="bg-zinc-950" key={id} value={id}>
                          {name}
                        </option>
                      ))}
                  </select>
                  <button disabled={pending || !(data.balance >= 30000)}>Trocar · 30.000 EC</button>
                </>
              ) : (
                <p>
                  {role
                    ? "Escolha sua primeira classe grátis no Salão de classes."
                    : "Desperte sua linhagem lendo capítulos para liberar a troca."}
                </p>
              )}
            </form>
          );
        })}
      </div>
    </article>
  );
}
export function Sell({
  item,
  disabled,
  run,
}: {
  item: { id: string; label: string };
  disabled: boolean;
  run: Run;
}) {
  const [value, set] = useState("10");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="number"
        className={field + " w-28"}
        min="1"
        max="30000"
        aria-label={"Preço em EC de " + item.label}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <button
        disabled={disabled || !Number.isInteger(+value) || +value < 1 || +value > 30000}
        onClick={() => {
          if (confirm("Anunciar " + item.label + " por " + Number(value) + " EC?"))
            run("sell", item.id + ":" + Number(value));
        }}
      >
        Vender por EC
      </button>
    </div>
  );
}
