import { useEffect, useRef, type CSSProperties } from "react";
import { observeNearViewport } from "@/hooks/use-near-viewport";
import { usePerformance } from "@/components/PerformanceProvider";
import { cosmeticMotion } from "@/lib/cosmetic-art";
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
  const { mode, reducedMotion } = usePerformance();
  const still =
    (paused || mode === "light" || reducedMotion) &&
    /\.(gif|apng|png|webp)(?:$|[?#])/i.test(src) &&
    !src.startsWith("/collections/");
  const canvas = useRef<HTMLCanvasElement>(null);
  // A still poster also preserves transparent WebP/PNG artwork. The image
  // never needs readback, so signed and cross-origin sources work alike.
  useEffect(() => {
    const target = canvas.current;
    if (!still || !target) return;
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
      target.width = Math.max(1, Math.round(image.naturalWidth * scale));
      target.height = Math.max(1, Math.round(image.naturalHeight * scale));
      target.getContext("2d")?.drawImage(image, 0, 0, target.width, target.height);
    };
    const stop = observeNearViewport(target, "150px", (near) => {
      if (near && !image.src) image.src = src;
    });
    return () => {
      stop();
      image.onload = null;
    };
  }, [src, still]);
  return still ? (
    <canvas key={src} ref={canvas} aria-hidden className={className} />
  ) : (
    <img aria-hidden src={src} alt="" loading="lazy" decoding="async" className={className} />
  );
}

export function FrameMedia({
  src,
  size,
  animation,
  color,
  paused = false,
}: {
  src: string;
  size: number;
  animation: string;
  color: string;
  paused?: boolean;
}) {
  const { mode, reducedMotion } = usePerformance();
  const motion = paused || mode === "light" || reducedMotion ? "none" : cosmeticMotion(animation);
  const pad = Math.round(size * 0.18);
  return (
    <span
      aria-hidden
      className="cosmetic-ring-art"
      data-motion={motion}
      style={{ inset: -pad, color, "--spark-size": Math.max(2, size / 16) + "px" } as CSSProperties}
    >
      <CosmeticImage src={src} className="size-full object-contain" paused={paused} />
      {motion !== "none" && (
        <span className="cosmetic-ring-sparks">
          <i />
          <i />
          <i />
        </span>
      )}
    </span>
  );
}
