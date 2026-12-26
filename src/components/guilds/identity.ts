import {
  Bird,
  Compass,
  Flame,
  Moon,
  Crown,
  Sword,
  Snowflake,
  Cat,
  Ghost,
  Gem,
  Feather,
  Skull,
  Sun,
  Zap,
  Eye,
  Mountain,
  PawPrint,
  Leaf,
  type LucideIcon,
} from "lucide-react";
import type { Faction, GuildStyle } from "@/lib/faction-api";
export const symbols: Record<string, [string, LucideIcon]> = {
  flame: ["Chama", Flame],
  moon: ["Lua", Moon],
  portal: ["Portal", Compass],
  raven: ["Corvo", Bird],
  crown: ["Coroa", Crown],
  sword: ["Espada", Sword],
  snow: ["Geada", Snowflake],
  cat: ["Gato", Cat],
  ghost: ["Fantasma", Ghost],
  gem: ["Cristal", Gem],
  feather: ["Pluma", Feather],
  skull: ["Caveira", Skull],
  sun: ["Sol", Sun],
  zap: ["Raio", Zap],
  eye: ["Oráculo", Eye],
  mountain: ["Montanha", Mountain],
  paw: ["Pata", PawPrint],
  leaf: ["Folha", Leaf],
};
export type Insignia = Pick<
  Faction,
  "emblem" | "accent_color" | "guild_xp" | "guild_style" | "guild_tag"
>;
export function design(f?: Insignia): GuildStyle & { color: string } {
  return {
    color: f?.accent_color ?? "#C4B5FD",
    icon: f?.emblem ?? "moon",
    secondary: "#8554ef",
    shape: "shield",
    font: "modern",
    finish: "glass",
    pattern: "plain",
    ...f?.guild_style,
  };
}
