import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, KeyRound, Mail, Scroll, Orbit, DoorOpen, Gift } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { CosmeticPreview } from "@/components/cosmetics/CosmeticPreview";
import { UserAvatar } from "@/components/UserAvatar";
import { useSession, useProfile } from "@/hooks/useAuth";
import { SupremeAtmosphere } from "@/components/cosmetics/SupremeArt";
import { ballHouses } from "@/lib/supreme";
import { hasEffect, useVisibleAnim, KIND_LABEL, RARITY_LABEL } from "@/lib/cosmetics";
import { equipPieces, refreshCosmetics } from "@/lib/cosmetic-collections";
import { uploadAvatar, validateAvatar } from "@/lib/media";
import {
  dateAt,
  metricNames,
  summary,
  tickets,
  type Controls,
  type Home,
  type Piece,
  type Rule,
} from "./api";

export function Goals({ home, run, live, busy, kind }: { kind: string } & Controls) {
  return (
    <div className="ball-grid">
      {home.rules
        .filter((r) => r.kind === kind)
        .map((r) => {
          const metric = r.spec.metric || "",
            n = home.metrics[metric] ?? 0,
            goal = r.spec.goal ?? 1;
          const done = home.log.some((x) => x.ref === r.id);
          return (
            <article key={r.id}>
              <small>
                {dateAt(home.start, r.day)} · {metricNames[metric]}
              </small>
              <h3>{r.name}</h3>
              <p>{r.body}</p>
              <strong>{summary(home, r.spec)}</strong>
              <progress value={Math.min(n, goal)} max={goal} aria-label={r.name} />
              <span>
                {n} / {goal} {metricNames[metric]}
              </span>
              <button
                disabled={!live || busy || done || home.day < r.day || n < goal}
                onClick={() => void run(kind, r.id)}
              >
                {done ? "Conquistado" : "Resgatar"}
              </button>
            </article>
          );
        })}
    </div>
  );
}
export function Activities(props: Controls & { tab: string; name: string }) {
  const { home, run, live, busy, tab } = props;
  const rules = (kind: string) => home.rules.filter((r) => r.kind === kind);
  const [current, select] = useState(""),
    [moving, spin] = useState("");
  const done = (r: Rule) => home.log.some((l) => l.ref === r.id);
  if (tab === "Salão")
    return (
      <>
        <h2>Missões do palácio</h2>
        <Goals {...props} kind="mission" />
        <h2>Caça aos personagens</h2>
        <p>Visite as páginas indicadas pelas pistas e toque no pequeno retrato que aparecer.</p>
        <div className="ball-grid">
          {rules("hunt").map((r) => (
            <article key={r.id}>
              <small>{dateAt(home.start, r.day)}</small>
              <h3>{r.name}</h3>
              <p>{r.body}</p>
              <strong>{done(r) ? "Encontrado" : summary(home, r.spec)}</strong>
            </article>
          ))}
        </div>
      </>
    );
  if (tab === "Biblioteca") {
    const puzzles = rules("riddle");
    const puzzle = puzzles.find((r) => r.id === current);
    return (
      <>
        <h2>A Biblioteca Secreta</h2>
        <p>Explore a sala. Escolha um símbolo e decifre o segredo que ele guarda.</p>
        <div className="ball-library">
          {puzzles.map((r, i) => {
            const Icon = [BookOpen, Scroll, DoorOpen][i] ?? KeyRound;
            return (
              <button
                key={r.id}
                aria-label={r.name}
                aria-pressed={r.id === current}
                style={{
                  left: ([19, 76, 50][i] ?? 10 + ((37 * i) % 80)) + "%",
                  top: ([71, 40, 55][i] ?? 15 + ((53 * i) % 70)) + "%",
                }}
                onClick={() => select(r.id)}
              >
                <Icon />
              </button>
            );
          })}
        </div>
        <div className="ball-strip">
          {puzzles.map((r) => (
            <button key={r.id} onClick={() => select(r.id)}>
              {r.name} {done(r) ? "✓" : ""}
            </button>
          ))}
        </div>
        {puzzle && (
          <article key={puzzle.id}>
            <small>
              {dateAt(home.start, puzzle.day)} · {summary(home, puzzle.spec)}
            </small>
            <h3>{puzzle.name}</h3>
            {home.day >= puzzle.day && (
              <>
                <p>{puzzle.body}</p>
                <details>
                  <summary>Ler a pista</summary>
                  {puzzle.spec.hint}
                </details>
              </>
            )}
            {done(puzzle) ? (
              <strong>Segredo descoberto</strong>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void run("riddle", puzzle.id, {
                    value: new FormData(e.currentTarget).get("word"),
                  });
                }}
              >
                <input
                  aria-label="Resposta"
                  placeholder="Sua resposta"
                  name="word"
                  maxLength={64}
                  required
                />
                <button disabled={busy || !live || home.day < puzzle.day}>Decifrar</button>
              </form>
            )}
          </article>
        )}
        <h2>Tesouros escondidos</h2>
        <p>
          Ao resolver os três enigmas, resgate a missão O segredo dos sábios no Salão. Abra os baús
          no Portal.
        </p>
      </>
    );
  }
  if (tab === "Correio")
    return (
      <>
        <h2>Correio Real</h2>
        <p>
          Abra as cartas para receber os presentes. Cupons são aplicados automaticamente na próxima
          compra.
        </p>
        <div className="ball-grid">
          {rules("letter").map((r) => {
            const letter = home.mail.find((m) => m.letter === r.id);
            return (
              <article key={r.id}>
                <Mail className={letter?.opened ? "" : "ball-envelope"} />
                <small>{dateAt(home.start, r.day)}</small>
                <h3>{r.name}</h3>
                {letter?.opened ? (
                  <>
                    <p>{r.body.replaceAll("{nome}", props.name)}</p>
                    <strong>{summary(home, r.spec)}</strong>
                  </>
                ) : (
                  <button
                    disabled={busy || !live || !letter}
                    onClick={() => void run("letter", r.id)}
                  >
                    {letter ? "Abrir envelope" : "Lacrada"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </>
    );
  return (
    <>
      <h2>O Portal dos Desejos</h2>
      <p>
        Cada giro ou baú usa uma tentativa recebida no evento. Um item repetido permanece uma única
        vez no inventário. Os Cristais do sorteio são sempre creditados.
      </p>
      <div className="ball-grid">
        {rules("draw")
          .sort((a, b) => a.day - b.day)
          .map((r) => {
            const token = r.spec.token,
              spent = home.log.filter((l) => l.kind === "draw" && l.token === token).length;
            const free =
              home.log.reduce(
                (s, l) =>
                  s +
                  (l.kind === "draw"
                    ? 0
                    : l.token === token
                      ? 1
                      : token === "spin" && l.token === "double"
                        ? 2
                        : 0),
                0,
              ) - spent;
            const drops = r.spec.drops ?? [],
              total = drops.reduce((s, x) => s + x.weight, 0);
            return (
              <article key={r.id}>
                <small>
                  {dateAt(home.start, r.day)} · {free} disponíveis
                </small>
                <div className={"ball-wheel " + (moving === r.id ? "rolling" : "")}>
                  {token === "spin" ? <Orbit /> : <Gift />}
                </div>
                <h3>{r.name}</h3>
                {r.spec.items?.length ? (
                  <strong>Garantido · {summary(home, { items: r.spec.items })}</strong>
                ) : null}
                <details>
                  <summary>Probabilidades</summary>
                  {drops.map((x, i) => (
                    <p key={i}>
                      {x.rarity} ·{" "}
                      {((100 * x.weight) / total).toLocaleString("pt-BR", {
                        maximumFractionDigits: 3,
                      })}
                      % — {summary(home, x)}
                    </p>
                  ))}
                </details>
                <button
                  disabled={busy || !!moving || !live || home.day < r.day || free < 1}
                  onClick={async () => {
                    spin(r.id);
                    await Promise.all([
                      run("draw", r.id, { turn: spent + 1 }),
                      new Promise((resolve) => setTimeout(resolve, 1300)),
                    ]);
                    spin("");
                  }}
                >
                  {token === "spin" ? "Girar" : "Abrir baú"}
                </button>
              </article>
            );
          })}
      </div>
      <History home={home} draws />
    </>
  );
}
export function History({ home, draws = false }: { home: Home; draws?: boolean }) {
  const rows = home.log.filter((l) => !draws || l.kind === "draw");
  return (
    <>
      <h2>{draws ? "Resultados" : "Extrato de Cristais"}</h2>
      {!rows.length && <p>Ainda não há registros.</p>}
      {rows.map((l) => (
        <div className="ball-row" key={l.ref}>
          <div>
            <small>
              {new Date(l.stamp).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
            </small>
            <h3>
              {l.label} {l.kind === "draw" || l.kind === "poll" ? l.result : ""}
            </h3>
            <p>
              {summary(home, { items: l.items })}{" "}
              {l.kind !== "draw" && l.token ? tickets[l.token] : ""}
            </p>
          </div>
          <b>
            {l.amount > 0 ? "+" : ""}
            {l.amount}
          </b>
        </div>
      ))}
    </>
  );
}
function Preview({ piece: p }: { piece: Piece }) {
  return (
    <div className="ball-preview">
      <CosmeticPreview
        {...p}
        frameCategory={p.frame_category}
        mediaUrl={p.media_url}
        mediaPath={p.media_path}
        mediaType={p.media_type}
      />
    </div>
  );
}
export function Gallery({ uid, home, run, busy, live }: Controls) {
  const [filter, set] = useState("Conjuntos");
  const qc = useQueryClient();
  const balance = home.log.reduce((s, l) => s + l.amount, 0);
  const discount = home.log.reduce(
    (s, l) =>
      s +
      (l.token === "used"
        ? -Number(l.result)
        : l.token?.startsWith("discount:")
          ? Number(l.token.slice(9))
          : 0),
    0,
  );
  const equip = useMutation({
    mutationFn: async (input: { piece: Piece; photo: boolean } | Piece[]) => {
      if (Array.isArray(input)) {
        if (input.length !== 8 || input.some((i) => !i.owned)) throw Error();
        await equipPieces(uid, input);
      } else {
        const { piece, photo } = input;
        if (!piece.owned) throw Error();
        if (photo) {
          const src =
            piece.slug === "ball-iris" ? "/anniversary/iris.webp" : "/collections/lua.png";
          if (!window.confirm("Substituir a foto do perfil por este retrato?")) return;
          const blob = await (await fetch(src)).blob();
          const file = new File([blob], "retrato." + src.split(".").pop(), { type: blob.type });
          if (validateAvatar(file)) throw Error();
          await uploadAvatar(uid, file, null);
        } else await equipPieces(uid, [piece]);
      }
      await Promise.all([refreshCosmetics(qc), qc.invalidateQueries({ queryKey: ["ball", uid] })]);
    },
  });
  return (
    <>
      <h2>Galeria real</h2>
      <div className="ball-strip">
        {["Conjuntos", "Loja", "Meu acervo", "Royal Masquerade", "Memórias da Celebração"].map(
          (f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => set(f)}>
              {f}
            </button>
          ),
        )}
      </div>
      {equip.isError && <p role="alert">Não foi possível equipar. Tente novamente.</p>}
      {equip.isSuccess && <p role="status">Inventário atualizado.</p>}
      {filter === "Conjuntos" ? (
        <div className="ball-sets">
          {ballHouses.map((house) => {
            const id = "supreme-" + house;
            const rule = home.rules.find((r) => r.id === id);
            const pieces = home.items.filter((i) => i.collection_slug === id);
            if (pieces.length !== 8) return null;
            const owned = pieces.every((i) => i.owned),
              equipped = pieces.every((i) => i.equipped);
            const price = Math.max(0, (rule?.spec.price ?? 0) - discount);
            const available = rule?.active && live && home.day >= rule.day;
            const complete =
              rule?.spec.items?.length === 8 &&
              pieces.every((i) => rule.spec.items?.includes(i.slug));
            return (
              <article key={id} data-domain={house}>
                <SetPortrait house={house} pieces={pieces} />
                <div className="ball-set-copy">
                  <small>Mítico · 8 peças permanentes</small>
                  <h3>{rule?.name ?? pieces.find((i) => i.kind === "title")?.name}</h3>
                  <p>{rule?.body}</p>
                  <details>
                    <summary>Ver as oito peças</summary>
                    {pieces.map((i) => (
                      <p key={i.slug}>
                        <b>{KIND_LABEL[i.kind]}</b> · {i.name}
                      </p>
                    ))}
                  </details>
                  {owned ? (
                    <button
                      disabled={equipped || equip.isPending}
                      onClick={() => equip.mutate(pieces)}
                    >
                      {equipped ? "Conjunto equipado" : "Equipar conjunto"}
                    </button>
                  ) : rule && complete ? (
                    <>
                      <p>
                        {dateAt(home.start, rule.day)} · {price} Cristais{" "}
                        {discount > 0 ? "com desconto" : ""}
                      </p>
                      <button
                        disabled={!available || busy || balance < price}
                        onClick={() => void run("shop", id, { quote: price })}
                      >
                        {!available
                          ? home.day > 6
                            ? "Resgate encerrado"
                            : "Ainda indisponível"
                          : balance < price
                            ? "Faltam " + (price - balance) + " Cristais"
                            : "Resgatar por " + price + " Cristais"}
                      </button>
                    </>
                  ) : (
                    <p>Resgate indisponível</p>
                  )}
                </div>
              </article>
            );
          })}
          {!home.items.some((i) => i.slug.startsWith("supreme-")) && (
            <p>As coleções do baile ainda não estão disponíveis.</p>
          )}
        </div>
      ) : filter === "Loja" ? (
        <>
          <p>
            Loja temporária · {discount} Cristais de desconto disponíveis. Pacotes têm preço fixo
            mesmo que você já possua parte dos itens.
          </p>
          <div className="ball-grid">
            {home.rules
              .filter((r) => r.kind === "shop" && !ballHouses.some((h) => r.id === "supreme-" + h))
              .map((r) => {
                const pieces = home.items.filter((i) => r.spec.items?.includes(i.slug)),
                  price = Math.max(0, (r.spec.price ?? 0) - discount);
                const owned = pieces.every((p) => p.owned) || home.log.some((l) => l.ref === r.id);
                return (
                  <article key={r.id}>
                    <small>
                      {dateAt(home.start, r.day)} ·{" "}
                      {pieces.map((p) => RARITY_LABEL[p.rarity]).join(" / ")}
                    </small>
                    <div className="ball-bundle">
                      {pieces.map((p) => (
                        <Preview key={p.id} piece={p} />
                      ))}
                    </div>
                    <h3>{r.name}</h3>
                    <p>{r.body}</p>
                    <strong>{summary(home, r.spec)}</strong>
                    <button
                      disabled={
                        owned ||
                        !live ||
                        home.day < r.day ||
                        price > balance ||
                        busy ||
                        pieces.length !== r.spec.items?.length
                      }
                      onClick={() => void run("shop", r.id, { quote: price })}
                    >
                      {owned ? "No acervo" : `Comprar · ${price} Cristais`}
                    </button>
                  </article>
                );
              })}
          </div>
        </>
      ) : (
        <>
          <p>
            As peças ficam disponíveis em <Link to="/personalizar">Personalizar</Link>. Equipar
            substitui a peça desse tipo. Um banner de coleção desativa o banner pessoal.
          </p>
          {filter === "Meu acervo" && !home.items.some((i) => i.owned) && (
            <p>Abra um presente para iniciar sua coleção.</p>
          )}
          <div className="ball-grid">
            {home.items
              .filter((i) =>
                filter === "Meu acervo"
                  ? i.owned
                  : i.collection_slug ===
                    (filter === "Royal Masquerade" ? "royal-masquerade" : "memorias-celebracao"),
              )
              .map((p) => (
                <article key={p.id}>
                  <small>
                    {KIND_LABEL[p.kind]} · {RARITY_LABEL[p.rarity]}
                  </small>
                  <Preview piece={p} />
                  <h3>{p.name}</h3>
                  <button
                    disabled={equip.isPending || !p.owned || p.equipped}
                    onClick={() => equip.mutate({ piece: p, photo: false })}
                  >
                    {p.equipped ? "Equipado" : p.owned ? "Equipar" : "Não adquirido"}
                  </button>
                  {p.owned && ["ball-iris", "ball-moon"].includes(p.slug) && (
                    <button
                      disabled={equip.isPending}
                      onClick={() => equip.mutate({ piece: p, photo: true })}
                    >
                      Usar como avatar
                    </button>
                  )}
                </article>
              ))}
          </div>
        </>
      )}
    </>
  );
}

function SetPortrait({ house, pieces }: { house: (typeof ballHouses)[number]; pieces: Piece[] }) {
  const { user } = useSession();
  const { data } = useProfile(user);
  const { ref, pausedClass } = useVisibleAnim<HTMLDivElement>();
  const border = pieces.find((i) => i.kind === "border");
  return (
    <div className={"ball-portrait " + pausedClass} ref={ref}>
      <SupremeAtmosphere house={house} active={!pausedClass} compact />
      <UserAvatar
        username={data?.username || "Leitor"}
        avatarPath={data?.avatar_path}
        avatarUrl={data?.avatar_url}
        size={100}
        previewFrame={pieces.find((i) => i.kind === "frame") ?? null}
        previewIcon={pieces.find((i) => i.kind === "badge") ?? null}
        previewAura={
          border && hasEffect(border.effect)
            ? { effect: border.effect, color: border.preview, animation: border.animation }
            : null
        }
      />
      <strong>{data?.display_name || data?.username || "Leitor"}</strong>
    </div>
  );
}
