import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { roles } from "@/lib/guilds";

import { FactionEmblem } from "../FactionEmblem";
import { design, type Insignia } from "./identity";
type Badge = Pick<Insignia, "guild_style"> & {
  emblem?: string;
  tag: string;
  color: string;
  role_name: string;
  lvl: number;
};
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
        for (const b of data ?? []) result[b.person] = b as Badge;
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
      className="mr-1 inline-flex flex-wrap items-center gap-1 text-[10px] font-bold"
      style={{ color: b.color }}
    >
      <GuildMark
        faction={{
          guild_tag: b.tag,
          emblem: b.emblem ?? "moon",
          accent_color: b.color,
          guild_xp: (b.lvl - 1) * 500,
          guild_style: b.guild_style ?? {},
        }}
      />
      {full && role + " · Nv. " + b.lvl}
    </span>
  );
}
export function GuildMark({ faction }: { faction: Insignia }) {
  const { font, finish, secondary, color } = design(faction);
  const xp = faction.guild_xp ?? 0;
  if (!faction.guild_tag) return null;
  return (
    <span
      className="guild-mark"
      data-font={font}
      data-finish={finish}
      style={{
        color,
        borderColor: xp >= 4500 ? color : "transparent",
        backgroundImage:
          "linear-gradient(110deg," + secondary + "69, transparent 68%, " + color + "24)",
        textShadow: xp >= 14500 ? "0 0 8px currentColor" : undefined,
      }}
    >
      <FactionEmblem faction={{ ...faction, guild_xp: 0 }} className="size-4" />
      {faction.guild_tag}
      {xp >= 24500 && " ♛"}
    </span>
  );
}
