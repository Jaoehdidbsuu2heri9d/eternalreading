import { usePerformance } from "@/components/PerformanceProvider";
import { hasEffect, type CosmeticEffect } from "@/lib/cosmetics";
import { cosmeticPalette } from "@/lib/cosmetic-art";
import { AuraEffect } from "./AuraEffect";
import { FrameArtwork } from "./FrameArtwork";
import { FrameMedia } from "./CosmeticImage";

export interface FrameLike {
  preview: string;
  animation: string;
  rarity?: string | null | undefined;
  slug?: string | null | undefined;
  frame_category?: string | null | undefined;
  effect?: CosmeticEffect | null | undefined;
  media_url?: string | null | undefined;
  media_path?: string | null | undefined;
  media_type?: string | null | undefined;
}

/** The same frame is used in the catalog, inventory, editor and public avatars.
 * A stationary item can receive a separate rim highlight without moving its art. */
export function FrameLayer({
  frame,
  size,
  media,
  paused = false,
  solidRing = false,
}: {
  frame: FrameLike;
  size: number;
  media: string | null | undefined;
  paused?: boolean;
  solidRing?: boolean;
}) {
  const { mode, reducedMotion, frameMotion } = usePerformance();
  const still = paused || reducedMotion || mode === "light" || frameMotion === "off";
  const animation = still ? "none" : frame.animation;
  const accentOnly = !still && frameMotion === "all" && animation === "none";
  const ring = Math.max(2, Math.round(size / 20));
  const color = cosmeticPalette(frame.preview).base;
  const video = frame.media_type === "video";
  if (media && !(video && still)) {
    return (
      <FrameMedia
        src={media}
        size={size}
        slug={frame.slug}
        video={video}
        animation={animation}
        color={color}
        paused={still}
        accentOnly={accentOnly}
      />
    );
  }
  const thickness = hasEffect(frame.effect) ? Math.max(1, ring - 1) : ring;
  return (
    <>
      {solidRing && (
        <span
          aria-hidden
          className="pointer-events-none absolute rounded-full"
          style={{ inset: -ring, boxShadow: `0 0 0 ${thickness}px ${color}` }}
        />
      )}
      {hasEffect(frame.effect) && (
        <AuraEffect
          effect={frame.effect}
          color={frame.preview}
          avatarSize={size}
          animation={animation}
        />
      )}
      <FrameArtwork
        size={size}
        rarity={frame.rarity}
        color={frame.preview}
        animation={animation}
        accentOnly={accentOnly}
        slug={frame.slug}
        category={frame.frame_category}
      />
    </>
  );
}
