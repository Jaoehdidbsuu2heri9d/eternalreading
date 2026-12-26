import { Shield } from "lucide-react";
import { design, symbols, type Insignia } from "./guilds/identity";
import "./guilds/identity.css";
export function FactionEmblem({
  faction,
  className = "",
}: {
  faction: Insignia;
  className?: string;
}) {
  const { icon, color, shape, secondary } = design(faction);
  const Icon = symbols[icon]?.[1] ?? Shield;
  return (
    <span
      aria-hidden
      data-shape={shape}
      className={
        "guild-crest shrink-0 " +
        className +
        ((faction.guild_xp ?? 0) >= 9500 ? " guild-emblem-awake" : "")
      }
      style={{
        color,
        backgroundImage:
          "linear-gradient(145deg,white," + color + " 27%," + secondary + " 65%," + color + ")",
      }}
    >
      <span
        style={{
          backgroundImage: "radial-gradient(ellipse at top," + secondary + "80,transparent 80%)",
        }}
      >
        <Icon size="54%" />
      </span>
    </span>
  );
}
