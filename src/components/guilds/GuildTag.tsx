import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { roles } from "@/lib/guilds";

type Badge = { tag: string; color: string; role_name: string; lvl: number };
const Badges = createContext<Record<string, Badge>>({});
export function GuildTags({ ids, children }: { ids: string[]; children: ReactNode }) {
  const users = [...new Set(ids)].sort();
  const { data } = useQuery({
    queryKey: ["guild-badges", users],
    enabled: !!users.length,
    staleTime: 60000,
    retry: false,
    queryFn: async () => {
      const result: Record<string, Badge> = {};
      for (let i = 0; i < users.length; i += 200) {
        const { data, error } = await supabase.rpc("guild_badges", {
          p_users: users.slice(i, i + 200),
        });
        if (error) throw error;
        for (const b of data ?? []) result[b.person] = b;
      }
      return result;
    },
  });
  return <Badges.Provider value={data ?? {}}>{children}</Badges.Provider>;
}
export function GuildTag({ id, full = false }: { id: string; full?: boolean }) {
  const b = useContext(Badges)[id];
  if (!b) return null;
  const role = roles[b.role_name as keyof typeof roles];
  return (
    <span
      title={role + " · Guilda nível " + b.lvl}
      className={
        "mr-1 inline-flex items-center gap-1 text-[10px] font-bold tracking-wide " +
        (b.lvl >= 10 ? "rounded-md border px-1.5 py-0.5 " : "")
      }
      style={{
        color: b.color,
        borderColor: b.color + "70",
        textShadow: b.lvl >= 30 ? "0 0 10px " + b.color : undefined,
      }}
    >
      {b.lvl >= 50 ? "♛ " : ""}[{b.tag}]{full ? " " + role + " · Nv. " + b.lvl : ""}
    </span>
  );
}
