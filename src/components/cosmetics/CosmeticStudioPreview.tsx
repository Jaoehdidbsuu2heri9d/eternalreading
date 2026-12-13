import type { CSSProperties } from "react";
import { Check, Coins, Crown, Sparkles, X } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/common/EButton";
import { DialogClose, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CosmeticSurface } from "@/components/cosmetics/CosmeticPreview";
import { ProfileEffect } from "@/components/cosmetics/ProfileEffect";
import { cosmeticText, hasEffect, RARITY_COLOR, useVisibleAnim, type CosmeticRow } from "@/lib/cosmetics";
import { useEquipped } from "@/lib/media";
import { formatCoins } from "@/lib/coins";
import { PLAN_LABEL, type Profile } from "@/lib/types";
import "./cosmetic-shop.css";

export type StudioProfile = Pick<Profile, "id" | "username" | "display_name" | "avatar_path" | "avatar_url" | "bio" | "level" | "plan">;

/** A visual try-on only: never purchases, equips or changes the saved profile. */
export function CosmeticStudioPreview({ item, profile = null, useOwnProfile = true, compact = false, paused = compact }: {
  item: CosmeticRow;
  profile?: StudioProfile | null;
  useOwnProfile?: boolean;
  compact?: boolean;
  paused?: boolean;
}) {
  const realProfile = useOwnProfile ? profile : null;
  const equipped = useEquipped(realProfile?.id);
  const { ref, pausedClass } = useVisibleAnim<HTMLDivElement>();
  const background = item.kind === "background" || item.kind === "theme" ? item : equipped.data?.["background"];
  const banner = item.kind === "banner" ? item : equipped.data?.["banner"];
  const effect = item.kind === "effect" ? item : equipped.data?.["effect"];
  const selectedFrame = item.kind === "frame" ? item : null;
  const freeze = <T extends { media_type?: string; media_path?: string | null; media_url?: string | null; animation: string }>(source: T): T => {
    if (!paused) return source;
    const animatedMedia = source.media_type === "video" || /\.(gif|apng|webp)(?:$|[?#])/i.test(source.media_path ?? source.media_url ?? "");
    return { ...source, animation: "none", ...(animatedMedia ? { media_path: null, media_url: null } : {}) };
  };
  const displayName = realProfile?.display_name || realProfile?.username || "Seu perfil";
  const tone = RARITY_COLOR[item.rarity] ?? "#c4b5fd";
  const selectedTitle = cosmeticText(item.kind === "title" ? item : equipped.data?.["title"]);
  const legacyBorder = item.kind === "border" && !hasEffect(item.effect);
  return <div ref={ref} className={`cosmetic-studio ${compact ? "cosmetic-studio--compact" : ""} ${pausedClass} ${paused ? "cosmetic-studio--paused" : ""}`} data-kind={item.kind} style={{ "--studio-accent": tone } as CSSProperties}>
    <div className="cosmetic-studio__profile">
      {background && <CosmeticSurface {...surfaceProps(freeze(background))} className="cosmetic-studio__background" />}
      <div className="cosmetic-studio__backdrop" aria-hidden="true" />
      <div className="cosmetic-studio__banner">{banner ? <CosmeticSurface {...surfaceProps(freeze(banner))} className="cosmetic-studio__banner-art" /> : <div className="cosmetic-studio__banner-placeholder" aria-hidden="true"><i /><i /><span /></div>}</div>
      <div className="cosmetic-studio__body">
        <div className={`cosmetic-studio__avatar ${legacyBorder ? "cosmetic-studio__avatar--border" : ""}`} style={legacyBorder ? { background: item.preview } : undefined}>
          <UserAvatar userId={realProfile?.id} username={realProfile?.username ?? "Eternal"} avatarPath={realProfile?.avatar_path} avatarUrl={realProfile?.avatar_url}
            size={compact ? 60 : 88} showFrame={!!realProfile} motionPaused={paused}
            previewFrame={selectedFrame ? freeze(selectedFrame) : null}
            previewAura={item.kind === "border" && hasEffect(item.effect) ? { effect: item.effect, color: item.preview, animation: freeze(item).animation } : null} />
        </div>
        {realProfile && realProfile.plan !== "free" && <span className="cosmetic-studio__plan"><Crown size={12} aria-hidden="true" />{PLAN_LABEL[realProfile.plan]}</span>}
        <div className="cosmetic-studio__identity"><p className="cosmetic-studio__name">{displayName}</p>{realProfile && <p className="cosmetic-studio__username">@{realProfile.username}</p>}</div>
        {selectedTitle && <p className="cosmetic-studio__title"><Sparkles size={12} aria-hidden="true" />{selectedTitle}</p>}
        {item.kind === "badge" && <p className="cosmetic-studio__title"><Check size={13} aria-hidden="true" />{cosmeticText(item)}</p>}
        {!compact && <p className="cosmetic-studio__bio">{realProfile?.bio || "Um novo visual para acompanhar as suas histórias."}</p>}
        <div className="cosmetic-studio__chapter-lines" aria-hidden="true"><span /><span /><span /></div>
        {!compact && <div className="cosmetic-studio__reading-mark" aria-hidden="true"><span /><span /><span /><span /></div>}
      </div>
      {effect && <ProfileEffect effect={effect.effect} color={effect.preview} animation={paused ? "none" : effect.animation} compact={compact} className="cosmetic-studio__effect" />}
    </div>
  </div>;
}

function surfaceProps(item: { preview: string; animation: string; media_url?: string | null; media_path?: string | null; media_type?: string }) {
  return { preview: item.preview, animation: item.animation, mediaUrl: item.media_url, mediaPath: item.media_path, mediaType: item.media_type };
}

/** Remains reachable while a long preview scrolls on a narrow screen. */
export function CosmeticStudioHeader({ title, description, busy = false }: { title: string; description: string; busy?: boolean }) {
  return <DialogHeader className="cosmetic-studio-dialog__header text-left">
    <DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription>
    <DialogClose asChild><button type="button" className="cosmetic-studio-dialog__close" disabled={busy} aria-label="Fechar prévia"><X size={18} aria-hidden="true" /></button></DialogClose>
  </DialogHeader>;
}

/** Confirmation is intentionally separate from the try-on and its animation controls. */
export function CosmeticPurchaseConfirmation({ name, price, balance, busy, error, onConfirm, onCancel }: {
  name: string; price: number; balance: number; busy: boolean; error: string | null;
  onConfirm: () => void; onCancel: () => void;
}) {
  const enough = Number.isSafeInteger(price) && price >= 0 && balance >= price;
  return <section className="cosmetic-purchase-confirmation" aria-labelledby="cosmetic-purchase-title">
    <h3 id="cosmetic-purchase-title">Confirmar compra</h3>
    <p>Adicionar <strong>{name}</strong> ao seu inventário por <strong>{formatCoins(price)} Eternal Coins</strong>?</p>
    <dl><div><dt>Saldo atual</dt><dd>{formatCoins(balance)} EC</dd></div><div><dt>Após a compra</dt><dd>{enough ? `${formatCoins(balance - price)} EC` : "Saldo insuficiente"}</dd></div></dl>
    {error && <p role="alert" className="cosmetic-purchase-error">{error}</p>}
    <div className="cosmetic-purchase-confirmation__actions"><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Voltar à prévia</Button><Button type="button" disabled={busy || !enough} onClick={onConfirm}><Coins size={16} aria-hidden="true" />{busy ? "Confirmando…" : `Confirmar · ${formatCoins(price)} EC`}</Button></div>
  </section>;
}
