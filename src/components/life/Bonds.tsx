import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { date, rings, type Action, type BondsData, type Ring } from "./api";
import { useMotion } from "./Visuals";
function Anniversary({ since }: { since: string }) {
  const [day, month, year] = date(since).split("/");
  const [d, m, y] = date(new Date().toISOString()).split("/");
  return (
    <span>
      {day}/{month} ·{" "}
      {d === day && m === month && year !== y ? "Aniversário hoje!" : "desde " + year}
    </span>
  );
}
function Ceremony({ ring }: { ring: Ring }) {
  const [key, replay] = useState(0);
  return (
    <div key={key} className={"life-ceremony space-y-3 " + useMotion()}>
      <div style={{ color: ["#e6c6ff", "#ffe09c", "#95d8ff", "#ff91ab"][ring.ring] }}>
        <i />
        <i />
      </div>
      <h3 className="font-serif text-2xl">{ring.names}</h3>
      <p>
        Aliança de {rings[ring.ring]} · Nº {ring.serial} · {date(ring.sealed)}
      </p>
      <button className="chip" onClick={() => replay(key + 1)}>
        Rever cerimônia
      </button>
    </div>
  );
}
export function Bonds({ data, uid, act }: { data: BondsData; uid: string; act: Action }) {
  return (
    <>
      <div className="panel space-y-2">
        <h2 className="text-xl font-bold">Laços eternos</h2>
        <p>
          Escolha um amigo ou seu par. O título de melhores amigos aparece nos perfis após o aceite.
          Os casais controlam a visibilidade em Amigos.
        </p>
        <Link className="chip" to="/amigos">
          Gerenciar amizades e casais
        </Link>
      </div>
      {data.guests.map((r) => (
        <Ceremony key={r.serial} ring={r} />
      ))}
      {data.friends.map((f) => {
        const b = f.bond,
          guests = data.friends.filter((g) => g.id !== f.id);
        return (
          <section key={f.id} className="panel space-y-3">
            <h3 className="font-bold">
              @{f.name} · {f.couple ? "Casal" : "Amizade"} ·{" "}
              <Anniversary since={f.couple || f.since} />
            </h3>
            {!b ? (
              <form
                className="rail"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  act("offer", { id: f.id, ring: Number(fd.get("ring")), wedding: !!f.couple });
                }}
              >
                <label>
                  Joia do laço
                  <select name="ring">
                    {rings.map((r, i) => (
                      <option value={i} key={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="cta">
                  {f.couple ? "Pedir em casamento" : "Propor título de melhores amigos"}
                </button>
              </form>
            ) : (
              <>
                {!b.sealed ? (
                  <div className="rail">
                    <p>
                      {b.wedding ? "Casamento" : "Melhores amigos"} · {rings[b.ring]} ·{" "}
                      {b.proposer === uid ? "Aguardando resposta" : "Convite recebido"}
                    </p>
                    {b.proposer !== uid && (
                      <button className="cta" onClick={() => act("accept", { id: f.id })}>
                        Aceitar
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {b.wedding ? (
                      <Ceremony ring={{ ...b, names: "Você & " + f.name }} />
                    ) : (
                      <p>
                        ✦ Melhores amigos · {rings[b.ring]} #{b.serial}
                      </p>
                    )}
                    {b.wedding &&
                      (!f.visible ? (
                        <p>Ativem a visibilidade do casal em Amigos para convidar pessoas.</p>
                      ) : (
                        guests.length > 0 && (
                          <form
                            className="rail"
                            onSubmit={(e) => {
                              e.preventDefault();
                              act("invite", {
                                id: f.id,
                                peer: String(new FormData(e.currentTarget).get("guest")),
                              });
                            }}
                          >
                            <label>
                              Convidado
                              <select name="guest">
                                {guests.map((g) => (
                                  <option key={g.peer} value={g.peer}>
                                    {g.name}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <button className="chip">Convidar para a cerimônia</button>
                          </form>
                        )
                      ))}
                    <form
                      className="space-y-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        act("memory", {
                          id: f.id,
                          moment: String(new FormData(e.currentTarget).get("moment")),
                        });
                      }}
                    >
                      <label>
                        Álbum privado
                        <input
                          name="moment"
                          maxLength={160}
                          required
                          placeholder="Guarde um momento de vocês"
                        />
                      </label>
                      <button className="chip">Guardar memória</button>
                    </form>
                    {f.album.map((m) => (
                      <div key={m.id} className="text-sm">
                        <strong>
                          {m.username} · {date(m.created)}
                        </strong>
                        <p>{m.moment}</p>
                        <button
                          className="underline"
                          onClick={() => {
                            if (confirm("Apagar esta memória para os dois?"))
                              act("forget", { id: f.id, memory: m.id });
                          }}
                        >
                          Apagar memória
                        </button>
                      </div>
                    ))}
                  </>
                )}
                <button
                  className="chip"
                  onClick={() => {
                    if (
                      !b.sealed ||
                      confirm("Encerrar o laço e apagar o álbum dos dois? A amizade permanece.")
                    )
                      act("undo", { id: f.id });
                  }}
                >
                  {b.sealed ? "Encerrar laço" : "Cancelar convite"}
                </button>
              </>
            )}
          </section>
        );
      })}
    </>
  );
}
