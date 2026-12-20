import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Heart, MessageCircle, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { supabase } from "@/integrations/supabase/client";
import { useContacts, usePeerAction } from "@/lib/peers";

export function PeerControls({ me, id }: { me: string; id: string }) {
  const contacts = useContacts(me);
  const link = contacts.data?.find((c) => c.id === id);
  const action = usePeerAction(me);
  const pair = useQuery({
    queryKey: ["peer-couple", id],
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("peer_couple", { p_user: id });
      if (error) throw error;
      return data as { username: string; since: string } | null;
    },
  });
  if (!contacts.isSuccess) return null;
  return (
    <>
      {pair.data?.username && (
        <Link
          to="/perfil/$username"
          params={{ username: pair.data.username }}
          className="inline-flex max-w-full flex-wrap items-center gap-1 break-all rounded-xl border border-rose-300/30 bg-rose-400/10 px-3 py-2 text-xs font-semibold text-rose-200"
        >
          <Heart size={14} fill="currentColor" /> com @{pair.data.username} ·{" "}
          {new Date(pair.data.since).toLocaleDateString("pt-BR")}
        </Link>
      )}
      {me === id || link?.state === "friend" ? (
        <Link
          to="/amigos"
          search={me === id ? {} : { com: id }}
          className="gradient-eternal inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-white"
        >
          {me === id ? (
            <>
              <Users size={16} />
              Meus amigos
            </>
          ) : (
            <>
              <MessageCircle size={16} />
              Mensagem
            </>
          )}
        </Link>
      ) : (
        <fieldset className="flex flex-wrap gap-2" disabled={action.isPending}>
          {!link && (
            <Button size="sm" onClick={() => action.mutate({ peer: id, kind: "request" })}>
              <UserPlus size={15} /> Adicionar amigo
            </Button>
          )}
          {link?.state === "received" && (
            <Button size="sm" onClick={() => action.mutate({ peer: id, kind: "accept" })}>
              Aceitar amizade
            </Button>
          )}
          {(link?.state === "sent" || link?.state === "received") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => action.mutate({ peer: id, kind: "dismiss" })}
            >
              {link.state === "sent" ? "Cancelar pedido" : "Recusar"}
            </Button>
          )}
          {link?.state === "blocked" ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => action.mutate({ peer: id, kind: "unblock" })}
            >
              Desbloquear
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (window.confirm("Bloquear pedidos, mensagens e convites desta pessoa?"))
                  action.mutate({ peer: id, kind: "block" });
              }}
            >
              Bloquear contato
            </Button>
          )}
        </fieldset>
      )}
    </>
  );
}
