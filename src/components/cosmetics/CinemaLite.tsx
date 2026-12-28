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

// Both stages stay inside the cover and reuse the equipped artwork.
export function CinemaLite({
  tier,
  ambientOnly = false,
  house,
  frameSlug,
  theme,
  color,
}: {
  ambientOnly?: boolean;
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
    if (!tier || finished || ambientOnly) return;
    // Clean up even if the browser cancels the CSS animation.
    const timer = window.setTimeout(() => setFinished(true), tier === "lite" ? 1650 : 2650);
    return () => window.clearTimeout(timer);
  }, [tier, finished, ambientOnly]);

  if (!tier) return null;
  const seed = Array.from(theme).reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 0);
  const aura = auraFor(frameSlug);
  const relic = relicFor(frameSlug);
  const SymbolIcon = aura ? auras[aura] : (symbols[seed % symbols.length] ?? Gem);
  const crest = house ? (
    <SupremeInsignia house={house} />
  ) : relic ? (
    <RelicCrest kind={relic} />
  ) : (
    <SymbolIcon size={40} strokeWidth={1.6} />
  );
  if (finished || ambientOnly) {
    // A small moving emblem and a single vector trail replace the full scene on mobile.
    const style = /ronin|tora|volta|swords/.test(theme)
      ? "slash"
      : /fenix|ignis|phoenix|sol/.test(theme)
        ? "flame"
        : /kitsune|rosal|seraphine|jade/.test(theme)
          ? "petal"
          : "orbit";
    return (
      <span aria-hidden="true" className="cinema-trail" data-path={style} style={{ color }}>
        <svg viewBox="0 0 118 40" fill="currentColor">
          <path d="M0 27 Q49 12 96 19 Q52 17 0 27 M32 32 Q58 22 94 22 Q52 25 32 32" />
          <path
            d="M40 8l1 5 5 1-5 1-1 5-1-5-5-1 5-1zM76 23l1 5 6 1-6 1-1 5-1-5-6-1 6-1z"
            fill="white"
          />
          <circle cx="18" cy="18" r="1.6" />
          <circle cx="66" cy="10" r="2" />
        </svg>
        {crest}
      </span>
    );
  }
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
      {crest}
    </span>
  );
}
