import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDomain } from "@/lib/media";
import { Send, Flag, Trash2 } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { supabase } from "@/integrations/supabase/client";
import { type Message, usePeerAction } from "@/lib/peers";

function MessageBody({ body }: { body: string }) {
  const match = /^📚 Recomendo ([^\n]+)\n\/obra\/([a-zA-Z0-9_-]+)$/.exec(body);
  if (!match) return <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{body}</p>;
  return (
    <Link className="inline-flex min-h-11 items-center underline [overflow-wrap:anywhere]"
      to="/obra/$slug" params={{ slug: match[2]! }}>
      📚 Recomendo {match[1]} →
    </Link>
  );
}

export function PrivateChat({ me, peer }: { me: string; peer: string }) {
  const mine = useDomain(me);
  const theirs = useDomain(peer);
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const qc = useQueryClient();
  const action = usePeerAction(me);
  const chat = useInfiniteQuery({
    queryKey: ["peer-chat", me, peer],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc("peer_chat", {
        p_peer: peer,
        ...(pageParam ? { p_before: pageParam } : {}),
      });
      if (error) throw error;
      return data as unknown as Message[];
    },
    getNextPageParam: (rows) => (rows.length === 40 ? rows[0]?.id : undefined),
    gcTime: 0,
    retry: 1,
    refetchInterval: 5000,
  });
  const rows = chat.data?.pages.slice().reverse().flat() ?? [];
  const latest = rows.at(-1)?.id;
  const { mutate: read } = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("peer_action", {
        p_peer: peer,
        p_kind: "read",
        p_data: { id },
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["peer-inbox", me] }),
  });
  useEffect(() => {
    if (!latest) return;
    if (follow.current && list.current) list.current.scrollTop = list.current.scrollHeight;
    const seen = () => {
      if (!document.hidden) read(latest);
    };
    seen();
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [latest, read]);
  return (
    <div className="min-w-0">
      <div
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 85;
        }}
        role="log"
        aria-label="Mensagens privadas"
        className="h-[min(43dvh,30rem)] min-h-48 space-y-3 overflow-auto overscroll-contain px-3 py-4 sm:px-5"
      >
        {chat.hasNextPage && (
          <Button
            size="sm"
            variant="ghost"
            disabled={chat.isFetching}
            onClick={() => void chat.fetchNextPage()}
          >
            Mensagens anteriores
          </Button>
        )}
        {chat.isPending ? (
          <p>Buscando mensagens…</p>
        ) : chat.isError ? (
          <Button variant="outline" onClick={() => chat.refetch()}>
            Tentar carregar a conversa
          </Button>
        ) : !rows.length ? (
          <p className="mx-auto max-w-xs py-10 text-center text-sm text-muted-foreground">
            Comece a conversa. Que história vocês querem ler juntos?
          </p>
        ) : (
          rows.map((m) => (
            <div
              key={m.id}
              className={"flex items-end gap-1 " + (m.mine ? "flex-row-reverse" : "")}
            >
              <div
                data-domain={m.mine ? mine : theirs}
                className={
                  "domain-bubble max-w-[80%] rounded-2xl px-3 py-2 text-sm " +
                  (m.mine ? "rounded-br-sm bg-violet-700 text-white" : "rounded-bl-sm bg-secondary")
                }
              >
                <MessageBody body={m.body} />
                <time className="mt-1 block text-right text-[10px] opacity-80">
                  {new Date(m.sent_at).toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </div>
              <button
                className="grid size-10 shrink-0 place-items-center text-muted-foreground hover:text-foreground"
                aria-label={m.mine ? "Excluir mensagem" : "Denunciar mensagem"}
                disabled={action.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      m.mine
                        ? "Excluir esta mensagem para os dois?"
                        : "Enviar somente esta mensagem à moderação para análise?",
                    )
                  )
                    action.mutate({ kind: m.mine ? "delete" : "report", peer, data: { id: m.id } });
                }}
              >
                {m.mine ? <Trash2 size={15} /> : <Flag size={15} />}
              </button>
            </div>
          ))
        )}
      </div>
      <form
        className="flex gap-2 border-t border-border p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim() || action.isPending) return;
          follow.current = true;
          action.mutate(
            { kind: "send", peer, data: { body: draft.trim() } },
            { onSuccess: () => setDraft("") },
          );
        }}
      >
        <input
          className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-base"
          placeholder="Escreva uma mensagem…"
          aria-label="Mensagem privada"
          maxLength={1500}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          readOnly={action.isPending}
        />
        <Button
          type="submit"
          size="icon"
          className="size-11"
          aria-label="Enviar mensagem"
          disabled={!draft.trim() || action.isPending}
        >
          <Send size={18} />
        </Button>
      </form>
    </div>
  );
}
