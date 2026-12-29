import { EternalConnect } from "@/components/social/EternalConnect";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Heart,
  LockKeyhole,
  MessageCircle,
  Search,
  Users,
} from "lucide-react";
import { useSession } from "@/hooks/useAuth";
import { Button } from "@/components/common/EButton";
import { UserAvatar } from "@/components/UserAvatar";
import { PrivateChat } from "@/components/social/PrivateChat";
import { supabase } from "@/integrations/supabase/client";
import { type Contact, rememberRoom, useContacts, usePeerAction } from "@/lib/peers";

export const Route = createFileRoute("/_authenticated/amigos")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Amigos e mensagens — Eternal Reading" }] }),
  validateSearch: (input: Record<string, unknown>): { com?: string } =>
    typeof input["com"] === "string" ? { com: input["com"] } : {},
  component: FriendsPage,
});
function FriendsPage() {
  const { user } = useSession();
  const { com } = Route.useSearch();
  return user ? <Friends key={user.id} me={user.id} selected={com} /> : null;
}

const label = (c: Contact, me: string) =>
  c.state === "blocked"
    ? "Bloqueado"
    : c.state === "sent"
      ? "Pedido enviado"
      : c.state === "received"
        ? "Quer ser seu amigo"
        : c.session
          ? c.session.accepted
            ? "Lendo juntos"
            : c.session.host === me
              ? "Convite enviado"
              : "Convite para ler"
          : c.proposal === c.id
            ? "Convite de casal"
            : c.together_since
              ? "Meu par"
              : "Amizade";
function Avatar({ c }: { c: Contact }) {
  return (
    <UserAvatar
      userId={c.id}
      username={c.username}
      avatarUrl={c.avatar_url}
      avatarPath={c.avatar_path}
      size={40}
    />
  );
}
function Friends({ me, selected }: { me: string; selected: string | undefined }) {
  const contacts = useContacts(me, true);
  const [filter, setFilter] = useState("Todos");
  const [term, setTerm] = useState("");
  const navigate = useNavigate();
  const all = contacts.data ?? [];
  const current = all.find((c) => c.id === selected);
  const pending = all.filter(
    (c) =>
      c.state === "received" ||
      c.proposal === c.id ||
      (c.session && !c.session.accepted && c.session.host === c.id),
  );
  const matches = all.filter(
    (c) =>
      (filter === "Pedidos"
        ? pending.includes(c) || c.state === "sent"
        : filter === "Bloqueados"
          ? c.state === "blocked"
          : c.state !== "blocked") &&
      (c.username + " " + (c.display_name ?? ""))
        .toLowerCase()
        .includes(term.trim().replace(/^@/, "").toLowerCase()),
  );
  const find = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("public_profile_by_username", {
        p_username: term.trim().replace(/^@/, ""),
      });
      if (error || !data?.[0])
        throw new Error("Perfil não encontrado. Confira o nome de usuário completo.");
      await navigate({ to: "/perfil/$username", params: { username: data[0].username } });
    },
  });
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-3 pb-28 pt-5 sm:px-6 sm:pt-8">
      <div
        className={
          "flex-wrap items-end justify-between gap-3 " + (current ? "hidden md:flex" : "flex")
        }
      >
        <div>
          <p className="mb-1 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-primary">
            <Users size={15} /> Comunidade Eternal
          </p>
          <h1 className="text-3xl font-black tracking-tight">Amigos e mensagens</h1>
        </div>
        <p className="text-xs text-muted-foreground">
          {all.filter((c) => c.state === "friend").length} amizades · {pending.length} pedidos
        </p>
      </div>
      {!current&&<Link to="/atividade" hash="social" className="inline-flex min-h-11 items-center font-bold text-primary">Feed, recomendações e clubes →</Link>}
      {!current&&<Link to="/vida" hash="lacos" className="block py-3 font-semibold text-primary">Laços, cerimônias e dinastias →</Link>}
      {!current && <EternalConnect uid={me} />}
      {contacts.isError ? (
        <div role="alert" className="space-y-3 rounded-2xl border border-border p-5">
          <p>Não foi possível carregar seus contatos.</p>
          <Button variant="outline" onClick={() => contacts.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : contacts.isPending ? (
        <p role="status">Buscando seus contatos…</p>
      ) : (
        <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(18rem,21rem)_minmax(0,1fr)]">
          <aside
            className={
              "min-w-0 space-y-4 rounded-3xl border border-border bg-card p-3 sm:p-4 " +
              (current ? "hidden md:block" : "")
            }
          >
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (term.trim()) find.mutate();
              }}
            >
              <div className="flex gap-1 rounded-xl border border-border bg-background p-1">
                <input
                  className="min-w-0 flex-1 bg-transparent px-2 text-base outline-none focus-visible:ring-1 focus-visible:ring-primary"
                  placeholder="Buscar por @usuário"
                  aria-label="Nome de usuário"
                  maxLength={60}
                  value={term}
                  onChange={(e) => {
                    setTerm(e.target.value);
                    find.reset();
                  }}
                />
                <Button
                  size="icon"
                  type="submit"
                  aria-label="Encontrar perfil"
                  disabled={!term.trim() || find.isPending}
                >
                  <Search size={16} />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {find.error?.message ?? "Use a lupa para abrir um perfil e pedir amizade."}
              </p>
            </form>
            <div className="flex flex-wrap gap-1">
              {["Todos", "Pedidos", "Bloqueados"].map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  aria-pressed={item === filter}
                  className="min-h-10 rounded-xl px-2.5 text-xs font-semibold text-muted-foreground aria-pressed:bg-primary/15 aria-pressed:text-primary"
                >
                  {item}
                  {item === "Pedidos" && pending.length ? " · " + pending.length : ""}
                </button>
              ))}
            </div>
            <div className="space-y-1 md:max-h-[55dvh] md:overflow-y-auto">
              {matches.map((c) => (
                <Link
                  key={c.id}
                  to="/amigos"
                  search={{ com: c.id }}
                  className={
                    "flex min-w-0 items-center gap-3 rounded-2xl p-2.5 transition hover:bg-secondary " +
                    (c === current ? "bg-primary/10 ring-1 ring-inset ring-primary/30" : "")
                  }
                >
                  <Avatar c={c} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{c.display_name || c.username}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      @{c.username} · {label(c, me)}
                    </p>
                  </div>
                  {c.together_since && (
                    <Heart size={15} fill="currentColor" className="text-rose-300" />
                  )}
                  {c.unread > 0 && (
                    <span className="rounded-full bg-violet-600 px-2 py-1 text-xs font-bold text-white">
                      {c.unread}
                    </span>
                  )}
                </Link>
              ))}
              {!matches.length && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {filter === "Pedidos"
                    ? "Nenhum pedido por enquanto."
                    : filter === "Bloqueados"
                      ? "Nenhum bloqueio."
                      : "Nenhum contato encontrado."}
                </p>
              )}
            </div>
          </aside>
          {current ? (
            <ContactPanel key={current.id} me={me} c={current} />
          ) : (
            <section className="grid min-h-60 place-items-center rounded-3xl border border-primary/20 bg-[radial-gradient(ellipse_at_top,#39275b,transparent_75%)] p-6 text-center">
              <div className="max-w-sm space-y-3">
                <MessageCircle className="mx-auto text-violet-300" size={34} />
                <h2 className="text-xl font-bold">
                  {selected ? "Contato indisponível" : "Uma história em boa companhia"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Selecione um amigo para conversar ou convidar para formar um casal. Para ler
                  juntos, abra um capítulo e toque no ícone de duas pessoas.
                </p>
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}

function ContactPanel({ me, c }: { me: string; c: Contact }) {
  const action = usePeerAction(me);
  const navigate = useNavigate();
  const room = c.session;
  const friend = c.state === "friend";
  const other = c.id;
  const run = (kind: Parameters<typeof action.mutate>[0]["kind"], warning?: string) => {
    if (!warning || window.confirm(warning)) action.mutate({ peer: other, kind });
  };
  function enter() {
    if (!room) return;
    rememberRoom(me, room.chapter, room.id, other);
    void navigate({
      to: "/ler/$obra/$capitulo",
      params: { obra: room.slug, capitulo: String(room.number) },
    });
  }
  return (
    <section className="min-w-0 self-start overflow-hidden rounded-3xl border border-border bg-card">
      <div className="flex items-center gap-3 border-b border-border bg-gradient-to-br from-violet-500/10 to-transparent p-3 sm:p-5">
        <Link
          to="/amigos"
          search={{}}
          className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary md:hidden"
          aria-label="Voltar aos contatos"
        >
          <ArrowLeft size={18} />
        </Link>
        <Avatar c={c} />
        <Link className="min-w-0 flex-1" to="/perfil/$username" params={{ username: c.username }}>
          <h2 className="truncate text-lg font-bold">{c.display_name || c.username}</h2>
          <p className="truncate text-xs text-muted-foreground">@{c.username}</p>
        </Link>
        {friend && (
          <LockKeyhole className="text-muted-foreground" size={16} aria-label="Conversa privada" />
        )}
      </div>
      <fieldset disabled={action.isPending} className="min-w-0 space-y-3 px-4 py-3 text-sm">
        {c.state === "received" && (
          <div className="flex flex-wrap items-center gap-2">
            <span>Pedido de amizade</span>
            <Button size="sm" onClick={() => run("accept")}>
              Aceitar amizade
            </Button>
            <Button size="sm" variant="outline" onClick={() => run("dismiss")}>
              Recusar
            </Button>
          </div>
        )}
        {c.state === "sent" && (
          <Button variant="outline" onClick={() => run("dismiss")}>
            Cancelar pedido
          </Button>
        )}
        {c.state === "blocked" && (
          <Button variant="outline" onClick={() => run("unblock")}>
            Desbloquear contato
          </Button>
        )}
        {friend && room && (
          <div className="space-y-2 rounded-2xl border border-cyan-300/25 bg-cyan-400/5 p-3">
            <p className="flex items-center gap-2 font-semibold text-cyan-200">
              <BookOpen size={16} />
              Ler juntos
            </p>
            <p className="break-words">
              {room.title} · Cap. {room.number}
            </p>
            <p className="text-xs text-muted-foreground">
              Os dois compartilham o número da página neste capítulo.{" "}
              {room.accepted ? "Sessão" : "Convite"} até{" "}
              {new Date(room.expires).toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
              .
            </p>
            <div className="flex flex-wrap gap-2">
              {room.accepted || room.host === me ? (
                <Button size="sm" onClick={enter}>
                  Abrir capítulo
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() =>
                    action.mutate(
                      { peer: other, kind: "join", data: { room: room.id } },
                      { onSuccess: enter },
                    )
                  }
                >
                  Aceitar e ler
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => action.mutate({ peer: other, kind: "end", data: { room: room.id } })}
              >
                {room.accepted
                  ? "Encerrar dupla"
                  : room.host === me
                    ? "Cancelar convite"
                    : "Recusar leitura"}
              </Button>
            </div>
          </div>
        )}
        {friend && c.together_since && (
          <div className="space-y-2 rounded-2xl border border-rose-400/30 bg-rose-400/5 p-3">
            <p className="flex items-center gap-2 font-bold text-rose-200">
              <Heart size={16} fill="currentColor" />
              Juntos desde {new Date(c.together_since).toLocaleDateString("pt-BR")}
            </p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={c.sharing}
                onChange={(e) =>
                  action.mutate({
                    kind: "visibility",
                    peer: other,
                    data: { show: e.target.checked },
                  })
                }
              />{" "}
              Mostrar casal no perfil
            </label>
            <p className="text-xs text-muted-foreground">
              {c.visible ? "Visível nos dois perfis." : "Privado até ambos permitirem a exibição."}
            </p>
          </div>
        )}
        {friend && c.proposal && (
          <div className="flex flex-wrap items-center gap-2 text-rose-200">
            <Heart size={15} />
            {c.proposal === me ? "Convite de casal enviado" : "Convite para formar casal"}
            {c.proposal === other && (
              <Button
                size="sm"
                onClick={() =>
                  run("couple", "Formar casal com @" + c.username + "? O vínculo começa privado.")
                }
              >
                Aceitar casal
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => run("decline")}>
              {c.proposal === me ? "Cancelar convite" : "Recusar convite"}
            </Button>
          </div>
        )}
        {c.state !== "blocked" && (
          <details>
            <summary className="cursor-pointer py-1 font-semibold text-muted-foreground">
              {friend ? "Amizade, casal e privacidade" : "Privacidade"}
            </summary>
            <div className="flex flex-wrap gap-2 pt-2">
              {friend && !c.proposal && !c.together_since && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    run("propose", "Enviar um convite de casal para @" + c.username + "?")
                  }
                >
                  Convidar para ser casal
                </Button>
              )}
              {c.together_since && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => run("separate", "Encerrar o casal e manter a amizade?")}
                >
                  Encerrar casal
                </Button>
              )}
              {friend && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    run(
                      "unfriend",
                      "Remover a amizade? O casal e a leitura terminam, e vocês perdem acesso à conversa.",
                    )
                  }
                >
                  Remover amizade
                </Button>
              )}
              <Button
                size="sm"
                variant="danger"
                onClick={() =>
                  run(
                    "block",
                    "Bloquear este contato? Isso encerra a amizade, o casal, a conversa e a leitura em dupla.",
                  )
                }
              >
                Bloquear contato
              </Button>
            </div>
          </details>
        )}
      </fieldset>
      {friend && <PrivateChat me={me} peer={other} />}
    </section>
  );
}
