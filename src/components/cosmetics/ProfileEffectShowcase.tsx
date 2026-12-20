import { useState, type CSSProperties } from "react";
import { Crown, Eye, Flame, Ghost, Orbit, Pause, Play, Sparkles, Wind, Zap } from "lucide-react";
import { usePerformance } from "@/components/PerformanceProvider";
import { ProfileEffect } from "./ProfileEffect";
import { cosmeticPalette } from "@/lib/cosmetic-art";
import {
  isAnimeProfileStyle,
  isShinobiProfileStyle,
  type ManhwaProfileStyle,
  type ShinobiProfileStyle,
} from "@/lib/profile-effects";
import { formatCoins } from "@/lib/coins";
import type { CosmeticRow } from "@/lib/cosmetics";

const symbols = {
  storm: Zap,
  chakra: Wind,
  kitsune: Flame,
  crimson: Eye,
  "shadow-army": Ghost,
  monarch: Crown,
  dungeon: Orbit,
  dragon: Sparkles,
} satisfies Record<ShinobiProfileStyle | ManhwaProfileStyle, typeof Zap>;

// Decorative backdrops from the Eternal collection. The studio previews the effect alone.
const backdrops = {
  storm: "volta",
  chakra: "jade",
  kitsune: "kitsune",
  crimson: "ronin",
  "shadow-army": "nox",
  monarch: "lyra",
  dungeon: "chrono",
  dragon: "astral",
};

/** The showcase only receives active shop records; choosing an effect is a local try-on. */
export function ProfileEffectShowcase({
  items,
  suspended = false,
  onPreview,
}: {
  items: CosmeticRow[];
  suspended?: boolean;
  onPreview: (item: CosmeticRow, trigger: HTMLButtonElement) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const { ready, reducedMotion, mode } = usePerformance();
  const selected = items.find((item) => item.id === selectedId) ?? items[0];
  if (!selected) return null;
  const staticMode = !ready || reducedMotion || mode === "light";
  const collection = isShinobiProfileStyle(selected.effect?.style ?? "") ? "Shinobi" : "Manhwa";

  const style = selected.effect?.style;
  if (!isAnimeProfileStyle(style)) return null;
  return (
    <section
      className="shop-spotlight"
      aria-label="Coleções Shinobi e Manhwa"
      style={{ "--tone": cosmeticPalette(selected.preview).base } as CSSProperties}
    >
      <div className="shop-art" aria-hidden>
        <img src={"/collections/supreme/" + backdrops[style] + "-banner.webp"} alt="" />
        <ProfileEffect
          slug={selected.slug}
          effect={selected.effect}
          color={selected.preview}
          compact
          animation={paused || suspended || staticMode ? "none" : selected.animation}
        />
      </div>
      <div className="shop-copy" aria-live="polite" aria-atomic="true">
        <span>Efeito de perfil · {collection}</span>
        <strong>{selected.name}</strong>
        <button
          type="button"
          onClick={(event) => onPreview(selected, event.currentTarget)}
          aria-label={`Experimentar ${selected.name}`}
          aria-haspopup="dialog"
        >
          <Eye size={16} aria-hidden />
          Experimentar
        </button>
        {selected.coin_price !== null && <span>{formatCoins(selected.coin_price)} EC</span>}
      </div>
      <button
        type="button"
        className="shop-motion"
        disabled={staticMode}
        aria-pressed={paused || staticMode}
        aria-label={
          staticMode
            ? "Vitrine com movimento reduzido"
            : paused
              ? "Reproduzir vitrine"
              : "Pausar vitrine"
        }
        onClick={() => setPaused((value) => !value)}
      >
        {paused || staticMode ? (
          <Play size={13} aria-hidden="true" />
        ) : (
          <Pause size={13} aria-hidden="true" />
        )}
      </button>
      <div className="shop-effects" role="group" aria-label="Escolher efeito da vitrine">
        {items.map((item) => {
          const style = item.effect?.style;
          if (!isAnimeProfileStyle(style)) return null;
          const Icon = symbols[style];
          return (
            <button
              key={item.id}
              type="button"
              style={{ "--effect-tone": cosmeticPalette(item.preview).base } as CSSProperties}
              aria-pressed={selected.id === item.id}
              aria-label={`Selecionar ${item.name}`}
              title={item.name}
              onClick={() => setSelectedId(item.id)}
            >
              <Icon size={19} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
