import {
  Cake,
  Flower2,
  Gem,
  Gift,
  Heart,
  Leaf,
  MoonStar,
  PartyPopper,
  Rabbit,
  Snowflake,
  Sparkles,
  Sun,
  TreePine,
  type LucideIcon,
} from "lucide-react";

type ChestStyle = { label: string; color: string; Icon: LucideIcon };
const styles: Record<string, ChestStyle> = {
  christmas: { label: "Natal", color: "#80e8ff", Icon: TreePine },
  halloween: { label: "Halloween", color: "#ff9948", Icon: MoonStar },
  easter: { label: "Páscoa", color: "#f7acd9", Icon: Rabbit },
  new_year: { label: "Ano-Novo", color: "#ffdb72", Icon: Sparkles },
  valentines: { label: "Dia dos Namorados", color: "#ff87a5", Icon: Heart },
  eternal_birthday: { label: "Aniversário Eternal", color: "#c6a0ff", Icon: Cake },
  carnival: { label: "Carnaval", color: "#39f2d0", Icon: PartyPopper },
  sakura: { label: "Festival Sakura", color: "#ff98cd", Icon: Flower2 },
  summer: { label: "Verão", color: "#4ee7ff", Icon: Sun },
  autumn: { label: "Outono", color: "#ffa35e", Icon: Leaf },
  winter_festival: { label: "Festival de Inverno", color: "#a4d6ff", Icon: Snowflake },
  black_friday: { label: "Black Friday", color: "#c69fff", Icon: Gem },
};

export function eventChestStyle(kind: string): ChestStyle {
  return styles[kind] ?? { label: "Personalizado", color: "#b3acff", Icon: Gift };
}

// '*' includes event_kind once 0057 is installed. Older rows stay compatible.
export function eventKindOf(crate: unknown): string | null {
  return crate &&
    typeof crate === "object" &&
    "event_kind" in crate &&
    typeof crate.event_kind === "string"
    ? crate.event_kind
    : null;
}
