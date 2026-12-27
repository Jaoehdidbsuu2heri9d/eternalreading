import { useEffect, useState } from "react";
import { Crown, Flame, Gem, MoonStar, Sparkles, Swords } from "lucide-react";
import { auraFor, relicFor, type Aura } from "@/lib/frame-style";
import { RelicCrest } from "./RelicArt";
import type { House } from "@/lib/supreme";
import { SupremeInsignia } from "./SupremeArt";

const auras = {
  shadow: MoonStar,
  ruby: Gem,
  divine: Crown,
  void: Sparkles,
  phoenix: Flame,
  swords: Swords,
} satisfies Record<Aura, typeof Gem>;
const symbols = [Crown, Flame, Gem, MoonStar, Sparkles, Swords];

// Keep the crest inside the cover. No separate backdrop, media or animation loop.
export function CinemaLite({
  tier,
  house,
  frameSlug,
  theme,
  color,
}: {
  tier: "lite" | "balanced" | undefined;
  house: House | undefined;
  frameSlug: string | undefined;
  theme: string;
  color: string;
}) {
  const [finished, setFinished] = useState(false);
  const [started, setStarted] = useState(tier);
  if (tier && !started) setStarted(tier);
  if (started && tier !== started && !finished) setFinished(true);

  useEffect(() => {
    if (!tier || finished) return;
    // Clean up even if the browser cancels the CSS animation.
    const timer = window.setTimeout(() => setFinished(true), tier === "lite" ? 1650 : 2650);
    return () => window.clearTimeout(timer);
  }, [tier, finished]);

  if (!tier || finished) return null;
  const seed = Array.from(theme).reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 0);
  const aura = auraFor(frameSlug);
  const relic = relicFor(frameSlug);
  const SymbolIcon = aura ? auras[aura] : (symbols[seed % symbols.length] ?? Gem);
  return (
    <span
      aria-hidden="true"
      className="reader-local-seal"
      data-cinema={tier}
      data-house={house}
      data-theme={theme}
      style={{ color }}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setFinished(true);
      }}
    >
      <svg className="cinema-rays" viewBox="-120 -50 240 100" fill="currentColor">
        <path d="M-120 0 -42 -2 -35 0 -42 2Z M120 0 42 -2 35 0 42 2Z" />
        <path d="M-96 -22 -52 -10 -35 -13 -52 -6Z M96 -22 52 -10 35 -13 52 -6Z M-80 14 -49 7 -36 11 -49 10Z M80 14 49 7 36 11 49 10Z" />
        <path
          fill="white"
          d="M-71 -9 -69 -2 -65 0 -69 2 -71 9 -73 2 -77 0 -73 -2Z M71 -9 73 -2 77 0 73 2 71 9 69 2 65 0 69 -2Z"
        />
        {tier === "balanced" && (
          <circle r="45" fill="none" stroke="currentColor" strokeDasharray="30 4 2 4" />
        )}
      </svg>
      {house ? (
        <SupremeInsignia house={house} />
      ) : relic ? (
        <RelicCrest kind={relic} />
      ) : (
        <SymbolIcon size={40} strokeWidth={1.6} />
      )}
    </span>
  );
}
