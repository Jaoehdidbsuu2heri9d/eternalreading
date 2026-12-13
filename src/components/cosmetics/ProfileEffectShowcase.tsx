import { useState, type CSSProperties } from "react";
import { Crown, Eye, Flame, Ghost, Orbit, Pause, Play, Sparkles, Wind, Zap } from "lucide-react";
import { usePerformance } from "@/components/PerformanceProvider";
import { CosmeticStudioPreview, type StudioProfile } from "./CosmeticStudioPreview";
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

/** The showcase only receives active shop records; choosing an effect is a local try-on. */
export function ProfileEffectShowcase({
  items,
  profile,
  suspended = false,
  onPreview,
}: {
  items: CosmeticRow[];
  profile: StudioProfile | null;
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

  return (
    <section
      className="cosmetic-shop-hero__feature cosmetic-effect-showcase"
      aria-label="Coleções Shinobi e Manhwa"
    >
      <div className="cosmetic-effect-showcase__topline">
        <span>Shinobi & Manhwa</span>
        <button
          type="button"
          className="cosmetic-effect-showcase__motion"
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
          <span>{staticMode ? "Estática" : paused ? "Reproduzir" : "Pausar"}</span>
        </button>
      </div>
      <button
        type="button"
        className="cosmetic-effect-showcase__preview"
        onClick={(event) => onPreview(selected, event.currentTarget)}
        aria-label={`Experimentar ${selected.name}`}
        aria-haspopup="dialog"
      >
        <CosmeticStudioPreview
          item={selected}
          profile={profile}
          compact
          paused={paused || suspended || staticMode}
        />
        <span className="cosmetic-effect-showcase__try">
          <Eye size={13} aria-hidden="true" /> Experimentar no perfil
        </span>
      </button>
      <div className="cosmetic-effect-showcase__selection" aria-live="polite" aria-atomic="true">
        <strong>{selected.name}</strong>
        <span>
          {collection}
          {selected.coin_price !== null ? ` · ${formatCoins(selected.coin_price)} EC` : ""}
        </span>
      </div>
      <div
        className="cosmetic-effect-showcase__choices"
        role="group"
        aria-label="Escolher efeito da vitrine"
      >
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
