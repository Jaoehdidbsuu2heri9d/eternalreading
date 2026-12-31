import { useState } from "react";
import { classes } from "@/lib/rpg";
import { Gem, ScrollText, Store, Tag, Sparkles } from "lucide-react";
import { attributes } from "@/lib/reading-drops";
import type { LivingState, Listing, Artifact } from "./api";

type Run = (op: string, arg?: string) => void;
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

function Exchanges({ data, run, pending }: { data: LivingState; run: Run; pending: boolean }) {
  return (
    <article
      style={{
        background: "radial-gradient(ellipse at top right,#593344 0%,transparent 62%),#151020",
        borderColor: "#cc965866",
      }}
    >
      <small>◈ {(data.balance ?? 0).toLocaleString("pt-BR")} EC disponíveis</small>
      <h3>Banca da Eternal</h3>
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
function Sell({
  item,
  disabled,
  run,
}: {
  item: { id: string; label: string; skill?: boolean };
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
          if (
            confirm(
              "Anunciar " +
                item.label +
                " por " +
                Number(value) +
                " EC? " +
                (item.skill
                  ? "Quando alguém comprar, você perderá essa habilidade."
                  : "Se estiver ativa, a relíquia será desequipada."),
            )
          )
            run(item.skill ? "sell_art" : "sell", item.id + ":" + Number(value));
        }}
      >
        Vender por EC
      </button>
    </div>
  );
}

const rarity: Record<string, string> = {
  Comum: "#b9cfdf",
  Rara: "#81daff",
  Épica: "#d4aaff",
  Lendária: "#ffcf78",
  Mítica: "#ff92ad",
};
function Passive({ artifact: a }: { artifact: Artifact }) {
  return (
    <p>
      <strong style={{ color: rarity[a.rarity] }}>
        {a.rarity} · {a.technique}
      </strong>
      <br />+{a.power} de poder{" "}
      {a.period === 1 ? "em cada capítulo" : "a cada " + a.period + " capítulos da V4"} enquanto
      equipada.
    </p>
  );
}
function Label({ item }: { item: Listing }) {
  const Icon = item.art ? ScrollText : Gem;
  return (
    <div className="min-w-0">
      <strong className="flex items-center gap-2">
        <Icon size={18} className="shrink-0 text-amber-200" />
        {item.label}
      </strong>
      {item.art ? (
        <p>
          Habilidade · Nv. 1 · +{item.boost} {attributes[(item.stat ?? 1) - 1]}
        </p>
      ) : item.artifact ? (
        <Passive artifact={item.artifact} />
      ) : (
        <p>Relíquia decorativa</p>
      )}
    </div>
  );
}
const areas = [
  ["Vender", Tag],
  ["Comprar", Store],
  ["Banca da Eternal", Sparkles],
] as const;
export function TradeDesk({
  data,
  run,
  pending,
}: {
  data: LivingState;
  run: Run;
  pending: boolean;
}) {
  const [tab, select] = useState(0);
  const [skills, setSkills] = useState(false);
  const full = (data.listings ?? 0) >= 3;
  const offset = tab === 0 ? (data.inventoryOffset ?? 0) : (data.offersOffset ?? 0);
  const page = (delta: number) => run(tab === 0 ? "inventory" : "offers", String(offset + delta));
  const pages = (size: number) =>
    (offset > 0 || size > 40) && (
      <div className="rpg-row">
        <button disabled={pending || !offset} onClick={() => page(-40)}>
          Anterior
        </button>
        <span>Página {offset / 40 + 1}</span>
        <button disabled={pending || size <= 40} onClick={() => page(40)}>
          Próxima
        </button>
      </div>
    );
  return (
    <>
      <nav aria-label="Mercado Negro" className="ls-trade-tabs">
        {areas.map(([title, Icon], i) => (
          <button key={title} disabled={pending} aria-pressed={tab === i} onClick={() => select(i)}>
            <Icon size={17} aria-hidden />
            {title}
          </button>
        ))}
      </nav>
      {tab === 2 ? (
        <Exchanges data={data} run={run} pending={pending} />
      ) : (
        <article>
          <div className="rpg-row">
            <h3>{tab === 0 ? "Meu inventário" : "Ofertas dos leitores"}</h3>
            <strong className="text-amber-200">
              {(data.balance ?? 0).toLocaleString("pt-BR")} EC
            </strong>
          </div>
          {!data.trade && (
            <div className="my-3 rounded-xl border border-amber-300/25 bg-amber-300/5 p-3 text-sm">
              <strong>Para liberar compras e vendas entre leitores</strong>
              <p>
                Conta · {data.accountDays ?? "—"}/7 dias
                <br />
                Dias com leitura · {data.readingDays ?? "—"}/5
                <br />
                Capítulos na V4 · {data.path.steps}/50
              </p>
            </div>
          )}
          {tab === 0 ? (
            <>
              <p>Anuncie por 1 a 30.000 EC · {data.listings ?? 0}/3 ofertas ativas.</p>
              <div className="my-3 flex flex-wrap gap-2">
                <button aria-pressed={!skills} onClick={() => setSkills(false)}>
                  Relíquias
                </button>
                <button aria-pressed={skills} onClick={() => setSkills(true)}>
                  Habilidades
                </button>
              </div>
              {skills ? (
                <>
                  <p>
                    Venda técnicas comuns de nível 1. Equipar ou aprimorar cancela o anúncio.
                    Habilidades exclusivas ou vinculadas a classes ficam protegidas.
                  </p>
                  {data.arts?.map((x) => (
                    <div className="ls-line" key={x.id}>
                      <div>
                        <strong>
                          {x.label} · Nv. {x.level}
                        </strong>
                        <p>
                          +{x.boost + x.level - 1} {attributes[x.stat - 1]}
                        </p>
                      </div>
                      {x.level !== 1 ? (
                        <p>Aprimorada · venda protegida</p>
                      ) : x.equipped ? (
                        <p>Desequipe em Personagem para vender.</p>
                      ) : (
                        <Sell
                          item={{ ...x, skill: true }}
                          disabled={!data.trade || pending || full}
                          run={run}
                        />
                      )}
                    </div>
                  )) ?? (
                    <p className="py-3">
                      Nenhuma técnica comum disponível. Aceite as descobertas de leitura no RPG.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p>
                    Equipe uma relíquia para ativar a habilidade e exibi-la no domínio. A venda
                    libera no dia seguinte.
                  </p>
                  <p className="my-2 text-sm text-violet-200">
                    A primeira leitura nova validada dá uma relíquia. Depois, 8% de chance por
                    capítulo e garantia em até 12 capítulos.
                  </p>
                </>
              )}
              {data.items
                ?.slice(0, 40)
                .filter((x) => !!x.art === skills)
                .map((x) => (
                  <div className="ls-line" key={x.id}>
                    <Label item={x} />
                    {x.offer ? (
                      <button disabled={pending} onClick={() => run("withdraw", x.id)}>
                        Retirar oferta · {x.price} EC
                      </button>
                    ) : (
                      <>
                        <button
                          disabled={pending}
                          onClick={() =>
                            run("display", data.path.exhibit === x.id ? undefined : x.id)
                          }
                        >
                          {data.path.exhibit === x.id
                            ? "Guardar"
                            : x.artifact
                              ? "Equipar"
                              : "Expor"}
                        </button>
                        <Sell
                          item={x}
                          disabled={pending || !data.trade || full || x.acquired >= data.day}
                          run={run}
                        />
                        {x.acquired >= data.day && (
                          <small>Venda liberada amanhã · horário de Brasília</small>
                        )}
                      </>
                    )}
                  </div>
                ))}
              {!skills && !data.items?.some((x) => !x.art) && (
                <p>Sem relíquias nesta página. Complete um capítulo novo para avançar.</p>
              )}
              {!skills && pages(data.items?.length ?? 0)}
            </>
          ) : (
            <>
              {data.market?.slice(0, 40).map((x) => (
                <div key={x.offer} className="ls-line">
                  <Label item={x} />
                  <span>@{x.seller}</span>
                  <button
                    disabled={!data.trade || pending}
                    onClick={() => {
                      if (confirm("Comprar " + x.label + " por " + x.price + " EC?"))
                        run("buy", x.offer + ":" + x.price);
                    }}
                  >
                    Comprar · {x.price.toLocaleString("pt-BR")} EC
                  </button>
                </div>
              )) ?? <p>Nenhuma oferta nesta página.</p>}
              {pages(data.market?.length ?? 0)}
            </>
          )}
        </article>
      )}
    </>
  );
}
