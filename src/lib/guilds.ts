import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const roles = {
  founder: "Fundador",
  deputy: "Vice-líder",
  officer: "Oficial",
  veteran: "Veterano",
  member: "Membro",
};
export const modes = { open: "Aberta", request: "Por aprovação", invite: "Só por convite" };
export const levelOf = (xp: number) => Math.min(50, 1 + Math.floor(xp / 500));
export function capacity(level: number) {
  return level >= 50
    ? 100
    : level >= 30
      ? 65
      : level >= 20
        ? 50
        : level >= 10
          ? 35
          : level >= 5
            ? 25
            : 15;
}
export function league(level: number) {
  return level >= 50
    ? "Eternal"
    : level >= 40
      ? "Monarca"
      : level >= 30
        ? "Mestre"
        : level >= 20
          ? "Diamante"
          : level >= 10
            ? "Ouro"
            : level >= 5
              ? "Prata"
              : "Bronze";
}
type Access = "invite" | "request" | "blocked";
type Role = keyof typeof roles;
type Center = {
  inbox?: Record<string, Access>;
  slug?: string;
  role: Role;
  moderator: boolean;
  notice: string;
  treasury: number;
  score: number;
  unlocks: string[];
  members: { username: string; role: Role; points: number; self: boolean }[];
  access: { username: string; kind: Access }[] | null;
  feed:
    | {
        id: string;
        username: string | null;
        self: boolean;
        body: string;
        sent_at: string;
        activity: boolean;
      }[]
    | null;
};
export function useGuilds(
  userId: string | undefined,
  active: boolean,
  changed: (action: string) => void,
) {
  const qc = useQueryClient();
  const center = useQuery({
    queryKey: ["guild-center", userId],
    enabled: !!userId && active,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("guild_center");
      if (error) throw error;
      const current = data as unknown as Center;
      const membership = qc.getQueryData<{ faction_slug: string } | null>([
        "eternal-my-faction",
        userId,
      ]);
      if (membership !== undefined && membership?.faction_slug !== current.slug) {
        void qc.invalidateQueries({ queryKey: ["eternal-my-faction", userId] });
        void qc.invalidateQueries({ queryKey: ["eternal-factions-v2"] });
      }
      return current;
    },
    refetchInterval: active ? 15000 : false,
    gcTime: 0,
    refetchIntervalInBackground: false,
  });
  const mutation = useMutation({
    mutationFn: async ({
      action,
      slug,
      payload,
    }: {
      action: string;
      slug: string;
      payload: Record<string, string>;
    }) => {
      const rpc = action === "edit" || action === "create" ? "guild_design" : "guild_action";
      const { data, error } = await supabase.rpc(rpc, {
        p_action: action,
        p_slug: slug,
        p_data: payload,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: async (message, { action }) => {
      if (action !== "chat") toast.success(message);
      const keys = ["guild-center"];
      if (["create", "leave", "kick", "transfer", "rank", "edit", "banner"].includes(action)) {
        keys.push(
          "eternal-my-faction",
          "eternal-factions-v2",
          "eternal-faction-overview",
          "eternal-faction-top-members",
          "guild-badges",
          "profile-faction",
          "dragon-faction-theme",
          "guild-war",
          "faction-my-season-rank",
          "faction-season-scores",
          "faction-season-members-counts",
          "faction-mission-dashboard",
        );
      }
      await Promise.all(keys.map((key) => qc.invalidateQueries({ queryKey: [key] })));
      changed(action);
    },
    onError: (e) => toast.error(e.message),
  });
  return {
    center: center.data,
    failed: center.isError,
    busy: mutation.isPending,
    retry: () => void center.refetch(),
    run: async (action: string, slug: string, payload: Record<string, string> = {}) => {
      try {
        await mutation.mutateAsync({ action, slug, payload });
        return true;
      } catch {
        return false;
      }
    },
  };
}
export type GuildControls = ReturnType<typeof useGuilds>;
