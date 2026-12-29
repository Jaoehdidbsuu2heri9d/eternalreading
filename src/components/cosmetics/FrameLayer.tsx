import { StarSeal } from "../era/StarSeal";
import { DawnFrame } from "./DawnFrame";
import { houseFor } from "@/lib/supreme";
import { SupremeFrame } from "./SupremeArt";
import { useEffect, useRef, type ReactNode } from "react";
import { AscendantArt } from "./AscendantArt";
import { RelicFrame } from "./RelicArt";
import { auraFor, relicFor, styleFor, type Tuning } from "@/lib/frame-style";
import { CosmeticMotion, usePerformance } from "@/components/PerformanceProvider";
import { hasEffect, type CosmeticEffect } from "@/lib/cosmetics";
import { cosmeticPalette } from "@/lib/cosmetic-art";
import { AuraEffect } from "./AuraEffect";
import { FrameArtwork } from "./FrameArtwork";
import { FrameMedia } from "./CosmeticImage";

export interface FrameLike {
  stage?: number | undefined;
  frame_tuning?: Tuning | null | undefined;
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
export function FrameLayer(props: React.ComponentProps<typeof FrameArt>) {
  return <CosmeticMotion><FrameArt {...props} /></CosmeticMotion>;
}

function FrameArt({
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
  const tone = styleFor(frame.frame_tuning).color ?? frame.preview;
  const color = cosmeticPalette(tone).base;
  const video = frame.media_type === "video";
  if (media && !(video && still)) {
    return (
      <Tuned tuning={frame.frame_tuning}>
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
      </Tuned>
    );
  }
  if (frame.slug === "connect-orbit-frame") return (
    <span aria-hidden className="pointer-events-none absolute -inset-[6%] z-[2] rounded-full border-2 border-teal-200 shadow-[0_0_9px_#55f4da88]">
      <span className={`absolute -inset-[7%] rounded-full border-2 border-x-violet-400 border-y-transparent ${still ? "" : "motion-safe:animate-[spin_7s_linear_infinite]"}`}>
        <i className="absolute left-0 top-1/2 size-[13%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-100 shadow-[0_0_8px_cyan]" />
        <i className="absolute right-0 top-1/2 size-[13%] -translate-y-1/2 translate-x-1/2 rotate-45 bg-violet-200 shadow-[0_0_8px_#a78bfa]" />
      </span>
    </span>
  );
  if(/^era-star-[1-5]-frame$/.test(frame.slug??""))return <StarSeal stage={Number(frame.slug!.split("-")[2])} active={!still}/>;
  if (frame.slug === "first-dawn-frame") return <DawnFrame active={!still} />;
  const house = houseFor(frame.slug, "frame");
  if (house)
    return (
      <Tuned tuning={frame.frame_tuning}>
        <SupremeFrame house={house} active={!still} color={color} small={size < 76} />
      </Tuned>
    );
  const relic = relicFor(frame.slug);
  if (relic)
    return (
      <Tuned tuning={frame.frame_tuning}>
        <RelicFrame kind={relic} color={color} size={size} active={!still} />
      </Tuned>
    );
  const kind = auraFor(frame.slug);
  if (kind)
    return (
      <Tuned tuning={frame.frame_tuning}>
        <AscendantArt kind={kind} level={frame.stage} size={size} color={color} active={!still} />
      </Tuned>
    );
  const thickness = hasEffect(frame.effect) ? Math.max(1, ring - 1) : ring;
  return (
    <Tuned tuning={frame.frame_tuning}>
      {solidRing && (
        <span
          aria-hidden
          className="pointer-events-none absolute rounded-full"
          style={{ inset: -ring, boxShadow: `0 0 0 ${thickness}px ${color}` }}
        />
      )}
      {hasEffect(frame.effect) && (
        <AuraEffect effect={frame.effect} color={tone} avatarSize={size} animation={animation} />
      )}
      <FrameArtwork
        size={size}
        stage={frame.stage}
        rarity={frame.rarity}
        color={tone}
        animation={animation}
        accentOnly={accentOnly}
        slug={frame.slug}
        category={frame.frame_category}
      />
    </Tuned>
  );
}

// Only affect the frame, never the photo, badge or a separate equipped border.
function Tuned({ tuning, children }: { tuning: Tuning | null | undefined; children: ReactNode }) {
  const root = useRef<HTMLSpanElement>(null);
  const tuned = Boolean(tuning);
  const { speed, intensity, color } = styleFor(tuning);
  const { mode, reducedMotion } = usePerformance();
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    function update() {
      for (const animation of element?.getAnimations?.({ subtree: true }) ?? []) {
        if (animation.playbackRate !== speed) animation.updatePlaybackRate?.(speed);
      }
      const video = element?.querySelector("video");
      if (video) video.playbackRate = speed;
    }
    let tick = 0;
    const schedule = () => {
      if (!tick)
        tick = requestAnimationFrame(() => {
          tick = 0;
          update();
        });
    };
    update();
    element.addEventListener("animationstart", schedule);
    element.addEventListener("loadedmetadata", update, true);
    return () => {
      cancelAnimationFrame(tick);
      element.removeEventListener("animationstart", schedule);
      element.removeEventListener("loadedmetadata", update, true);
    };
  }, [speed, tuned]);
  if (!tuning) return <>{children}</>;
  const light = mode === "light" || reducedMotion;
  const glow =
    light || (!color && intensity <= 1)
      ? ""
      : " drop-shadow(0 0 " + intensity * 2 + "px " + (color ?? "#faf0ff") + ")";
  return (
    <span
      ref={root}
      className="pointer-events-none absolute inset-0"
      style={{
        opacity: Math.min(1, 0.4 + 0.6 * intensity),
        filter: "brightness(" + (0.6 + 0.4 * intensity) + ")" + glow,
      }}
    >
      {children}
    </span>
  );
}
