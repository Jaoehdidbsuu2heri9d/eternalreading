import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { Check, LockKeyhole, UsersRound, Layers3 } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  assignment,
  type Desk,
  type EditorialTeam,
  type Reserve,
  usePublicationDesk,
} from "@/lib/publication-desk";
import { field } from "./WorkForm";

type State = ReturnType<typeof usePublicationDesk>;
type Work = { id: string; title: string; alt_title?: string | null };
const row = "flex flex-wrap items-center gap-2";
function TeamCard({ state, team, desk }: { state: State; team: EditorialTeam; desk: Desk }) {
  const edit = desk.me === team.leader || desk.owner;
  const count = Object.values(desk.assignments).filter((r) => r.team === team.id).length;
  const free = desk.admins.filter((a) => !team.members.includes(a.id));
  const [pending, pick] = useState("");
  const args = { team: team.id };
  return (
    <article className="rounded-xl border border-border bg-background/50 p-3">
      <div className={row}>
        <strong className="break-all">{team.name}</strong>
        <span className="text-xs text-muted-foreground">{count} obra(s)</span>
      </div>
      <div className={row + " my-2"}>
        {desk.admins
          .filter((a) => team.members.includes(a.id))
          .map((a) => (
            <span
              key={a.id}
              className="flex max-w-full items-center gap-2 rounded-lg bg-secondary px-2 py-1 text-xs"
            >
              <span className="break-all">@{a.name}</span>
              {a.id === team.leader ? (
                <b>Líder</b>
              ) : (
                (edit || a.id === desk.me) && (
                  <button
                    className="min-h-8 underline"
                    disabled={state.busy}
                    onClick={() => {
                      if (
                        confirm(
                          "Remover @" +
                            a.name +
                            "? As obras dessa pessoa na guilda passarão para a liderança.",
                        )
                      )
                        state.send({ op: "remove", args: { ...args, editor: a.id } });
                    }}
                  >
                    {a.id === desk.me ? "Sair" : "Remover"}
                  </button>
                )
              )}
            </span>
          ))}
      </div>
      {edit && (
        <div className={row}>
          {!!free.length && (
            <>
              <select
                className={field + " min-w-0 flex-1"}
                aria-label={"Novo ADM de " + team.name}
                value={pending}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">Adicionar ADM…</option>
                {free.map((a) => (
                  <option key={a.id} value={a.id}>
                    @{a.name}
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                disabled={state.busy || !pending}
                onClick={() =>
                  state.send(
                    { op: "join", args: { ...args, editor: pending } },
                    { onSuccess: () => pick("") },
                  )
                }
              >
                Adicionar
              </Button>
            </>
          )}
          {!count && (
            <Button
              variant="ghost"
              disabled={state.busy}
              onClick={() => {
                if (confirm("Encerrar a guilda editorial " + team.name + "?"))
                  state.send({ op: "dissolve", args });
              }}
            >
              Encerrar guilda
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
async function fetchEditorialWorks() {
  const rows: Work[] = [];
  for (let start = 0; ;) {
    const { data, error } = await supabase
      .from("manga")
      .select("id,title,alt_title")
      .is("deleted_at", null)
      .order("title")
      .order("id")
      .range(start, start + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
    start += data.length;
  }
}
function matches(w: Work, q: string) {
  return (w.title + " " + (w.alt_title ?? ""))
    .toLocaleLowerCase("pt-BR")
    .includes(q.trim().toLocaleLowerCase("pt-BR"));
}
function ClaimBooks({
  state,
  desk,
  works,
  team,
  close,
}: {
  state: State;
  desk: Desk;
  works: Work[];
  team: EditorialTeam | undefined;
  close: () => void;
}) {
  const [query, search] = useState(""),
    [amount, setAmount] = useState("10");
  const [selected, select] = useState<string[]>([]);
  const [review, show] = useState(false);
  const available = works.filter((w) => !desk.assignments[w.id]);
  const free = available.filter((w) => matches(w, query));
  const valid = available.filter((w) => selected.includes(w.id));
  const take = Number.isInteger(+amount) ? Math.max(0, Math.min(+amount, 100, free.length)) : 0;
  const list = review ? valid : free;
  return (
    <Dialog open onOpenChange={(v) => !v && !state.busy && close()}>
      <DialogContent className="max-h-[90dvh] w-[94vw] max-w-xl grid-cols-[minmax(0,1fr)] overflow-y-auto p-4 sm:p-6">
        <DialogTitle>Pegar obras</DialogTitle>
        <DialogDescription className="break-words">
          Destino · <b className="text-foreground">{team?.name ?? "Só para mim"}</b>.{" "}
          {team
            ? "Você será o responsável e os membros poderão publicar."
            : "Apenas você poderá publicar."}
        </DialogDescription>
        <input
          className={field}
          type="search"
          placeholder="Buscar entre as obras livres"
          aria-label="Buscar obras livres"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            show(false);
          }}
        />
        <div className={row}>
          <label className="flex items-center gap-2 text-sm">
            Quantidade
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max="100"
              className={field + " max-w-20"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <Button
            variant="secondary"
            disabled={!take || state.busy}
            onClick={() => {
              show(false);
              select(free.slice(0, take).map((w) => w.id));
            }}
          >
            Selecionar {take} {take === 1 ? "livre" : "livres"}
          </Button>
        </div>
        <div className={row + " justify-between text-xs text-muted-foreground"}>
          <span>{free.length} disponíveis · até 100 por vez</span>
          <button type="button" className="underline min-h-8" onClick={() => show(!review)}>
            {review ? "Voltar à lista" : "Revisar seleção"}
          </button>
        </div>
        <div className="max-h-[34dvh] min-h-16 overflow-y-auto rounded-xl border border-border">
          {list.length === 0 && (
            <p className="p-3 text-sm">
              {review ? "Nenhuma obra selecionada." : "Nenhuma obra livre neste resultado."}
            </p>
          )}
          {list.map((w) => (
            <label
              key={w.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-border px-3 py-2 text-sm last:border-0 has-checked:bg-primary/10"
            >
              <input
                type="checkbox"
                aria-label={"Selecionar " + w.title}
                className="size-5 shrink-0 accent-primary"
                checked={selected.includes(w.id)}
                disabled={state.busy || (!selected.includes(w.id) && valid.length >= 100)}
                onChange={(e) =>
                  select(
                    e.target.checked ? [...selected, w.id] : selected.filter((id) => id !== w.id),
                  )
                }
              />
              <span className="min-w-0 break-words">{w.title}</span>
            </label>
          ))}
        </div>
        {valid.length !== selected.length && (
          <p role="status" className="text-xs text-amber-400">
            Uma obra ficou indisponível e saiu da seleção.
          </p>
        )}
        <div className={row + " justify-end"}>
          <Button
            variant="ghost"
            onClick={() => {
              select([]);
              show(false);
            }}
            disabled={state.busy}
          >
            Limpar
          </Button>
          <Button
            disabled={!valid.length || state.busy || state.failed}
            onClick={() =>
              state.send(
                { op: "claim", args: { works: valid.map((w) => w.id), team: team?.id ?? null } },
                { onSuccess: close },
              )
            }
          >
            Reservar ({valid.length})
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EditorialGuilds() {
  const state = usePublicationDesk();
  const { desk } = state;
  const works = useQuery({
    queryKey: ["editorial-works"],
    queryFn: fetchEditorialWorks,
    enabled: !!desk,
    staleTime: 15000,
  });
  if (!desk || !works.data)
    return state.failed || works.isError ? (
      <p role="alert" className="text-sm">
        Confira a conexão e a instalação da migração 0099.{" "}
        <button
          className="underline"
          onClick={() => void (desk ? works.refetch() : state.refresh())}
        >
          Tentar novamente
        </button>
      </p>
    ) : (
      <p role="status">Consultando as guildas…</p>
    );
  return (
    <GuildTabs
      key={desk.me}
      state={state}
      desk={desk}
      works={works.data}
      refresh={() => {
        void state.refresh();
        void works.refetch();
      }}
    />
  );
}
function GuildTabs({
  state,
  desk,
  works,
  refresh,
}: {
  state: State;
  desk: Desk;
  works: Work[];
  refresh: () => void;
}) {
  const key = "eternal:editorial-tab:" + desk.me;
  const [tab, setTab] = useState(() => {
    try {
      return sessionStorage.getItem(key) ?? "mine";
    } catch {
      return "mine";
    }
  });
  const [query, search] = useState(""),
    [admin, choose] = useState("");
  const [modal, open] = useState<"claim" | "create" | "members" | null>(null),
    [name, setName] = useState("");
  const [manage, change] = useState<{ work: Work; initial: Reserve } | null>(null);
  const teams = desk.teams.filter((t) => t.members.includes(desk.me) || desk.owner);
  const team = teams.find((t) => t.id === tab);
  const all = tab === "all";
  const current = team?.id ?? (all ? "all" : "mine");
  const mine = !team && !all;
  const canClaim = !all && (!team || team.members.includes(desk.me));
  function switchTab(id: string) {
    setTab(id);
    search("");
    choose("");
    open(null);
    try {
      sessionStorage.setItem(key, id);
    } catch {
      /* Aba válida nesta sessão. */
    }
  }
  const tabs = [
    { id: "mine", name: "Minhas obras" },
    ...teams,
    { id: "all", name: "Todas as reservas" },
  ];
  const entries = works.filter((w) => {
    const a = desk.assignments[w.id];
    return (
      a &&
      (all
        ? !admin || a.responsible === admin
        : team
          ? a.team === team.id
          : a.responsible === desk.me)
    );
  });
  const list = entries.filter((w) => matches(w, query));
  const free = works.filter((w) => !desk.assignments[w.id]).length;
  return (
    <section aria-label="Guildas editoriais" className="min-w-0 space-y-4">
      <div className={row + " justify-between"}>
        <div>
          <h2 className="text-xl font-bold">Equipes de publicação</h2>
          <p className="text-sm text-muted-foreground">
            {free} obras livres · {teams.length} {teams.length === 1 ? "guilda" : "guildas"}
          </p>
        </div>
        <Button variant="secondary" onClick={() => open("create")}>
          <UsersRound size={16} />
          Criar guilda
        </Button>
      </div>
      <nav className={row + " border-b border-border pb-3"} aria-label="Espaços de publicação">
        {tabs.map((t) => (
          <button
            type="button"
            key={t.id}
            aria-pressed={t.id === current}
            onClick={() => switchTab(t.id)}
            className="min-h-11 max-w-full break-words rounded-xl border border-border px-3 text-sm font-medium text-muted-foreground aria-pressed:border-primary/60 aria-pressed:bg-primary/15 aria-pressed:text-foreground"
          >
            {t.name}
          </button>
        ))}
      </nav>
      {state.failed && (
        <p role="alert">
          Reservas desatualizadas.{" "}
          <button className="underline" onClick={refresh}>
            Tentar novamente
          </button>
        </p>
      )}
      <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-card to-card p-4">
        <div className={row + " justify-between"}>
          <div className="min-w-0">
            <h3 className="break-words text-lg font-bold">
              {team?.name ?? (all ? "Todas as reservas" : "Minhas obras")}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {team
                ? team.members.length + " integrantes · Todos podem publicar nestas obras."
                : mine
                  ? "Obras sob sua responsabilidade, incluindo as das suas guildas."
                  : "Consulte quem está cuidando de cada obra."}
            </p>
          </div>
          <div className={row}>
            {team && (
              <Button variant="outline" onClick={() => open("members")}>
                Integrantes
              </Button>
            )}
            {canClaim && (
              <Button
                disabled={state.failed}
                onClick={() => {
                  setTab(current);
                  open("claim");
                }}
              >
                <Layers3 size={16} />
                Pegar obras
              </Button>
            )}
          </div>
        </div>
      </div>
      <div className={row}>
        <input
          className={field + " min-w-0 flex-1 basis-48"}
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Pesquisar nesta aba"
          aria-label="Pesquisar nesta aba"
        />
        {all && (
          <select
            aria-label="Responsável"
            className={field + " sm:max-w-56"}
            value={admin}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Todos os ADMs</option>
            {desk.admins.map((a) => (
              <option key={a.id} value={a.id}>
                @{a.name}
              </option>
            ))}
          </select>
        )}
        <button type="button" onClick={refresh} className="min-h-10 text-sm underline">
          Atualizar
        </button>
      </div>
      {!list.length && (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {!entries.length && canClaim
            ? "Nenhuma obra nesta aba. Use “Pegar obras” para começar."
            : "Nenhuma reserva encontrada."}
        </p>
      )}
      <ul className="divide-y divide-border">
        {list.map((w) => {
          const access = assignment(desk, w.id);
          return (
            <li key={w.id} className={row + " justify-between py-3"}>
              <div className="min-w-0 flex-1 basis-48">
                <p className="break-words font-semibold">{w.title}</p>
                <ReserveLabel id={w.id} desk={desk} />
              </div>
              <div className={row}>
                {access.manage && access.current && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => change({ work: w, initial: access.current! })}
                  >
                    Gerenciar reserva
                  </Button>
                )}
                <Link
                  className="inline-flex min-h-10 items-center rounded-xl bg-secondary px-3 text-sm font-medium"
                  to="/admin/obras/$id"
                  params={{ id: w.id }}
                >
                  {access.allowed ? "Publicar capítulos" : "Ver capítulos"}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      {modal === "create" && (
        <Dialog open onOpenChange={(v) => !v && !state.busy && open(null)}>
          <DialogContent className="w-[94vw]">
            <DialogTitle>Criar guilda editorial</DialogTitle>
            <DialogDescription>
              Você será o líder. Convide outros ADMs na aba da guilda.
            </DialogDescription>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim().length >= 2 && !state.busy)
                  state.send(
                    { op: "create", args: { name: name.trim() } },
                    {
                      onSuccess: (data) => {
                        setName("");
                        switchTab(
                          data.teams.find((t) => t.leader === desk.me && t.name === name.trim())
                            ?.id ?? "mine",
                        );
                      },
                    },
                  );
              }}
            >
              <input
                className={field}
                aria-label="Nome da guilda editorial"
                placeholder="Nome da guilda editorial"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                required
              />
              <Button disabled={state.busy || name.trim().length < 2}>Criar e abrir aba</Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
      {modal === "members" && team && (
        <Dialog open onOpenChange={(v) => !v && open(null)}>
          <DialogContent className="max-h-[90dvh] w-[94vw] grid-cols-[minmax(0,1fr)] overflow-y-auto">
            <DialogTitle>Integrantes</DialogTitle>
            <DialogDescription>
              A liderança pode adicionar ou remover administradores.
            </DialogDescription>
            <TeamCard key={team.id} state={state} team={team} desk={desk} />
            <Button variant="secondary" onClick={() => open(null)}>
              Voltar à guilda
            </Button>
          </DialogContent>
        </Dialog>
      )}
      {modal === "claim" && canClaim && tab === current && (
        <ClaimBooks state={state} team={team} desk={desk} works={works} close={() => open(null)} />
      )}
      {manage && (
        <ChangeReserve
          state={state}
          work={manage.work}
          initial={manage.initial}
          close={() => change(null)}
        />
      )}
    </section>
  );
}
export function ReserveLabel({ desk, id }: { desk: Desk; id: string }) {
  const { current, allowed, label } = assignment(desk, id);
  return (
    <span
      className={
        "inline-flex max-w-full items-center gap-1 break-all text-xs font-semibold " +
        (!allowed ? "text-amber-400" : current ? "text-emerald-400" : "text-muted-foreground")
      }
    >
      {!allowed ? <LockKeyhole size={13} /> : current ? <Check size={13} /> : null}
      {label}
    </span>
  );
}
export function ChangeReserve({
  state,
  work,
  initial,
  close,
}: {
  state: State;
  work: Work;
  initial: Reserve;
  close: () => void;
}) {
  const { desk, busy, send } = state;
  const [group, setGroup] = useState(initial.team ?? ""),
    [editor, setEditor] = useState(initial.responsible);
  if (!desk) return null;
  const { label, current } = assignment(desk, work.id);
  const groups = desk.teams.filter((t) => t.members.includes(desk.me));
  const admins = desk.admins.filter(
    (a) => !group || groups.find((t) => t.id === group)?.members.includes(a.id),
  );
  const stale = initial.revision !== current?.revision;
  const args = { work: work.id, revision: initial.revision };
  return (
    <Dialog open onOpenChange={(v) => !v && !busy && close()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle>Reserva de publicação</DialogTitle>
        <DialogDescription className="break-words">
          {work.title} · {label}
        </DialogDescription>
        {stale ? (
          <p role="alert">A reserva mudou em outro dispositivo. Feche e confira a obra.</p>
        ) : (
          <>
            <label>
              Destino
              <select
                className={field}
                value={group}
                onChange={(e) => {
                  setGroup(e.target.value);
                  setEditor("");
                }}
              >
                <option value="">Individual</option>
                {!groups.some((t) => t.id === group) && group && (
                  <option disabled value={group}>
                    Escolha outra guilda
                  </option>
                )}
                {groups.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Responsável
              <select className={field} value={editor} onChange={(e) => setEditor(e.target.value)}>
                <option value="">Escolha um ADM…</option>
                {admins.map((a) => (
                  <option value={a.id} key={a.id}>
                    @{a.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-sm text-muted-foreground">
              Transferir altera o acesso imediatamente. Os agendamentos confirmados permanecem.
            </p>
            <Button
              disabled={
                busy ||
                !admins.some((a) => a.id === editor) ||
                (editor === initial.responsible && group === (initial.team ?? ""))
              }
              onClick={() =>
                send(
                  { op: "move", args: { ...args, editor, team: group || null } },
                  { onSuccess: close },
                )
              }
            >
              Transferir reserva
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                if (confirm("Liberar a publicação desta obra para todos os ADMs?"))
                  send({ op: "release", args }, { onSuccess: close });
              }}
            >
              Liberar obra
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
