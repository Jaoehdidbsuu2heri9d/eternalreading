import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { UsersRound } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { currentRoom, rememberRoom, roomKey, useContacts, usePeerAction } from "@/lib/peers";
import { eternalSupabase } from "@/lib/eternal-database";

type Position = { username: string; waiting: boolean; page?: number | null };
export function ReadTogether({
  me,
  chapter,
  activePage,
  onJump,
}: {
  me: string;
  chapter: string;
  activePage: number;
  onJump: (index: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [room, setRoom] = useState(() => currentRoom(me, chapter));
  const [paused, setPaused] = useState(false);
  const action = usePeerAction(me);
  const pos = useQuery<Position | null>({
    queryKey: ["peer-position", me, chapter, room?.room, paused],
    enabled: !!room,
    retry: false,
    gcTime: 0,
    refetchInterval: (q) => (q.state.data === null ? false : 5000),
    queryFn: async ({ signal }) => {
      const { data, error } = await eternalSupabase
        .rpc("peer_position", {
          p_room: room!.room,
          p_chapter: chapter,
          p_page: paused ? null : activePage + 1,
        })
        .abortSignal(signal);
      if (error) throw error;
      return data as Position | null;
    },
  });
  const current = pos.isSuccess && !pos.data ? null : room;
  const contacts = useContacts(open && !current ? me : undefined, open);
  const friends = contacts.data?.filter((c) => c.state === "friend") ?? [];
  const page = pos.data?.page;
  const waiting = pos.data?.waiting;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="relative h-11 w-11 shrink-0"
        aria-label="Ler juntos"
        title="Ler juntos"
        onClick={() => setOpen(true)}
      >
        <UsersRound className="h-5 w-5" />
        {current && (
          <span
            className={
              "absolute right-1 top-1 size-2 rounded-full " +
              (paused || waiting || !pos.data
                ? "bg-amber-300"
                : "bg-emerald-400 motion-safe:animate-pulse")
            }
          />
        )}
      </Button>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogTitle>Ler juntos</DialogTitle>
        <DialogDescription>
          Após o aceite, vocês compartilham apenas a página deste capítulo por até 2 horas. Cada um
          mantém seu ritmo e seu progresso.
        </DialogDescription>
        {current ? (
          <div className="space-y-3">
            {pos.isError ? (
              <p role="alert">Sem conexão com a dupla. Tentando novamente…</p>
            ) : !pos.data ? (
              <p>Conectando…</p>
            ) : (
              <p className="break-words text-sm font-medium">
                @{pos.data.username} ·{" "}
                {waiting
                  ? "Aguardando aceite"
                  : page
                    ? "Página " + page
                    : "Sem página compartilhada"}
              </p>
            )}
            <fieldset disabled={action.isPending} className="flex flex-wrap gap-2">
              {page && !pos.isError && (
                <Button
                  onClick={() => {
                    setOpen(false);
                    requestAnimationFrame(() => onJump(page - 1));
                  }}
                >
                  Ir à página {page}
                </Button>
              )}
              {waiting === false && (
                <Button
                  variant="outline"
                  onClick={() => {
                    if (!paused) {
                      try {
                        sessionStorage.removeItem(roomKey(me, chapter));
                      } catch {
                        /* session only */
                      }
                    } else rememberRoom(me, chapter, current.room, current.peer);
                    setPaused(!paused);
                  }}
                >
                  {paused ? "Voltar a compartilhar" : "Pausar minha página"}
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={() =>
                  action.mutate(
                    { kind: "end", peer: current.peer, data: { room: current.room } },
                    {
                      onSuccess: () => {
                        try {
                          sessionStorage.removeItem(roomKey(me, chapter));
                        } catch {
                          /* session only */
                        }
                        setRoom(null);
                        setPaused(false);
                      },
                    },
                  )
                }
              >
                {waiting ? "Cancelar convite" : "Encerrar dupla"}
              </Button>
            </fieldset>
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            {room && <p>A sessão anterior terminou.</p>}
            {contacts.isPending ? (
              <p>Buscando amizades…</p>
            ) : contacts.isError ? (
              <Button variant="outline" onClick={() => contacts.refetch()}>
                Tentar carregar amigos
              </Button>
            ) : !friends.length ? (
              <p>Adicione um amigo para começar.</p>
            ) : (
              <>
                <p className="text-muted-foreground">
                  Escolha um amigo. O convite expira em 15 minutos.
                </p>
                {friends.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border p-2"
                  >
                    <span className="truncate font-medium">@{c.username}</span>
                    {c.session ? (
                      <Link
                        className="shrink-0 p-2 text-primary"
                        to="/amigos"
                        search={{ com: c.id }}
                      >
                        Ver sessão
                      </Link>
                    ) : (
                      <Button
                        size="sm"
                        disabled={action.isPending}
                        onClick={() =>
                          action.mutate(
                            { kind: "invite", peer: c.id, data: { chapter } },
                            {
                              onSuccess: (id) => {
                                if (id) {
                                  rememberRoom(me, chapter, id, c.id);
                                  setPaused(false);
                                  setRoom({ peer: c.id, room: id });
                                }
                              },
                            },
                          )
                        }
                      >
                        Convidar
                      </Button>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}
        <Link
          className="py-2 text-center text-sm font-semibold text-primary"
          to="/amigos"
          search={current ? { com: current.peer } : {}}
        >
          {current ? "Abrir conversa" : "Amigos e mensagens"}
        </Link>
      </DialogContent>
    </Dialog>
  );
}
