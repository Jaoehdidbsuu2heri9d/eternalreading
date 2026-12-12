import { useId, type CSSProperties } from "react";
import { ArrowUp, Book, BookOpen, Calendar, Coins, Compass, Crown, Eye, Flame, Gem, Globe, Heart, KeyRound, Layers, LibraryBig, Lock, Medal, MessageCircle, Moon, Palette, Shield, ShoppingBag, Sparkles, Star, Sun, Swords, ThumbsUp, Trophy, Users, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { achievementTier } from "@/lib/achievement-art";

const icons: Record<string, LucideIcon> = {
  book: Book, "book-open": BookOpen, star: Star, flame: Flame, zap: Zap, crown: Crown, trophy: Trophy,
  shield: Shield, heart: Heart, library: LibraryBig, compass: Compass, globe: Globe,
  "message-circle": MessageCircle, "thumbs-up": ThumbsUp, sparkles: Sparkles, calendar: Calendar, medal: Medal,
  swords: Swords, gem: Gem, palette: Palette, layers: Layers, coins: Coins, "shopping-bag": ShoppingBag,
  sun: Sun, key: KeyRound, moon: Moon, eye: Eye, lock: Lock, "arrow-up": ArrowUp, users: Users,
};
const sizes = { xs: "h-9 w-9", sm: "h-14 w-14", md: "h-[76px] w-[76px]", lg: "h-24 w-24", hero: "h-32 w-32" };
const glyphs = { xs: 15, sm: 23, md: 30, lg: 38, hero: 48 };
export function AchievementEmblem({ rarity, icon, locked = false, hidden = false, size = "md", celebrate = false }: {
  rarity: string; icon?: string | null; locked?: boolean; hidden?: boolean; size?: keyof typeof sizes; celebrate?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const tier = achievementTier(rarity, hidden);
  const Icon = hidden ? Lock : (icon && Object.prototype.hasOwnProperty.call(icons, icon) ? icons[icon] : Trophy) ?? Trophy;
  const elite = !hidden && (tier.key === "lendario" || tier.key === "mitico");
  return <span aria-hidden="true" data-achievement-emblem={tier.key} data-locked={locked ? "true" : "false"}
    className={`achievement-emblem relative isolate grid shrink-0 place-items-center ${sizes[size]} ${locked && !hidden ? "opacity-65 saturate-50" : ""} ${celebrate ? "achievement-reveal" : ""}`}
    style={{ "--achievement-tone": tier.color, color: tier.color } as CSSProperties}>
    <svg viewBox="0 0 80 80" fill="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={id + "-metal"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".9"/><stop offset=".24" stopColor={tier.color}/><stop offset=".58" stopColor={tier.metal}/><stop offset="1" stopColor={tier.color}/></linearGradient>
        <radialGradient id={id + "-core"} cx=".4" cy=".25" r=".85"><stop stopColor={tier.dark}/><stop offset="1" stopColor="#0c0b13"/></radialGradient>
      </defs>
      {elite && <g stroke={tier.color} strokeOpacity=".55" strokeWidth="1.3"><path d="M2 27 9 19M2 53 9 61M71 19 78 27M71 61 78 53"/><path d="M40 0v7M40 73v7"/></g>}
      <path d={tier.shape} fill={tier.dark} stroke={`url(#${id}-metal)`} strokeWidth="2.3" strokeLinejoin="round"/>
      <path d={tier.shape} transform="translate(6 6) scale(.85)" fill={`url(#${id}-core)`} stroke={tier.color} strokeOpacity=".45" strokeWidth="1"/>
      <circle cx="40" cy="40" r="25" stroke={tier.color} strokeOpacity=".24" strokeWidth="1"/>
      <path d="M40 12 43 16 40 20 37 16Z M40 60 43 64 40 68 37 64Z" fill={tier.color} fillOpacity=".85"/>
      {tier.rank >= 2 && <path d="m11 40 4-4 4 4-4 4z m50 0 4-4 4 4-4 4z" fill={tier.color} fillOpacity=".6"/>}
      {elite && <path d="M22 22 26 18M54 18 58 22M18 54 22 58M58 58 62 54" stroke={tier.color} strokeWidth="1.4" strokeLinecap="round"/>}
    </svg>
    <Icon className="relative z-[1]" size={glyphs[size]} strokeWidth={1.8}/>
  </span>;
}
export function AchievementRarity({ rarity, hidden = false }: { rarity: string; hidden?: boolean }) {
  const tier = achievementTier(rarity, hidden);
  return <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold uppercase tracking-wide" style={{ color: tier.color, borderColor: tier.color + "44", backgroundColor: tier.color + "0c" }}><span aria-hidden className="h-1.5 w-1.5 shrink-0 rotate-45" style={{ backgroundColor: tier.color }}/>{tier.label}</span>;
}
