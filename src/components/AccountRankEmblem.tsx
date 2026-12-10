import {
  Crown,
  Diamond,
  Flame,
  Gem,
  Shield,
  ShieldCheck,
  Sparkles,
  Swords,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { AccountRank } from "@/lib/account-ranks";

type EmblemSize = "xs" | "sm" | "md";

const RANK_ICONS: Record<AccountRank["key"], LucideIcon> = {
  bronze: Shield,
  prata: ShieldCheck,
  ouro: Crown,
  platina: Gem,
  diamante: Diamond,
  lendario: Flame,
  monarca: Swords,
  deus: Sparkles,
};

const SIZE_STYLES: Record<EmblemSize, { shell: string; icon: number; sparkle: number }> = {
  xs: { shell: "h-9 w-8", icon: 14, sparkle: 9 },
  sm: { shell: "h-12 w-10", icon: 19, sparkle: 11 },
  md: { shell: "h-16 w-14", icon: 25, sparkle: 14 },
};

/** Brasão da classe de conta: desenho próprio, independente dos cosméticos equipados. */
export function AccountRankEmblem({
  rank,
  size = "sm",
  showLabel = false,
  muted = false,
}: {
  rank: AccountRank;
  size?: EmblemSize;
  showLabel?: boolean;
  muted?: boolean;
}) {
  const Icon = RANK_ICONS[rank.key];
  const dimensions = SIZE_STYLES[size];
  const isApex = rank.key === "monarca" || rank.key === "deus";

  return (
    <span
      className="inline-flex min-w-0 items-center gap-2"
      role="img"
      aria-label={`Classe ${rank.name}, a partir do nível ${rank.levelMin}`}
      title={`${rank.name} · nível ${rank.levelMin}+`}
    >
      <span
        aria-hidden="true"
        className={`relative isolate grid shrink-0 place-items-center ${dimensions.shell} transition-transform duration-300 ${muted ? "grayscale opacity-35" : "hover:scale-105"} ${isApex && !muted ? "motion-safe:animate-pulse" : ""}`}
        style={{
          filter: muted ? undefined : `drop-shadow(0 0 9px ${rank.color}45)`,
        }}
      >
        <svg viewBox="0 0 64 72" className="absolute inset-0 h-full w-full" fill="none">
          <path
            d="M32 3 55 12V34C55 49 45 61 32 68 19 61 9 49 9 34V12L32 3Z"
            fill={rank.color}
            fillOpacity={muted ? 0.045 : 0.17}
            stroke={rank.color}
            strokeWidth="2"
          />
          <path
            d="M32 9 49 16V34C49 46 42 55 32 62 22 55 15 46 15 34V16L32 9Z"
            stroke={rank.color}
            strokeOpacity={muted ? 0.28 : 0.7}
            strokeWidth="1.4"
          />
          <path d="M19 20 24 18M40 18 45 20" stroke={rank.color} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {isApex && !muted ? (
          <Sparkles
            className="absolute right-0 top-0"
            size={dimensions.sparkle}
            style={{ color: rank.color }}
            aria-hidden="true"
          />
        ) : null}
        <Icon
          size={dimensions.icon}
          strokeWidth={2.25}
          style={{ color: rank.color }}
          aria-hidden="true"
        />
      </span>
      {showLabel ? (
        <span className="flex min-w-0 flex-col leading-tight">
          <strong className="truncate text-xs font-black sm:text-sm" style={{ color: rank.color }}>
            {rank.name}
          </strong>
          <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:text-[10px]">
            Classe · nível {rank.levelMin}+
          </span>
        </span>
      ) : null}
    </span>
  );
}
