import { Bird, Compass, Flame, Moon, Shield } from "lucide-react";
import type { Faction } from "@/lib/faction-api";
const icons = { flame: Flame, moon: Moon, portal: Compass, raven: Bird };
export function FactionEmblem({ faction, className = "" }: { faction: Pick<Faction, "emblem" | "accent_color" | "guild_xp">; className?: string }) {
  const Icon = icons[faction.emblem as keyof typeof icons] ?? Shield;
  return <span aria-hidden className={"grid shrink-0 place-items-center rounded-2xl border bg-background/40 " + className + ((faction.guild_xp ?? 0) >= 9500 ? " guild-emblem-awake" : "")} style={{ borderColor: faction.accent_color + "66", color: faction.accent_color }}><Icon className="h-6 w-6 sm:h-7 sm:w-7" /></span>;
}
