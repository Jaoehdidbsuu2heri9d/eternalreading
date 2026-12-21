import {
  BookOpen,
  Feather,
  Compass,
  Swords,
  Shield,
  Flame,
  Crown,
  Moon,
  Eclipse,
  Orbit,
  Gem,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import "./reader-titles.css";
import {
  type ReaderTitle,
  RARITY_LABEL,
  RARITY_STYLE,
  titleForLevel,
  useTitles,
} from "@/lib/titles";

const marks: Record<number, LucideIcon> = {
  1: BookOpen,
  5: Feather,
  10: Compass,
  20: Swords,
  30: Shield,
  40: Flame,
  50: Crown,
  60: Moon,
  70: Eclipse,
  80: Orbit,
  90: Gem,
  100: Sparkles,
};
export function TitleMark({ title, size = 14 }: { title: ReaderTitle; size?: number }) {
  const Icon = marks[title.level_min] ?? BookOpen;
  return <Icon aria-hidden size={size} className="shrink-0" />;
}

/** Selo do título de leitor, colorido pela raridade (brilho sutil nas raras). */
export function TitleBadge({ level, className = "" }: { level: number; className?: string }) {
  const { data: titles } = useTitles();
  const t = titleForLevel(titles, level);
  if (!t) return null;
  return <ReaderSeal title={t} className={className} />;
}

export function ReaderSeal({
  title: t,
  className = "",
}: {
  title: ReaderTitle;
  className?: string;
}) {
  const s = RARITY_STYLE[t.rarity];
  return (
    <span
      title={`${t.name} — ${RARITY_LABEL[t.rarity]} · ${t.description}`}
      data-tier={t.rarity}
      className={`reader-seal relative isolate inline-flex max-w-full items-center gap-1.5 overflow-hidden align-middle rounded-full bg-secondary/60 px-2 py-0.5 text-[11px] font-semibold ring-1 ${s.text} ${s.ring} ${className}`}
      style={s.glow ? { filter: s.glow } : undefined}
    >
      <TitleMark title={t} />
      <span className="min-w-0 whitespace-normal break-words">{t.name}</span>
    </span>
  );
}
