import { useEffect, useRef } from "react";
import { observeNearViewport, useNearViewport } from "@/hooks/use-near-viewport";
import { usePerformance } from "@/components/PerformanceProvider";
import { cosmeticMotion } from "@/lib/cosmetic-art";
import { FrameAccents } from "./FrameAccents";
import { BannerVideo } from "./BannerVideo";
import "./cosmetic-image.css";

export function CosmeticImage({
  src,
  className,
  paused = false,
}: {
  src: string;
  className: string;
  paused?: boolean;
}) {
  const { mode, reducedMotion, hidden, device } = usePerformance();
  const still =
    (paused || mode === "light" || reducedMotion) &&
    /\.(gif|apng|png|webp)(?:$|[?#])/i.test(src) &&
    !/^\/collections\/[^/]+\.png$/i.test(src);
  const { ref, near } = useNearViewport<HTMLImageElement>("160px", false, device.mobile && !still);
  const canvas = useRef<HTMLCanvasElement>(null);
  // A still poster also preserves transparent WebP/PNG artwork. The image
  // never needs readback, so signed and cross-origin sources work alike.
  useEffect(() => {
    const target = canvas.current;
    if (hidden || !still || !target) return;
    let pending: HTMLImageElement | undefined;
    const release = () => {
      if (pending) {
        pending.onload = pending.onerror = null;
        pending.removeAttribute("src");
        pending = undefined;
      }
      target.width = target.height = 1;
    };
    const stop = observeNearViewport(target, "150px", (near) => {
      if (!near) return release();
      const image = new Image();
      pending = image;
      image.decoding = "async";
      image.onload = () => {
        if (pending !== image) return;
        // A small badge does not need a full banner-sized bitmap.
        const edge = Math.max(target.clientWidth, target.clientHeight);
        const cap = device.mobile ? 768 : 1024;
        const limit = edge ? Math.min(cap, Math.ceil(edge * Math.min(window.devicePixelRatio, 2))) : cap;
        const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
        target.width = Math.max(1, Math.round(image.naturalWidth * scale));
        target.height = Math.max(1, Math.round(image.naturalHeight * scale));
        target.getContext("2d")?.drawImage(image, 0, 0, target.width, target.height);
        image.onload = null;
        image.removeAttribute("src");
        pending = undefined;
      };
      image.src = src;
    });
    return () => {
      stop();
      release();
    };
  }, [src, still, hidden, device.mobile]);
  return still ? (
    <canvas key={src} ref={canvas} aria-hidden className={className} />
  ) : (
    <img ref={ref} aria-hidden src={near && !hidden ? src : undefined} alt="" loading="lazy" decoding="async" className={className} />
  );
}

export function FrameMedia({
  src,
  size,
  animation,
  color,
  slug,
  video,
  accentOnly,
  paused = false,
}: {
  src: string;
  size: number;
  animation: string;
  color: string;
  slug?: string | null | undefined;
  video?: boolean;
  accentOnly?: boolean;
  paused?: boolean;
}) {
  const { ready, mode, reducedMotion, hidden } = usePerformance();
  const still = paused || !ready || hidden || mode === "light" || reducedMotion;
  const motion = still ? "none" : cosmeticMotion(animation);
  const pad = Math.round(size * 0.18);
  return (
    <span
      aria-hidden
      className="cosmetic-ring-art"
      data-motion={size < 48 ? "none" : motion}
      style={{ inset: -pad, color }}
    >
      {video ? (
        <BannerVideo src={src} className="size-full object-contain" />
      ) : (
        <CosmeticImage src={src} className="size-full object-contain" paused={still} />
      )}
      {!still && (motion !== "none" || accentOnly) && (
        <svg viewBox="0 0 100 100" className="cosmetic-ring-sparks">
          <FrameAccents
            theme="star"
            slug={slug}
            motion={motion}
            radius={41}
            compact={size < 48}
            limited={mode !== "full" || size < 80}
          />
        </svg>
      )}
    </span>
  );
}
