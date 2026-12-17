import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export type PairRead = {
  id: string;
  host: string;
  chapter: string;
  slug: string;
  title: string;
  number: number;
  accepted: boolean;
  expires: string;
};
export type Contact = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  avatar_path: string | null;
  state: "friend" | "sent" | "received" | "blocked";
  unread: number;
  proposal: string | null;
  together_since: string | null;
  sharing: boolean;
  visible: boolean;
  session: PairRead | null;
};
export type Message = { id: string; mine: boolean; body: string; sent_at: string };
export type PeerCommand = {
  peer: string;
  kind:
    | "request"
    | "accept"
    | "dismiss"
    | "unfriend"
    | "block"
    | "unblock"
    | "propose"
    | "couple"
    | "decline"
    | "separate"
    | "visibility"
    | "send"
    | "delete"
    | "report"
    | "invite"
    | "join"
    | "end";
  data?: Record<string, string | boolean>;
};
export function useContacts(me: string | undefined, refresh = false) {
  return useQuery({
    queryKey: ["peer-inbox", me],
    enabled: !!me,
    retry: false,
    gcTime: 0,
    refetchInterval: refresh ? 15000 : false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("peer_inbox");
      if (error) throw error;
      return data as unknown as Contact[];
    },
  });
}
export function usePeerAction(me: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ peer, kind, data }: PeerCommand) => {
      const result = await supabase.rpc("peer_action", {
        p_peer: peer,
        p_kind: kind,
        p_data: data ?? {},
      });
      if (result.error) throw new Error(result.error.message);
      return result.data;
    },
    onSuccess: async (_, cmd) => {
      if (cmd.kind === "report") {
        toast.success("Denúncia enviada à moderação.");
        return;
      }
      if (cmd.kind === "block" || cmd.kind === "unfriend")
        qc.removeQueries({ queryKey: ["peer-chat", me, cmd.peer] });
      if (cmd.kind === "send" || cmd.kind === "delete") {
        await qc.invalidateQueries({ queryKey: ["peer-chat", me, cmd.peer] });
        return;
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["peer-inbox", me] }),
        qc.invalidateQueries({ queryKey: ["peer-couple"] }),
      ]);
    },
    onError: (e) => toast.error(e.message),
  });
}
export function roomKey(me: string, chapter: string) {
  return "eternal:dupla:" + me + ":" + chapter;
}
export function rememberRoom(me: string, chapter: string, room: string, peer: string) {
  try {
    sessionStorage.setItem(roomKey(me, chapter), JSON.stringify({ room, peer }));
  } catch {
    toast.error("O navegador bloqueou o armazenamento da sessão.");
  }
}
export function currentRoom(me: string, chapter: string): { room: string; peer: string } | null {
  try {
    const data = JSON.parse(sessionStorage.getItem(roomKey(me, chapter)) ?? "null");
    return typeof data?.room === "string" && typeof data?.peer === "string" ? data : null;
  } catch {
    return null;
  }
}
