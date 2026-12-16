import { usePerformance } from "@/components/PerformanceProvider";
import { CosmeticImage, FrameMedia } from "@/components/cosmetics/CosmeticImage";
import { BannerVideo } from "@/components/cosmetics/BannerVideo";

import { useSignedUrl, useEquipped } from "@/lib/media";
import { cn } from "@/lib/utils";
import { hasEffect, useVisibleAnim, type CosmeticEffect } from "@/lib/cosmetics";
import { AuraEffect } from "@/components/cosmetics/AuraEffect";
import { FrameArtwork } from "@/components/cosmetics/FrameArtwork";
import { useCosmeticMedia } from "@/components/cosmetics/CosmeticPreview";
import { cosmeticPalette } from "@/lib/cosmetic-art";

/** Moldura mínima usada para desenhar/visualizar (equipada ou em prévia). */
export interface FrameLike {
  preview: string; animation: string; rarity?: string | null; slug?: string | null; frame_category?: string | null; effect?: CosmeticEffect | null;
  media_url?: string | null; media_path?: string | null; media_type?: string | null;
}

/**
 * Avatar com camadas fixas, usado em todo o site:
 * 1. efeitos atrás (borda animada)  2. foto  3. moldura (anel, efeito ou arte enviada)  4. badge.
 * Sem foto: inicial do nome sobre o gradiente padrão.
 */
export function UserAvatar({
  userId, username, avatarPath, avatarUrl, size = 40, showFrame = true, className,
  previewSrc, previewAura, previewFrame, previewIcon, badge, motionPaused = false,
}: {
  userId?: string | undefined;
  username: string;
  avatarPath?: string | null | undefined;
  avatarUrl?: string | null | undefined;
  size?: number;
  showFrame?: boolean;
  /** Stops decorative media and animation in try-on previews. */
  motionPaused?: boolean;
  className?: string;
  previewSrc?: string | null;
  /** Mostra uma borda animada específica (prévia na loja). */
  previewAura?: { effect: CosmeticEffect; color: string; animation?: string } | null;
  /** Mostra uma moldura específica no lugar da equipada (prévia "Testar no meu perfil"). */
  previewFrame?: FrameLike | null;
  previewIcon?: FrameLike | null;
  badge?: React.ReactNode;
}) {
  const signed = useSignedUrl("avatars", avatarPath);
  const { ref: avatarRef, pausedClass } = useVisibleAnim<HTMLSpanElement>();
  const { reducedMotion, mode } = usePerformance();
  const { data: equipped } = useEquipped(showFrame ? userId : undefined);
  const icon = previewIcon ?? (showFrame ? equipped?.["badge"] : undefined);
  const iconSrc = useCosmeticMedia(icon?.media_path, icon?.media_url);
  const frameItem: FrameLike | undefined = previewFrame ?? (showFrame ? equipped?.["frame"] : undefined);
  const src = previewSrc ?? signed ?? avatarUrl ?? null;
  const borderItem = showFrame ? equipped?.["border"] : undefined;
  const aura = previewAura ?? (borderItem && hasEffect(borderItem.effect) ? { effect: borderItem.effect, color: borderItem.preview, animation: borderItem.animation } : null);

  return (
    <span ref={avatarRef} className={`relative inline-flex shrink-0 ${motionPaused ? "cos-paused" : pausedClass}`} style={{ width: size, height: size }}>
      {aura && <AuraEffect effect={aura.effect} color={aura.color} avatarSize={size} animation={motionPaused ? "none" : aura.animation ?? "glow"} />}
      <span className={cn("relative inline-flex h-full w-full items-center justify-center overflow-hidden rounded-full", !src && "gradient-eternal", className)}>
        {src ? (
          <img src={src} alt={`Foto de ${username}`} loading="lazy" decoding="async" width={size} height={size} className="h-full w-full object-cover" />
        ) : (
          <span className="font-semibold text-primary-foreground" style={{ fontSize: size * 0.4 }}>
            {username.charAt(0).toUpperCase()}
          </span>
        )}
      </span>
      {frameItem && <FrameLayer frame={motionPaused ? { ...frameItem, animation: "none" } : frameItem} size={size} reducedMotion={reducedMotion || mode === "light" || motionPaused} />}
      {iconSrc && icon?.media_type !== "video" && <span aria-hidden className="pointer-events-none absolute -bottom-[7%] -left-[7%] z-[2] aspect-square rounded-full bg-slate-950/95 p-[2%] shadow-md ring-1 ring-white/25" style={{ width: Math.max(14, size * .37) }}>
        <CosmeticImage src={iconSrc} className="size-full object-contain" paused={motionPaused} />
      </span>}
      {badge && <span className="absolute -bottom-1 -right-1 z-10">{badge}</span>}
    </span>
  );
}

/** Camada da moldura: arte enviada (imagem/vídeo leve), efeito desenhado, ou anel colorido. */
function FrameLayer({ frame, size, reducedMotion }: { frame: FrameLike; size: number; reducedMotion: boolean }) {
  const media = useCosmeticMedia(frame.media_path, frame.media_url);
  const ring = Math.max(2, Math.round(size / 20));
  const color = cosmeticPalette(frame.preview).base;
  if (media) {
    const pad = Math.round(size * 0.18);
    const st = { inset: -pad, width: size + pad * 2, height: size + pad * 2 };
    if (reducedMotion && frame.media_type === "video") {
      return <span aria-hidden className="pointer-events-none absolute rounded-full" style={{ inset: -ring, boxShadow: `0 0 0 ${ring}px ${color}` }} />;
    }
    return frame.media_type === "video"
      ? <BannerVideo src={media} className="pointer-events-none absolute max-w-none object-contain" style={st} />
      : <FrameMedia src={media} size={size} animation={frame.animation} color={color} paused={reducedMotion} />;
  }
  if (hasEffect(frame.effect)) {
    return (
      <>
        <span aria-hidden className="pointer-events-none absolute rounded-full" style={{ inset: -ring, boxShadow: `0 0 0 ${Math.max(1, ring - 1)}px ${color}` }} />
        <AuraEffect effect={frame.effect} color={frame.preview} avatarSize={size} animation={frame.animation} />
        <FrameArtwork size={size} rarity={frame.rarity} color={frame.preview} animation={frame.animation} slug={frame.slug} category={frame.frame_category} />
      </>
    );
  }
  return (
    <>
      <span aria-hidden className="pointer-events-none absolute rounded-full"
        style={{ inset: -ring, boxShadow: `0 0 0 ${ring}px ${color}` }} />
      <FrameArtwork size={size} rarity={frame.rarity} color={frame.preview} animation={frame.animation} slug={frame.slug} category={frame.frame_category} />
    </>
  );
}
