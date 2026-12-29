import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useAuth";
import { toast } from "sonner";
export type EditorialTeam = { id: string; name: string; leader: string; members: string[] };
export type Reserve = { responsible: string; team: string | null; revision: string; since: string };
export type Desk = {
  me: string;
  owner: boolean;
  admins: { id: string; name: string }[];
  teams: EditorialTeam[];
  assignments: Record<string, Reserve>;
};
type Change = {
  op: "create" | "join" | "remove" | "dissolve" | "claim" | "release" | "move";
  args: Record<string, unknown>;
};
async function request(op: string, args: Record<string, unknown> = {}) {
  const { data, error } = await (supabase as SupabaseClient).rpc("publication_desk", { op, args });
  if (error?.code === "23505") throw new Error("Já existe uma guilda com esse nome.");
  if (error || !data?.assignments || !data?.me)
    throw new Error(
      error?.code === "P0001"
        ? error.message
        : "Não foi possível consultar as reservas. Confira a conexão e a migração 0099.",
    );
  return data as Desk;
}
export function usePublicationDesk() {
  const { user } = useSession(),
    client = useQueryClient();
  const key = ["publication-desk", user?.id];
  const state = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: () => request("view"),
    staleTime: 5000,
    refetchInterval: 15000,
    refetchOnWindowFocus: "always",
    retry: false,
  });
  const change = useMutation({
    mutationFn: ({ op, args }: Change) => request(op, args),
    onMutate: () => client.cancelQueries({ queryKey: key }),
    onSuccess: (data) => {
      client.setQueryData(key, data);
      toast.success("Equipe de publicação atualizada.");
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
  return {
    desk: state.data,
    failed: state.isError,
    refresh: state.refetch,
    busy: change.isPending,
    send: change.mutate,
  };
}
export function assignment(desk: Desk | undefined, work: string) {
  const current = desk?.assignments[work];
  const group = desk?.teams.find((t) => t.id === current?.team);
  const mine = !!current && current.responsible === desk?.me;
  const member = !!desk && !!group?.members.includes(desk.me);
  const allowed = !current || mine || member;
  const manage = !!current && (mine || !!desk?.owner || group?.leader === desk?.me);
  const username = desk?.admins.find((a) => a.id === current?.responsible)?.name;
  const label = current
    ? (group ? group.name + " · " : "") + (mine ? "Você" : "@" + (username ?? "ADM"))
    : "Livre";
  return { current, group, mine, member, allowed, manage, label };
}
