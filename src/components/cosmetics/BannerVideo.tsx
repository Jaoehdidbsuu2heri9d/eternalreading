import { useEffect, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { usePerformance } from "@/components/PerformanceProvider";

/** Decorative videos never autoplay outside the viewport or in a background tab.
 * On constrained devices, remove the video source to release the decoder. */
export function BannerVideo({ src, className, poster, style }: { src: string; className?: string; poster?: string; style?: CSSProperties }) {
  const { ref, near } = useNearViewport<HTMLVideoElement>("50px");
  const { mode, device, ready, hidden, reducedMotion } = usePerformance();
  const allowed = ready && near && !hidden && !reducedMotion && mode !== "light";
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (allowed) {
      if (video.getAttribute("src") !== src) video.setAttribute("src", src);
      void video.play().catch(() => undefined);
    } else {
      video.pause();
      if ((device.mobile || mode !== "full" || reducedMotion) && video.hasAttribute("src")) { video.removeAttribute("src"); video.load(); }
    }
  }, [src, allowed, mode, reducedMotion, device.mobile, ref]);
  useEffect(() => {
    const video = ref.current;
    return () => { if (video) { video.pause(); video.removeAttribute("src"); video.load(); } };
  }, [ref]);
  return <video ref={ref} muted loop playsInline preload="none" poster={poster} aria-hidden style={style}
    className={cn("h-full w-full object-cover", className)} />;
}
