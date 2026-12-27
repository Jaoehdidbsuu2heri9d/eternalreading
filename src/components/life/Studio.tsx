import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { motifs, type Studio, type Action } from "./api";
import { Look } from "./Visuals";
export function Workshop({ d, act, market }: { d: Studio; act: Action; market: boolean }) {
  const [look, change] = useState({
    title: "Lua violeta",
    motif: "moon",
    hue: 265,
    accent: 185,
    speed: 8,
    signature: "Entre páginas e estrelas",
  });
  const candidates = d.items.filter((x) => x.state === "market" && !x.owned);
  const inventory = d.items.filter((x) => x.owned || x.mine);
  const available = market
    ? [...candidates, ...d.items.filter((x) => x.state === "shop" && !x.mine && !x.owned)]
    : [...inventory, ...d.items.filter((x) => x.state === "review" && d.admin && !x.mine)];
  return (
    <>
      {market ? (
        <div className="panel space-y-3">
          <h2 className="text-xl font-black">O mercador das marés</h2>
          <p>
            {d.visiting
              ? d.tickets
                ? "“Uma lembrança repetida? Posso trocar por algo novo.”"
                : "“Veja o que trouxe para sua coleção.”"
              : "“Volto na sexta. Guarde um lugar no seu inventário.”"}
          </p>
          <p className="text-sm">
            Sexta a domingo · horário de Brasília. Três ofertas por semana. A galeria da comunidade
            abre todos os dias.
          </p>
          <p>
            {d.balance} EC · {d.tickets} duplicatas de baús disponíveis para troca
          </p>
          <Link className="chip" to="/loja">
            Loja principal
          </Link>
        </div>
      ) : (
        <form
          className="panel space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            act("save", look);
          }}
        >
          <h2 className="text-xl font-black">Ateliê de perfil</h2>
          <Look
            art={{ ...look, id: "", state: "", owned: true, mine: true, price: 0 }}
            name="Seu nome"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Nome do visual
              <input
                value={look.title}
                required
                minLength={2}
                maxLength={38}
                onChange={(e) => change({ ...look, title: e.target.value })}
              />
            </label>
            <label>
              Assinatura dos comentários
              <input
                maxLength={48}
                value={look.signature}
                onChange={(e) => change({ ...look, signature: e.target.value })}
              />
            </label>
            {(["hue", "accent", "speed"] as const).map((k) => (
              <label key={k}>
                {k === "hue"
                  ? "Moldura e início do gradiente"
                  : k === "accent"
                    ? "Banner e partículas"
                    : "Duração da volta em segundos"}{" "}
                · {look[k]}
                <input
                  type="range"
                  min={k === "speed" ? 2 : 0}
                  max={k === "speed" ? 12 : 359}
                  value={look[k]}
                  onChange={(e) => change({ ...look, [k]: Number(e.target.value) })}
                />
              </label>
            ))}
            <div className="rail">
              {Object.entries(motifs).map(([key, mark]) => (
                <button
                  type="button"
                  className="chip"
                  key={key}
                  aria-pressed={look.motif === key}
                  onClick={() => change({ ...look, motif: key })}
                >
                  {mark}
                </button>
              ))}
            </div>
          </div>
          <button className="cta">Salvar visual</button>
          <p className="text-sm text-muted-foreground">
            O visual inclui cartão, banner, moldura, nome em gradiente, partículas e assinatura.
            Envie à curadoria para aparecer na loja.
          </p>
        </form>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {available.map((a) => (
          <section className="panel space-y-3" key={a.id}>
            <h3 className="font-bold">
              {a.title} ·{" "}
              {a.state === "market"
                ? "Mercador"
                : a.state === "shop"
                  ? "Comunidade"
                  : a.state === "review"
                    ? "Em análise"
                    : a.state === "rejected"
                      ? "Recusado"
                      : "Pessoal"}
            </h3>
            <Look art={a} name="Eternal" />
            <div className="rail">
              {(a.mine || a.owned) && (
                <button
                  className="chip"
                  onClick={() => act("equip", { id: d.equipped === a.id ? null : a.id })}
                >
                  {d.equipped === a.id ? "Desequipar" : "Equipar"}
                </button>
              )}
              {a.mine && (
                <button
                  className="chip"
                  onClick={() => {
                    change({
                      title: a.title,
                      hue: a.hue,
                      accent: a.accent,
                      motif: a.motif,
                      speed: a.speed,
                      signature: a.signature,
                    });
                    window.scrollTo(0, 0);
                  }}
                >
                  Criar variação
                </button>
              )}
              {a.mine && ["private", "rejected"].includes(a.state) && (
                <>
                  <button className="chip" onClick={() => act("review", { id: a.id })}>
                    Enviar à curadoria
                  </button>
                  <button
                    className="chip"
                    onClick={() => {
                      if (confirm("Excluir visual?")) act("remove", { id: a.id });
                    }}
                  >
                    Excluir
                  </button>
                </>
              )}
              {market && (
                <>
                  <button
                    className="cta"
                    disabled={(a.state === "market" && !d.visiting) || d.balance < a.price}
                    onClick={() => {
                      if (confirm("Adquirir " + a.title + " por " + a.price + " EC?"))
                        act("buy", { id: a.id });
                    }}
                  >
                    {a.price ? a.price + " EC" : "Grátis"} · Adquirir
                  </button>
                  {a.state === "market" && (
                    <button
                      className="chip"
                      disabled={!d.visiting || d.tickets < 1}
                      onClick={() => {
                        if (confirm("Trocar uma duplicata de baú por este visual?"))
                          act("trade", { id: a.id });
                      }}
                    >
                      Trocar duplicata
                    </button>
                  )}
                </>
              )}
            </div>
            {d.admin && a.state === "review" && (
              <form
                className="rail"
                onSubmit={(e) => {
                  e.preventDefault();
                  act("approve", {
                    id: a.id,
                    price: Number(new FormData(e.currentTarget).get("price")),
                  });
                }}
              >
                <label>
                  Preço em EC
                  <input type="number" name="price" min={0} max={5000} required />
                </label>
                <button className="cta">Aprovar na loja</button>
                <button type="button" className="chip" onClick={() => act("reject", { id: a.id })}>
                  Recusar
                </button>
              </form>
            )}
          </section>
        ))}
      </div>
      {!available.length && (
        <p>
          {market ? "Você já tem todos os visuais em oferta." : "Suas criações aparecerão aqui."}
        </p>
      )}
    </>
  );
}
