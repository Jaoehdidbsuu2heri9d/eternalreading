import { useState } from "react";
import { Check, LockKeyhole, UsersRound, Layers3 } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  assignment,
  type Desk,
  type EditorialTeam,
  type Reserve,
  type usePublicationDesk,
} from "@/lib/publication-desk";
import { field } from "./WorkForm";

type State = ReturnType<typeof usePublicationDesk>;
type Work = { id: string; title: string };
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
export function DeskPanel({
  state,
  scope,
  filter,
  works,
  visible,
  selected,
  select,
}: {
  state: State;
  scope: string;
  filter: (s: string) => void;
  works: Work[];
  visible: Work[];
  selected: string[];
  select: (ids: string[]) => void;
}) {
  const [amount, setAmount] = useState("10");
  const [target, choose] = useState(""),
    [name, setName] = useState("");
  const { desk, busy, send } = state;
  if (!desk)
    return (
      <p className="mb-3 text-sm text-muted-foreground" role="status">
        {state.failed ? (
          <button className="text-left underline" onClick={() => void state.refresh()}>
            Reservas indisponíveis · Confira a migração 0099 ou tente novamente
          </button>
        ) : (
          "Consultando a equipe…"
        )}
      </p>
    );
  const groups = desk.teams.filter((t) => t.members.includes(desk.me));
  const free = visible.filter((w) => !desk.assignments[w.id]);
  const take =
    Number.isInteger(Number(amount)) && Number(amount) > 0
      ? Math.min(100, Number(amount), free.length)
      : 0;
  const valid = selected.filter((id) => !desk.assignments[id] && works.some((w) => w.id === id));
  const options = [
    ["all", "Todas"],
    ["free", "Livres"],
    ["mine", "Minhas"],
    ["team", "Das minhas guildas"],
    ["other", "Outros ADMs"],
  ];
  return (
    <div className="mb-4 space-y-4 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 to-card p-4 text-sm">
      <div className={row + " justify-between"}>
        <h3 className="inline-flex items-center gap-2 text-base font-bold">
          <Layers3 size={18} />
          Distribuição de obras
        </h3>
        <button className="min-h-9 text-xs underline" onClick={() => void state.refresh()}>
          {state.failed ? "Dados desatualizados · Tentar novamente" : "Atualizar reservas"}
        </button>
      </div>
      <details>
        <summary className="cursor-pointer font-semibold">
          <UsersRound size={16} className="mr-2 inline" />
          Guildas editoriais · {groups.length} vinculadas
        </summary>
        <p className="mt-2 text-muted-foreground">
          Todos os ADMs de uma guilda podem publicar nas obras dela. Só a liderança e o proprietário
          podem adicionar membros.
        </p>
        <form
          className={row + " my-3"}
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length >= 2 && !busy)
              send(
                { op: "create", args: { name: name.trim() } },
                {
                  onSuccess: (data) => {
                    choose(data.teams.find((t) => t.name === name.trim())?.id ?? "");
                    setName("");
                  },
                },
              );
          }}
        >
          <input
            className={field + " min-w-0 flex-1"}
            placeholder="Nome da guilda editorial"
            aria-label="Nome da guilda editorial"
            value={name}
            minLength={2}
            maxLength={40}
            required
            onChange={(e) => setName(e.target.value)}
          />
          <Button disabled={busy || name.trim().length < 2}>Criar guilda</Button>
        </form>
        <div className="grid gap-2">
          {desk.teams.map((t) => (
            <TeamCard key={t.id} desk={desk} state={state} team={t} />
          ))}
        </div>
      </details>
      <div className={row}>
        {options.map(([key, title]) => (
          <button
            key={key}
            className="min-h-10 rounded-xl border border-border px-3 text-xs font-semibold aria-pressed:border-primary aria-pressed:bg-primary/15"
            aria-pressed={scope === key}
            onClick={() => filter(key!)}
          >
            {title}
          </button>
        ))}
        <select
          className={field + " max-w-full sm:w-auto"}
          value={scope.includes(":") ? scope : ""}
          aria-label="Filtrar por ADM ou guilda"
          onChange={(e) => filter(e.target.value || "all")}
        >
          <option value="">Por ADM ou guilda…</option>
          {desk.admins.map((a) => (
            <option key={a.id} value={"adm:" + a.id}>
              @{a.name}
            </option>
          ))}
          {desk.teams.map((t) => (
            <option key={t.id} value={"team:" + t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <div className={row}>
        <label className="min-w-0 flex-1 basis-44">
          Reservar para
          <select
            className={field + " mt-1 w-full"}
            value={target}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Só para mim</option>
            {groups.map((t) => (
              <option value={t.id} key={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        {!!free.length && (
          <label className="w-24">
            Quantidade
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max="100"
              className={field + " mt-1"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
        )}
        <div className={row + " self-end"}>
          {!!free.length && (
            <Button
              variant="secondary"
              disabled={!take || busy}
              onClick={() => select(free.slice(0, take).map((w) => w.id))}
            >
              Selecionar {take} {take === 1 ? "livre" : "livres"}
            </Button>
          )}
          <Button
            disabled={!valid.length || busy || (!!target && !groups.some((t) => t.id === target))}
            onClick={() =>
              send(
                { op: "claim", args: { works: valid, team: target || null } },
                { onSuccess: () => select([]) },
              )
            }
          >
            Reservar ({valid.length})
          </Button>
          {!!selected.length && (
            <Button variant="ghost" onClick={() => select([])}>
              Limpar
            </Button>
          )}
        </div>
      </div>
      {!!valid.length && (
        <details>
          <summary className="cursor-pointer text-xs font-medium">
            Conferir seleção · {valid.length}
          </summary>
          <ul className="mt-1 max-h-40 overflow-y-auto">
            {works
              .filter((w) => valid.includes(w.id))
              .map((w) => (
                <li key={w.id} className={row + " justify-between border-t py-1"}>
                  <span className="min-w-0 flex-1 break-words">{w.title}</span>
                  <button
                    className="min-h-9 text-xs underline"
                    onClick={() => select(selected.filter((id) => id !== w.id))}
                  >
                    Desmarcar
                  </button>
                </li>
              ))}
          </ul>
        </details>
      )}
      <p className="text-xs text-muted-foreground">
        Marque até 100 obras livres ou selecione as primeiras na ordem da lista. A reserva vale em
        todos os dispositivos. Os arquivos da fila ficam no aparelho que iniciou o envio.
      </p>
      {selected.length !== valid.length && (
        <p role="status">Uma obra saiu da seleção porque já foi reservada ou removida.</p>
      )}
    </div>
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
