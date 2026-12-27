import { DomainBadge, DomainPreview } from "./Domain";
import { domainFor, houseFor } from "@/lib/supreme";
import { SupremeAtmosphere } from "./SupremeArt";
import { CosmeticImage } from "./CosmeticImage";
import { AuraEffect } from "@/components/cosmetics/AuraEffect";
import { BannerVideo } from "@/components/cosmetics/BannerVideo";
import { CosmeticMotion, usePerformance } from "@/components/PerformanceProvider";
import { cosmeticText, hasEffect, useVisibleAnim, type CosmeticEffect } from "@/lib/cosmetics";
import { useSignedUrl } from "@/lib/media";
import { cn } from "@/lib/utils";
import { FrameLayer } from "./FrameLayer";
import { ProfileEffect } from "@/components/cosmetics/ProfileEffect";
import { cosmeticPalette } from "@/lib/cosmetic-art";
import { Gem } from "lucide-react";

/** Fundo CSS de um item: imagem enviada, gradiente ou cor. */
export function cosmeticBackground(preview: string, mediaUrl?: string | null): string {
  if (mediaUrl) return `center / cover no-repeat url("${mediaUrl}")`;
  return preview;
}

/** Link final da mídia do item: arquivo enviado (privado, link assinado) ou link externo. */
export function useCosmeticMedia(mediaPath?: string | null, mediaUrl?: string | null) {
  const signed = useSignedUrl("cosmetic-media", mediaPath ?? null);
  return mediaPath ? signed : mediaUrl ?? null;
}

/** Banner/fundo de cosmético: vídeo em loop ou imagem/gradiente, com animação opcional. */
export function CosmeticSurface({
  slug, preview, animation, mediaUrl, mediaPath, mediaType, className, children, paused = false,
}: { slug?: string | null | undefined; preview: string; animation: string; mediaUrl?: string | null | undefined; mediaPath?: string | null | undefined; mediaType?: string | null | undefined; className?: string; children?: React.ReactNode; paused?: boolean }) {
  const { ref, near, pausedClass } = useVisibleAnim<HTMLDivElement>(false);
  const src = useCosmeticMedia(near ? mediaPath : null, near ? mediaUrl : null) ?? (slug === "first-dawn-banner" ? "/collections/dawn/sky.svg" : slug === "connect-orbit-banner" ? "/collections/connect/bridge.svg" : null);
  const { reducedMotion, mode, ready } = usePerformance();
  const house = !mediaPath && !mediaUrl ? houseFor(slug, "banner") : undefined;
  const video = mediaType === "video" && src;
  const still = paused || reducedMotion || mode === "light" || animation === "none";
  const movement = ["drift", "spin", "pulse", "glow"].includes(animation) ? animation : "none";
  return (
    <div ref={ref} className={cn("relative isolate overflow-hidden", still && "cosmetic-surface--still", pausedClass, className)}
      style={{ background: preview }}>
      {house && <SupremeAtmosphere house={house} compact active={ready && near && !still} />}
      {!video && !house && <span aria-hidden className={cn("cosmetic-surface__art", `cosmetic-surface__art--${movement}`)} style={{ background: preview }}>{src && <CosmeticImage src={src} className="size-full object-cover" paused={paused} />}</span>}
      {video && !paused && <BannerVideo src={src} className="absolute inset-0" />}
      {!video && animation === "shimmer" && <span aria-hidden className="cosmetic-surface__sheen" />}
      {children && <div className="relative z-[1] h-full">{children}</div>}
    </div>
  );
}

export function BannerSurface(props: React.ComponentProps<typeof CosmeticSurface>) {
  return <CosmeticMotion><CosmeticSurface {...props} /></CosmeticMotion>;
}

/** Miniatura visual de um cosmético, por categoria. Animação pausa fora da tela. */
export function CosmeticPreview({
  stage,
  frameTuning,
  kind,
  preview,
  animation,
  mediaUrl,
  mediaPath,
  mediaType,
  effect,
  slug,
  frameCategory,
  rarity,
  name,
  className,
}: {
  stage?: number | undefined;
  frameTuning?: import("@/lib/frame-style").Tuning | null | undefined;
  kind: string; preview: string; animation: string; mediaUrl?: string | null | undefined; mediaPath?: string | null | undefined;
  mediaType?: string | null | undefined; effect?: CosmeticEffect | null | undefined; slug?: string | null | undefined; frameCategory?: string | null | undefined; rarity?: string | null | undefined; name?: string | undefined; className?: string | undefined;
}) {
  const { ref, near, pausedClass } = useVisibleAnim<HTMLDivElement>(false);
  const needsMedia = near && (kind === "frame" || kind === "badge");
  const resolvedMedia = useCosmeticMedia(needsMedia ? mediaPath : null, needsMedia ? mediaUrl : null);

  if (kind === "theme" && (slug === "first-dawn-theme" || domainFor(slug, "theme"))) return <DomainPreview slug={slug} />;
  if (kind === "banner" || kind === "background") {
    const Surface = kind === "banner" ? BannerSurface : CosmeticSurface;
    return <Surface slug={slug} preview={preview} animation={animation} mediaUrl={mediaUrl} mediaPath={mediaPath} mediaType={mediaType} className={cn("h-24 w-full", className)} />;
  }

  let inner: React.ReactNode;
  if (kind === "border" && hasEffect(effect)) {
    inner = (
      <span className="relative inline-flex h-14 w-14">
        <AuraEffect effect={effect} color={preview} avatarSize={56} animation={animation} />
        <span className="gradient-eternal relative h-14 w-14 rounded-full border-2 border-background" />
      </span>
    );
  } else if (kind === "frame") {
    inner = (
      <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full">
        <span className="gradient-eternal relative h-14 w-14 rounded-full border-2 border-background" />
        <FrameLayer
          size={56}
          media={resolvedMedia}
          frame={{
            stage,
            frame_tuning: frameTuning,
            preview,
            animation,
            slug,
            rarity,
            effect,
            frame_category: frameCategory,
            media_type: mediaType,
          }}
        />
      </span>
    );
  } else if (kind === "border") {
    inner = (
      <CosmeticSurface preview={preview} animation={animation} className="h-16 w-28 rounded-xl p-[3px]">
        <span className="relative block h-full w-full rounded-[9px] bg-card" />
      </CosmeticSurface>
    );
  } else if (kind === "effect") {
    inner = <div className="relative isolate h-full w-full overflow-hidden bg-[#141620]">
      <ProfileEffect slug={slug} effect={effect} color={preview} animation={animation} compact />
      <div aria-hidden className="relative z-[1] flex h-full items-center gap-3 px-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 font-display text-white/80">E</span>
        <span className="space-y-2"><span className="block h-1.5 w-20 rounded-full bg-white/25" /><span className="block h-1 w-12 rounded-full bg-white/10" /></span>
      </div>
    </div>;
  } else if (kind === "badge" && !resolvedMedia && (slug === "first-dawn-badge" || domainFor(slug, "badge"))) {
    inner = <DomainBadge slug={slug} size={52} standalone />;
  } else if (kind === "badge") {
    const tone = cosmeticPalette(preview);
    inner = <span className="flex max-w-full items-center gap-3 px-4" style={{ color: tone.light }}>
      {resolvedMedia && mediaType !== "video" ? <CosmeticImage src={resolvedMedia} className="size-12 object-contain" /> : <span className="relative flex h-12 w-12 shrink-0 rotate-45 items-center justify-center rounded-xl border" style={{ borderColor: tone.base, background: `linear-gradient(145deg, ${tone.dark}, #151622)` }}><Gem className="h-6 w-6 -rotate-45" aria-hidden /></span>}
      <span className="min-w-0 text-sm font-semibold">{cosmeticText({ preview, name })}</span>
    </span>;
  } else {
    inner = <span className="text-gradient-eternal px-4 text-center text-lg font-semibold">{cosmeticText({ preview, name })}</span>;
  }
  return (
    <div ref={ref} className={cn("flex h-24 w-full items-center justify-center bg-surface-2/40", pausedClass, className)}>
      {inner}
    </div>
  );
}
