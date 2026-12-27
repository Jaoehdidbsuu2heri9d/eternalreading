import { useState } from "react";
import { crests, date, type Family, type BondsData, type Action, type Member } from "./api";
const manors = ["Cidadela lunar", "Palácio do sol", "Fortaleza dos pinheiros"];
function Manor({ style, crest, color }: { style: number; crest: number; color: number }) {
  return (
    <svg
      viewBox="0 0 520 140"
      className="w-full rounded-2xl"
      style={{ background: "linear-gradient(hsl(" + color + " 52% 24%),#0c1021)" }}
      aria-label={manors[style]}
    >
      <circle cx={style === 1 ? 260 : 115} cy={64} r={50} fill="#ffe5a0" />
      <path d="M0 100L90 43 180 120 400 50 520 111V140H0Z" fill="#12142b" opacity=".7" />
      {[90, 150, 202, 260, 318, 370, 430].map((x, i) => {
        const y = 30 + Math.abs(i - 3) * 18;
        return (
          <g key={x} transform={"translate(" + x + "," + y + ")"} fill="#090c1c">
            <rect x="-27" width="54" height="120" />
            {style === 1 ? (
              <path d="M-28 3Q0 -44 28 3Z" />
            ) : style === 2 ? (
              <path d="M-30 4V-10H-18V-4H-6V-10H6V-4H18V-10H30V4Z" />
            ) : (
              <path d="M-34 3L0 -28 34 3Z" />
            )}
            {[-14, 0, 14].map((w) => (
              <rect key={w} x={w - 2} y="12" width="4" height="10" fill="#ffdd89" />
            ))}
          </g>
        );
      })}
      <text x="260" y="106" textAnchor="middle" fontSize="44" fill="#ffdf8d">
        {crests[crest]}
      </text>
    </svg>
  );
}
export function Dynasty({
  uid,
  data: d,
  friends,
  act,
}: {
  uid: string;
  data: Family;
  friends: BondsData["friends"];
  act: Action;
}) {
  const [color, set] = useState(248),
    [crest, choose] = useState(0),
    [manor, build] = useState(0);
  const h = d.house,
    chief = uid === d.leader;
  if (!h)
    return (
      <>
        {d.invites.map((i) => (
          <div className="panel rail" key={i.id}>
            Casa {i.surname}
            <button className="cta" onClick={() => act("join", { id: i.id })}>
              Entrar
            </button>
            <button className="chip" onClick={() => act("decline", { id: i.id })}>
              Recusar
            </button>
          </div>
        ))}
        <form
          className="panel space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            act("found", {
              name: String(new FormData(e.currentTarget).get("name")),
              color,
              crest,
              manor,
            });
          }}
        >
          <h2 className="text-xl font-bold">Fundar uma dinastia</h2>
          <Manor style={manor} color={color} crest={crest} />
          <label>
            Sobrenome exclusivo
            <input name="name" required minLength={3} maxLength={24} />
          </label>
          <label>
            Mansão da família
            <select value={manor} onChange={(e) => build(Number(e.target.value))}>
              {manors.map((v, i) => (
                <option value={i} key={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cor da casa
            <input
              type="range"
              min={0}
              max={359}
              value={color}
              onChange={(e) => set(Number(e.target.value))}
            />
          </label>
          <div className="rail">
            {crests.map((c, i) => (
              <button
                type="button"
                key={c}
                className="chip"
                aria-pressed={crest === i}
                onClick={() => choose(i)}
              >
                {c}
              </button>
            ))}
          </div>
          <button className="cta">Fundar família</button>
        </form>
      </>
    );
  const levels = new Map<string, number>();
  return (
    <>
      <section className="panel space-y-3">
        <Manor color={h.color} crest={h.crest} style={h.manor} />
        <h2 className="text-2xl font-bold">
          {crests[h.crest]} Casa {h.surname}
        </h2>
        <p>
          {manors[h.manor]} · {d.members.length} integrantes
        </p>
        <h3 className="font-bold">Árvore da família</h3>
        {d.members.map((m: Member) => {
          const level = m.mentor ? (levels.get(m.mentor) ?? 0) + 1 : 0;
          levels.set(m.uid, level);
          return (
            <div
              className="rail border-l border-primary pl-2"
              key={m.uid}
              style={{ marginLeft: Math.min(level, 5) * 14 }}
            >
              <span>
                {m.mentor ? "↳ " : ""}
                {m.name} {m.uid === d.leader ? "· Líder" : ""}{" "}
                {m.heirloom !== null ? "· Herdeiro " + crests[m.heirloom] : ""}
              </span>
              {m.mentor && <small>Ramo de {d.members.find((a) => a.uid === m.mentor)?.name}</small>}
              {chief && m.uid !== uid && m.heirloom === null && (
                <button className="chip" onClick={() => act("inherit", { peer: m.uid })}>
                  Legar insígnia
                </button>
              )}
            </div>
          );
        })}
        {friends.length > 0 ? (
          <form
            className="rail"
            onSubmit={(e) => {
              e.preventDefault();
              act("adopt", { peer: String(new FormData(e.currentTarget).get("peer")) });
            }}
          >
            <label>
              Amigo
              <select name="peer">
                {friends.map((f) => (
                  <option key={f.peer} value={f.peer}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="chip">Convidar para meu ramo</button>
          </form>
        ) : (
          <p>Adicione amigos para convidá-los.</p>
        )}
      </section>
      <section className="panel space-y-3">
        <h3 className="font-bold">Rivalidade amistosa</h3>
        <p>
          Vence a família com mais capítulos confirmados em sete dias. Participam os membros
          presentes no aceite.
        </p>
        {chief && (
          <form
            className="rail"
            onSubmit={(e) => {
              e.preventDefault();
              act("rival", { name: String(new FormData(e.currentTarget).get("name")) });
            }}
          >
            <label>
              Sobrenome rival
              <input name="name" required />
            </label>
            <button className="chip">Desafiar</button>
          </form>
        )}
        {d.duels.map((x) => (
          <div className="rail" key={x.id}>
            Contra {x.surname} ·{" "}
            {x.starts ? (
              <span>
                {x.ours} × {x.theirs} · início em {date(x.starts)}
              </span>
            ) : chief ? (
              <>
                {!x.home && (
                  <button className="cta" onClick={() => act("duel", { id: x.id })}>
                    Aceitar
                  </button>
                )}
                <button className="chip" onClick={() => act("cancel", { id: x.id })}>
                  Cancelar
                </button>
              </>
            ) : (
              "Pendente"
            )}
          </div>
        ))}
      </section>
      <section className="panel space-y-2">
        <h3 className="font-bold">Crônicas da família</h3>
        {d.log.map((x, i) => (
          <p key={i}>
            {date(x.created)} · {x.entry}
          </p>
        ))}
        <button
          className="chip"
          onClick={() => {
            if (
              confirm(
                "Sair da dinastia? A liderança passa ao membro mais antigo. A saída do último integrante encerra a casa.",
              )
            )
              act("leave");
          }}
        >
          Sair da dinastia
        </button>
      </section>
    </>
  );
}
