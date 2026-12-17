import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Crown, Gem, ShieldPlus, Swords, X } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { FactionEmblem } from "@/components/FactionEmblem";
import { supabase } from "@/integrations/supabase/client";
import type { FactionWithStats } from "@/lib/faction-api";
import { capacity, league, levelOf, modes, roles, type GuildControls } from "@/lib/guilds";
import "./guilds.css";

const colors = {
  "#FBBF24": "Ouro",
  "#C4B5FD": "Lilás",
  "#67E8F9": "Ciano",
  "#FB7185": "Rosa",
  "#6EE7B7": "Jade",
  "#93C5FD": "Azul",
};
const emblems = { flame: "Chama", moon: "Lua", portal: "Portal", raven: "Corvo" };
const banners = [
  ["stars", "Céu noturno", 0],
  ["dawn", "Aurora", 0],
  ["tide", "Mar de jade", 0],
  ["eclipse", "Eclipse", 30],
  ["inferno", "Inferno", 50],
] as const;
const field = "w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 text-base";
const panel = "min-w-0 space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5";
const hint = "text-xs leading-relaxed text-muted-foreground";
type Props = { guild: GuildControls; f: FactionWithStats };
export function GuildEditor({ guild, f }: { guild: GuildControls; f?: FactionWithStats }) {
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState(f?.accent_color ?? "#C4B5FD");
  const [emblem, setEmblem] = useState(f?.emblem ?? "moon");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant={f ? "outline" : "primary"}
        disabled={guild.busy}
        onClick={() => setOpen(true)}
      >
        <ShieldPlus size={17} />
        {f ? "Editar guilda" : "Fundar guilda"}
      </Button>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl p-5">
        <DialogTitle>{f ? "Editar " + f.name : "Funde sua guilda"}</DialogTitle>
        <DialogDescription>
          {f
            ? "Mude as regras, o acesso ou a identidade do grupo."
            : "Criação gratuita. Escolha um nome e uma sigla permanentes. Você começa com 15 vagas."}
        </DialogDescription>
        <form
          className="grid min-w-0 gap-4 text-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const payload = Object.fromEntries(Array.from(form, ([k, v]) => [k, String(v).trim()]));
            if (
              await guild.run(f ? "edit" : "create", f?.slug ?? "", { ...payload, color, emblem })
            )
              setOpen(false);
          }}
        >
          {!f && (
            <div className="grid grid-cols-[1fr_5.5rem] gap-2">
              <label className="min-w-0">
                Nome
                <input
                  className={field}
                  name="name"
                  required
                  minLength={3}
                  maxLength={32}
                  placeholder="Orvalho Lunar"
                />
              </label>
              <label>
                Sigla
                <input
                  className={field + " uppercase"}
                  required
                  name="tag"
                  placeholder="LUA"
                  pattern="[a-zA-Z0-9]{2,5}"
                  maxLength={5}
                  title="2 a 5 letras ou números"
                />
              </label>
            </div>
          )}
          <fieldset>
            <legend className="mb-2">Brasão</legend>
            <div className="flex flex-wrap gap-2">
              {Object.entries(emblems).map(([key, title]) => (
                <button
                  type="button"
                  key={key}
                  title={title}
                  aria-label={title}
                  aria-pressed={emblem === key}
                  className="rounded-2xl aria-pressed:ring-2"
                  style={{ color }}
                  onClick={() => setEmblem(key)}
                >
                  <FactionEmblem
                    faction={{ emblem: key, accent_color: color }}
                    className="size-12"
                  />
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1">Cor da guilda</legend>
            <div className="flex flex-wrap">
              {Object.entries(colors).map(([key, title]) => (
                <button
                  type="button"
                  className="grid size-10 place-items-center"
                  key={key}
                  aria-label={title}
                  aria-pressed={key === color}
                  onClick={() => setColor(key)}
                >
                  <span
                    className={
                      "size-6 rounded-full " +
                      (color === key ? "ring-2 ring-white ring-offset-2 ring-offset-card" : "")
                    }
                    style={{ background: key }}
                  />
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            Entrada
            <select name="mode" className={field} defaultValue={f?.admission ?? "open"}>
              {Object.entries(modes).map(([v, title]) => (
                <option key={v} value={v}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Apresentação
            <textarea
              required
              minLength={3}
              maxLength={280}
              name="text"
              defaultValue={f?.description}
              className={field}
            />
          </label>
          <label>
            Regras da guilda
            <textarea maxLength={600} name="rules" defaultValue={f?.lore} className={field} />
          </label>
          <Button disabled={guild.busy}>
            {guild.busy ? "Salvando…" : f ? "Salvar alterações" : "Confirmar fundação"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function GuildAdmission({
  guild,
  f,
  join,
}: {
  guild: GuildControls;
  f: FactionWithStats;
  join: () => void;
}) {
  const kind = guild.center?.inbox?.[f.slug];
  if (kind === "blocked") return <p className={hint}>Entrada indisponível.</p>;
  if (kind === "request")
    return (
      <Button variant="outline" disabled={guild.busy} onClick={() => guild.run("decline", f.slug)}>
        Cancelar pedido
      </Button>
    );
  if (kind === "invite")
    return (
      <div className="flex flex-wrap gap-2">
        <Button onClick={join}>Aceitar convite</Button>
        <Button
          variant="outline"
          disabled={guild.busy}
          onClick={() => guild.run("decline", f.slug)}
        >
          Recusar
        </Button>
      </div>
    );
  if (!f.official && f.memberCount >= capacity(levelOf(f.guild_xp ?? 0)))
    return <p className={hint}>Sem vagas</p>;
  if (f.admission === "invite") return <p className={hint}>Somente por convite</p>;
  if (f.admission === "request")
    return (
      <Button disabled={guild.busy} onClick={() => guild.run("request", f.slug)}>
        Solicitar entrada
      </Button>
    );
  return <Button onClick={join}>Entrar em {f.short_name}</Button>;
}
export function GuildQuarters({ guild, f }: Props) {
  const [view, setView] = useState("Conversa");
  const c = guild.center;
  if (!c || c.slug !== f.slug) return null;
  const level = levelOf(f.guild_xp ?? 0);
  const leader = ["founder", "deputy"].includes(c.role) || (c.moderator && !!f.official);
  const staff = leader || c.role === "officer";
  const run = (action: string, data?: Record<string, string>) => guild.run(action, f.slug, data);
  const confirmed = (message: string, action: string, data?: Record<string, string>) => {
    if (window.confirm(message)) void run(action, data);
  };
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong style={{ color: f.accent_color }}>
          [{f.guild_tag}] {roles[c.role]} · {league(level)}
        </strong>
        <span className="inline-flex items-center gap-1 text-sm">
          <Gem size={15} className="text-cyan-300" />
          {c.treasury} cristais
        </span>
      </div>
      {c.notice && (
        <div className="break-words rounded-xl border border-amber-300/30 bg-amber-300/5 p-3 text-sm">
          <strong className="block text-amber-200">Mural</strong>
          {c.notice}
        </div>
      )}
      <div className="flex flex-wrap gap-1">
        {["Conversa", "Membros", "Tesouro", "Histórico", "Gestão"].map((name) => (
          <Button
            key={name}
            size="sm"
            variant={view === name ? "secondary" : "ghost"}
            aria-pressed={view === name}
            onClick={() => setView(name)}
          >
            {name}
            {name === "Gestão" && c.access?.some((a) => a.kind === "request") ? " •" : ""}
          </Button>
        ))}
      </div>
      <fieldset disabled={guild.busy} className="min-w-0 space-y-3">
        {view === "Conversa" && (
          <form
            className="flex items-center gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const text = String(new FormData(form).get("text"));
              if (await run("chat", { text })) form.reset();
            }}
          >
            <input
              className={field}
              name="text"
              aria-label="Mensagem da guilda"
              placeholder="Escreva para a guilda"
              maxLength={500}
              required
            />
            <Button>Enviar</Button>
          </form>
        )}
        {(view === "Histórico" || view === "Conversa") && (
          <>
            <p className={hint}>
              {view === "Conversa"
                ? "Só integrantes podem ler. Atualização a cada 15 segundos."
                : "Atividades recentes da guilda."}
            </p>
            <ul className="max-h-80 space-y-2 overflow-auto">
              {(c.feed ?? [])
                .filter((x) => x.activity === (view === "Histórico"))
                .map((x) => (
                  <li
                    key={x.id}
                    className="break-words rounded-xl bg-background/60 px-3 py-2 text-sm"
                  >
                    {!x.activity && (x.self || staff || c.moderator) && (
                      <button
                        className="float-right p-2"
                        aria-label="Apagar mensagem"
                        onClick={() => confirmed("Apagar esta mensagem?", "remove", { id: x.id })}
                      >
                        <X size={15} />
                      </button>
                    )}
                    <time className="mr-2 text-xs text-muted-foreground">
                      {new Date(x.sent_at).toLocaleString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                    {x.username && (
                      <strong style={{ color: f.accent_color }}>@{x.username} </strong>
                    )}
                    {x.body}
                  </li>
                ))}
            </ul>
            {!c.feed?.some((x) => x.activity === (view === "Histórico")) && (
              <p className={hint}>Ainda não há registros aqui.</p>
            )}
          </>
        )}
        {view === "Membros" && (
          <>
            <p className={hint}>Maiores contribuições · até 100 integrantes</p>
            {c.members?.map((m, i) => {
              const canManage =
                !m.self &&
                staff &&
                m.role !== "founder" &&
                (c.role === "founder" ||
                  (leader && m.role !== "deputy") ||
                  ["member", "veteran"].includes(m.role));
              const username = m.username;
              return (
                <div
                  className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-sm"
                  key={username}
                >
                  <div className="min-w-0 flex-1 basis-36">
                    <p className="truncate font-semibold">
                      #{i + 1} @{username}
                    </p>
                    <p className={hint}>
                      {roles[m.role]} · {m.points} pts
                    </p>
                  </div>
                  {canManage && (
                    <>
                      {leader && !f.official && (
                        <select
                          aria-label={"Cargo de " + username}
                          className="rounded-lg bg-background p-2"
                          value={m.role}
                          onChange={(e) =>
                            confirmed("Alterar o cargo de @" + username + "?", "rank", {
                              username,
                              role: e.target.value,
                            })
                          }
                        >
                          {Object.entries(roles)
                            .filter(
                              ([r]) => r !== "founder" && (r !== "deputy" || c.role === "founder"),
                            )
                            .map(([r, name]) => (
                              <option key={r} value={r}>
                                {name}
                              </option>
                            ))}
                        </select>
                      )}
                      {c.role === "founder" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            confirmed(
                              "Entregar a liderança a @" + username + "? Você será vice-líder.",
                              "transfer",
                              { username },
                            )
                          }
                        >
                          Transferir
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          confirmed("Remover e bloquear @" + username + "?", "kick", { username })
                        }
                      >
                        Remover
                      </Button>
                    </>
                  )}
                </div>
              );
            })}
          </>
        )}
        {view === "Gestão" && (
          <>
            {leader && !f.official && <GuildEditor guild={guild} f={f} />}
            {staff && (
              <>
                <form
                  className="space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run("notice", { text: String(new FormData(e.currentTarget).get("text")) });
                  }}
                >
                  <label>
                    Aviso do mural
                    <textarea
                      name="text"
                      key={c.notice}
                      defaultValue={c.notice}
                      className={field}
                      maxLength={350}
                    />
                  </label>
                  <Button variant="outline">Salvar aviso</Button>
                </form>
                <form
                  className="flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    if (
                      await run("invite", {
                        username: String(new FormData(form).get("username"))
                          .trim()
                          .replace(/^@/, ""),
                      })
                    )
                      form.reset();
                  }}
                >
                  <input
                    name="username"
                    required
                    className={field}
                    aria-label="Nome de usuário"
                    placeholder="@leitor"
                  />
                  <Button>Convidar</Button>
                </form>
                {c.access?.map(({ kind, username }) => (
                  <div key={username} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="break-all">
                      @{username} ·{" "}
                      {kind === "blocked"
                        ? "Bloqueado"
                        : kind === "invite"
                          ? "Convidado"
                          : "Pedido"}
                    </span>
                    {kind === "request" && (
                      <Button size="sm" onClick={() => run("approve", { username })}>
                        Aprovar
                      </Button>
                    )}
                    {kind !== "blocked" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => run("reject", { username })}
                      >
                        {kind === "request" ? "Recusar" : "Revogar"}
                      </Button>
                    ) : (
                      leader && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => run("unblock", { username })}
                        >
                          Desbloquear
                        </Button>
                      )
                    )}
                  </div>
                ))}
              </>
            )}
            <p className={hint}>
              Ao sair, seus pontos ficam nesta guilda. A premiação em andamento considera sua equipe
              no fim da temporada. Transfira a liderança antes de sair se houver outros membros.
            </p>
            <Button
              variant="danger"
              onClick={() =>
                confirmed(
                  c.role === "founder"
                    ? "Se for o último membro, a guilda será arquivada e a sigla ficará reservada. Sair?"
                    : "Sair desta guilda?",
                  "leave",
                )
              }
            >
              Sair da guilda
            </Button>
          </>
        )}
        {view === "Tesouro" && (
          <>
            <p className={hint}>
              A cada 100 pontos semanais, a guilda recebe 1 cristal. A liderança pode gastar os
              cristais em estandartes permanentes a partir do nível 5.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {banners.map(([key, name, price]) => {
                const cost = c.unlocks.includes(key) ? 0 : price;
                return (
                  <div
                    className="guild-banner flex flex-wrap items-center justify-between gap-2 rounded-xl p-4"
                    data-banner={key}
                    key={key}
                  >
                    <strong>{name}</strong>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!leader || f.banner === key || level < 5 || c.treasury < cost}
                      onClick={() =>
                        cost
                          ? confirmed(
                              "Gastar " + cost + " cristais da guilda em " + name + "?",
                              "banner",
                              { banner: key },
                            )
                          : run("banner", { banner: key })
                      }
                    >
                      {f.banner === key ? "Equipado" : cost ? cost + " cristais" : "Equipar"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </fieldset>
    </section>
  );
}
export function GuildProgress({ guild, f }: Props) {
  const xp = f.guild_xp ?? 0,
    level = levelOf(xp),
    score = guild.center?.slug === f.slug ? guild.center.score : 0;
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl bg-black/35 p-4">
        <p className="flex flex-wrap justify-between gap-2 font-bold">
          <span>
            {league(level)} · Nv. {level}
          </span>
          <span>{xp.toLocaleString("pt-BR")} XP</span>
        </p>
        <progress
          className="my-2 h-2 w-full"
          style={{ accentColor: f.accent_color }}
          max={500}
          value={level === 50 ? 500 : xp % 500}
        />
        <p className={hint}>
          {f.official ? "Guilda oficial · sem limite de vagas" : capacity(level) + " vagas"} ·{" "}
          {level === 50 ? "Nível máximo" : 500 - (xp % 500) + " XP para evoluir"}
        </p>
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer">Marcos da guilda</summary>
          <p className="mt-2 leading-relaxed">
            Nv. 5 · Estandartes e 25 vagas
            <br />
            Nv. 10 · Moldura da sigla e 35 vagas
            <br />
            Nv. 20 · Brasão animado e 50 vagas
            <br />
            Nv. 30 · Aura da sigla e 65 vagas
            <br />
            Nv. 50 · Coroa Eternal e 100 vagas
          </p>
        </details>
      </div>
      <div className="guild-banner rounded-xl p-4" data-banner="tide">
        <p className="flex flex-wrap justify-between gap-1 font-bold">
          <span>Leviatã semanal</span>
          <span>{score >= 1500 ? "Derrotado" : 1500 - score + " PV"}</span>
        </p>
        <progress
          className="my-2 h-2 w-full accent-cyan-300"
          max={1500}
          value={Math.max(0, 1500 - score)}
        />
        <p className="text-xs leading-relaxed text-cyan-50">
          Cada ponto semanal causa 1 de dano. Derrotem o guardião juntos para ganhar 15 cristais
          extras. Reinicia na segunda, à meia-noite de Brasília.
        </p>
      </div>
    </div>
  );
}

export function GuildWar({ slug }: { slug: string | undefined }) {
  const war = useQuery({
    queryKey: ["guild-war"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("guild_war");
      if (error) throw error;
      return data;
    },
    refetchInterval: 60000,
    retry: false,
  });
  const mine = war.data?.find((g) => g.slug === slug);
  const opponent = war.data?.find((g) => g.slug === mine?.opponent);
  const last = war.data?.find((g) => g.slug === mine?.last_opponent);
  const territories = ["Cidadela Solar", "Vale da Lua", "Portão do Abismo"];
  return (
    <section className={panel}>
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Swords size={19} /> Disputa semanal
      </h2>
      <p className={hint}>
        Toda segunda, as guildas que pontuaram enfrentam rivais com pontuação próxima. As três
        melhores ocupam os territórios por uma semana. Até 1.000 pontos por leitor, somando todas as
        guildas.
      </p>
      {war.isError ? (
        <Button variant="outline" onClick={() => war.refetch()}>
          Recarregar disputa
        </Button>
      ) : war.isPending ? (
        <p>Consultando placar…</p>
      ) : (
        <>
          {mine && (
            <div
              data-banner="eclipse"
              className="guild-banner flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 text-sm font-bold"
            >
              <span className="break-all">
                {mine.name} · {mine.score}
              </span>
              {opponent ? (
                <>
                  <span className="text-amber-200">
                    {mine.score === opponent.score
                      ? "Empate"
                      : mine.score > opponent.score
                        ? "Em vantagem"
                        : "Em desvantagem"}
                  </span>
                  <span className="break-all">
                    {opponent.name} · {opponent.score}
                  </span>
                </>
              ) : (
                <span>Sem rival nesta rodada</span>
              )}
            </div>
          )}
          {mine && last && (
            <p className={hint}>
              Último duelo ·{" "}
              {mine.previous === last.previous
                ? "Empate"
                : mine.previous > last.previous
                  ? "Vitória"
                  : "Derrota"}{" "}
              contra {last.name} por {mine.previous} × {last.previous}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-3">
            {territories.map((name, i) => (
              <div
                className="min-w-0 rounded-xl border border-amber-200/20 bg-amber-200/5 p-3"
                key={name}
              >
                <p className="flex items-center gap-2 text-xs text-amber-200">
                  <Crown size={14} />
                  {name}
                </p>
                <p className="mt-2 truncate font-bold">
                  {war.data.find((g) => g.territory === i + 1)?.name ?? "Em disputa"}
                </p>
              </div>
            ))}
          </div>
          <ol className="max-h-64 space-y-2 overflow-auto">
            {war.data.map((g, i) => (
              <li
                key={g.slug}
                className={
                  "flex justify-between gap-2 text-sm " +
                  (g.slug === slug ? "font-bold text-primary" : "")
                }
              >
                <span className="truncate">
                  {i + 1}. {g.name}
                </span>
                <span className="shrink-0">{g.score} pts</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
