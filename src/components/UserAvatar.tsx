import { MemberFrame } from "@/components/premium/MemberArt";
import { memberStyle, type PremiumIdentity, type MemberStyle } from "@/lib/premium/identity";
import { DomainBadge } from "@/components/cosmetics/Domain";
import { CosmeticImage } from "@/components/cosmetics/CosmeticImage";
import { FrameLayer, type FrameLike } from "@/components/cosmetics/FrameLayer";

import { usePerformance } from "@/components/PerformanceProvider";
import { avatarStill, useSignedUrl, useEquipped } from "@/lib/media";
import { cn } from "@/lib/utils";
import { hasEffect, useVisibleAnim, type CosmeticEffect } from "@/lib/cosmetics";
import { AuraEffect } from "@/components/cosmetics/AuraEffect";
import { useCosmeticMedia } from "@/components/cosmetics/CosmeticPreview";
export type { FrameLike } from "@/components/cosmetics/FrameLayer";

/**
 * Avatar com camadas fixas, usado em todo o site:
 * 1. efeitos atrás (borda animada)  2. foto  3. moldura (anel, efeito ou arte enviada)  4. badge.
 * Sem foto: inicial do nome sobre o gradiente padrão.
 */
export function UserAvatar({
  userId, username, avatarPath, avatarUrl, size = 40, showFrame = true, className,
  signature, autoDesign, previewSrc, previewAura, previewFrame, previewIcon, badge, motionPaused = false,
}: {
  userId?: string | undefined;
  username: string;
  signature?: PremiumIdentity | null | undefined;
  autoDesign?: MemberStyle;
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
  const { ref: avatarRef, near, pausedClass } = useVisibleAnim<HTMLSpanElement>(!userId || size >= 80);
  const { device, reducedMotion, protectedMode } = usePerformance();
  const still = motionPaused || device.saveData || reducedMotion || protectedMode;
  const path = still && avatarPath ? avatarStill(avatarPath) : avatarPath;
  const signed = useSignedUrl("avatars", near ? path : null);
  const { data: equipped } = useEquipped(near && showFrame ? userId : undefined);
  const icon = previewIcon ?? (showFrame ? equipped?.["badge"] : undefined);
  const iconSrc = useCosmeticMedia(icon?.media_path, icon?.media_url);
  const frameItem: FrameLike | undefined = previewFrame ?? (showFrame ? equipped?.["frame"] : undefined);
  const automatic = !signature?.member_frame || signature.member_frame==="auto";
  const design = automatic && frameItem ? null : automatic && autoDesign ? autoDesign : memberStyle(signature,"member_frame");
  const src = previewSrc ?? (near ? signed ?? avatarUrl : null);
  const borderItem = showFrame ? equipped?.["border"] : undefined;
  const aura = previewAura ?? (borderItem && hasEffect(borderItem.effect) ? { effect: borderItem.effect, color: borderItem.preview, animation: borderItem.animation } : null);

  return (
    <span ref={avatarRef} className={`relative inline-flex shrink-0 ${motionPaused ? "cos-paused" : pausedClass}`} style={{ width: size, height: size }}>
      {near && aura && <AuraEffect effect={aura.effect} color={aura.color} avatarSize={size} animation={motionPaused ? "none" : aura.animation ?? "glow"} />}
      <span className={cn("relative inline-flex h-full w-full items-center justify-center overflow-hidden rounded-full", !src && "gradient-eternal", className)}>
        {src ? (
          <img src={src} alt={`Foto de ${username}`} loading={size >= 80 ? "eager" : "lazy"} fetchPriority={size >= 80 ? "high" : "auto"} decoding="async" width={size} height={size} className="h-full w-full object-cover" />
        ) : (
          <span className="font-semibold text-primary-foreground" style={{ fontSize: size * 0.4 }}>
            {username.charAt(0).toUpperCase()}
          </span>
        )}
      </span>
      {(near || previewFrame) && (design
        ? <MemberFrame design={design} compact={size<58} paused={motionPaused || protectedMode || reducedMotion} />
        : frameItem && <AvatarFrame frame={frameItem} size={size} paused={motionPaused} />)}
      {near && !iconSrc && <DomainBadge slug={icon?.slug} size={Math.max(14, size * 0.37)} />}
      {near && iconSrc && icon?.media_type !== "video" && <span aria-hidden className="pointer-events-none absolute -bottom-[7%] -left-[7%] z-[2] aspect-square rounded-full bg-slate-950/95 p-[2%] shadow-md ring-1 ring-white/25" style={{ width: Math.max(14, size * .37) }}>
        <CosmeticImage src={iconSrc} className="size-full object-contain" paused={motionPaused} />
      </span>}
      {badge && <span className="absolute -bottom-1 -right-1 z-10">{badge}</span>}
    </span>
  );
}

function AvatarFrame({ frame, size, paused }: { frame: FrameLike; size: number; paused: boolean }) {
  const media = useCosmeticMedia(frame.media_path, frame.media_url);
  return <FrameLayer frame={frame} media={media} size={size} paused={paused} solidRing />;
}
