import { DomainPreview, DomainSignature } from "./Domain";
import { domainFor, fullDomain, goldFor, houseFor, isFilm } from "@/lib/supreme";
import { entranceFor, evolves, progression } from "@/lib/frame-style";
import { cosmeticPalette } from "@/lib/cosmetic-art";
import { usePerformance } from "@/components/PerformanceProvider";
import { useSetStatus } from "@/lib/atelier";
import { ProfileCeremony } from "./ProfileCeremony";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Coins, Crown, Sparkles, X } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/common/EButton";
import { DialogClose, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BannerSurface, CosmeticSurface } from "@/components/cosmetics/CosmeticPreview";
import { ProfileEffect } from "@/components/cosmetics/ProfileEffect";
import { cosmeticText, hasEffect, RARITY_COLOR, useVisibleAnim, type CosmeticRow } from "@/lib/cosmetics";
import { useEquipped, useSignedUrl, isVideoPath } from "@/lib/media";
import { formatCoins } from "@/lib/coins";
import { PLAN_LABEL, type Profile } from "@/lib/types";
import "./cosmetic-shop.css";

export type StudioProfile = Pick<Profile, "id" | "username" | "display_name" | "avatar_path" | "avatar_url" | "bio" | "level" | "plan"> & Partial<Pick<Profile,"gif_banner_path"|"gif_banner_equipped">>;

/** A visual try-on only: never purchases, equips or changes the saved profile. */
export function CosmeticStudioPreview({
  item,
  outfit,
  showPersonalBanner = !outfit,
  profile = null,
  useOwnProfile = true,
  compact = false,
  paused = compact && item?.kind !== "frame",
}: {
  item?: CosmeticRow;
  outfit?: CosmeticRow[];
  showPersonalBanner?: boolean;
  profile?: StudioProfile | null;
  useOwnProfile?: boolean;
  compact?: boolean;
  paused?: boolean;
}) {
  const perf = usePerformance();
  const set = useSetStatus(outfit ?? []);
  const realProfile = useOwnProfile ? profile : null;
  const equipped = useEquipped(outfit || compact ? undefined : realProfile?.id);
  const slots = outfit ? Object.fromEntries(outfit.map(piece=>[piece.kind,piece])) : equipped.data;
  const slot = (kind:string) => item?.kind === kind ? item : slots?.[kind];
  const { ref, pausedClass } = useVisibleAnim<HTMLDivElement>();
  const domain = fullDomain(item ? { ...slots, [item.kind]: item } : slots);
  const theme = slot("theme");
  const background = domainFor(theme?.slug, "theme")
    ? slot("background")
    : item?.kind === "theme"
      ? item
      : (slot("background") ?? theme);
  const banner = slot("banner");
  const effect = slot("effect");
  const icon = slot("badge");
  const gold = goldFor(slot("frame")?.slug);
  const [replay, play] = useState(() => !gold && !compact && outfit && houseFor(slot("frame")?.slug, "frame") ? 1 : 0);
  const [previewStage, setPreviewStage] = useState<number | null>(null);
  const { levels: milestones, names: stageNames } = progression(
    item?.slug ?? "",
    0,
    item?.aura_thresholds,
  );
  const showStages = !compact && item?.kind === "frame" && evolves(item.slug);
  const selectedFrame =
    showStages && previewStage !== null ? { ...item, stage: previewStage } : slot("frame");
  const showEntry =
    (outfit || (!compact && item?.kind === "frame" && entranceFor(item.slug))) &&
    !perf.reducedMotion &&
    (perf.mode !== "light" || perf.preference === "auto") &&
    perf.frameMotion !== "off";
  const border = slot("border");
  const personal = useSignedUrl("profile-banners",realProfile?.gif_banner_equipped && item?.kind !== "banner" && showPersonalBanner ? realProfile.gif_banner_path : null);
  const freeze = <T extends { media_type?: string; media_path?: string | null; media_url?: string | null; animation: string }>(source: T): T => {
    if (!paused) return source;
    const animatedMedia = source.media_type === "video";
    return { ...source, animation: "none", ...(animatedMedia ? { media_path: null, media_url: null } : {}) };
  };
  const displayName = realProfile?.display_name || realProfile?.username || "Seu perfil";
  const tone = RARITY_COLOR[item?.rarity ?? selectedFrame?.rarity ?? ""] ?? "#c4b5fd";
  const selectedTitle = cosmeticText(slot("title"));
  const legacyBorder = border && !hasEffect(border.effect);
  if (compact && item?.kind === "frame" && entranceFor(item.slug)) {
    return (
      <div
        ref={ref}
        className={"cosmetic-studio aura-portrait " + pausedClass}
        style={
          {
            "--aura-ink": item.frame_tuning?.color ?? cosmeticPalette(item.preview).base,
          } as CSSProperties
        }
      >
        <i aria-hidden />
        <UserAvatar
          size={102}
          showFrame={false}
          username={realProfile?.username ?? "Eternal"}
          avatarPath={realProfile?.avatar_path}
          avatarUrl={realProfile?.avatar_url}
          previewFrame={item}
          motionPaused={paused}
        />
      </div>
    );
  }
  return <div ref={ref} className={`cosmetic-studio ${compact ? "cosmetic-studio--compact" : ""} ${pausedClass} ${paused ? "cosmetic-studio--paused" : ""}`} data-kind={item?.kind ?? "outfit"} style={{ "--studio-accent": tone } as CSSProperties}>
    <div className="cosmetic-studio__profile" data-domain={domain}>
      {background && <CosmeticSurface {...surfaceProps(freeze(background))} paused={paused} className="cosmetic-studio__background" />}
      <div className="cosmetic-studio__backdrop" aria-hidden="true" />
        <div className="cosmetic-studio__banner">
          {personal ? (
            <BannerSurface
              preview="#201931"
              animation="none"
              mediaUrl={personal}
              mediaType={isVideoPath(realProfile?.gif_banner_path) ? "video" : "image"}
              paused={paused}
              className="cosmetic-studio__banner-art"
            />
          ) : banner ? (
            <BannerSurface
              {...surfaceProps(freeze(banner))}
              paused={paused}
              className="cosmetic-studio__banner-art"
            />
          ) : (
            <div className="cosmetic-studio__banner-placeholder" aria-hidden="true">
              <i />
              <i />
              <span />
            </div>
          )}
          {(replay > 0 || (set && !set.missing.length)) && (
            <ProfileCeremony
              key={replay}
              enter={replay > 0}
              kind={entranceFor(selectedFrame?.slug)}
              color={cosmeticPalette(selectedFrame?.preview).base}
              set={set && !set.missing.length ? set : undefined}
              paused={paused}
            />
          )}
        </div>
      <div className="cosmetic-studio__body">
        <div className={`cosmetic-studio__avatar ${legacyBorder ? "cosmetic-studio__avatar--border" : ""}`} style={legacyBorder ? { background: border.preview } : undefined}>
          <UserAvatar userId={realProfile?.id} username={realProfile?.username ?? "Eternal"} avatarPath={realProfile?.avatar_path} avatarUrl={realProfile?.avatar_url}
            size={compact ? (item?.kind === "frame" ? 78 : 60) : 88} showFrame={false} previewIcon={icon ?? null} motionPaused={paused}
            previewFrame={selectedFrame ? freeze(selectedFrame) : null}
            previewAura={border && hasEffect(border.effect) ? { effect: border.effect, color: border.preview, animation: freeze(border).animation } : null} />
        </div>
        {realProfile && realProfile.plan !== "free" && <span className="cosmetic-studio__plan"><Crown size={12} aria-hidden="true" />{PLAN_LABEL[realProfile.plan]}</span>}
        <div className="cosmetic-studio__identity"><p className="cosmetic-studio__name">{displayName}</p>{realProfile && <p className="cosmetic-studio__username">@{realProfile.username}</p>}</div>
        {selectedTitle && <p data-house={houseFor(slot("title")?.slug, "title")} className="cosmetic-studio__title supreme-name"><Sparkles size={12} aria-hidden="true" />{selectedTitle}</p>}
        {domain && !compact && <DomainSignature domain={domain} />}
        {icon && <p className="cosmetic-studio__title"><Check size={13} aria-hidden="true" />{cosmeticText(icon)}</p>}
        {!compact && <p className="cosmetic-studio__bio">{realProfile?.bio || "Um novo visual para acompanhar as suas histórias."}</p>}
        <div className="cosmetic-studio__chapter-lines" aria-hidden="true"><span /><span /><span /></div>
        {!compact && <div className="cosmetic-studio__reading-mark" aria-hidden="true"><span /><span /><span /><span /></div>}
      </div>
      {effect && <ProfileEffect slug={effect.slug} effect={effect.effect} color={effect.preview} animation={paused ? "none" : effect.animation} compact={compact} className="cosmetic-studio__effect" />}
    </div>
      {showEntry && (
        <button
          type="button"
          className="min-h-11 text-sm text-violet-200 hover:underline"
          disabled={paused}
          onClick={(event) => {
            if (isFilm(entranceFor(selectedFrame?.slug))) {
              const dialog = event.currentTarget.closest(".cosmetic-studio-dialog");
              if (dialog) dialog.scrollTop = 0;
            }
            play((n) => n + 1);
          }}
        >
          {gold ? "Ver cena em tela cheia" : "Reproduzir entrada"}
        </button>
      )}
      {!compact && <DomainPreview slug={slot("theme")?.slug} />}
      {showStages && (
        <label className="mt-3 grid min-w-0 gap-1.5 text-xs text-violet-100">
          Prévia da evolução
          <select
            className="h-11 min-w-0 rounded-xl border border-white/15 bg-card px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
            value={previewStage ?? ""}
            onChange={(event) =>
              setPreviewStage(event.target.value === "" ? null : Number(event.target.value))
            }
          >
            <option value="">Fase atual · {stageNames[item.stage ?? 0]}</option>
            {milestones.map((min, i) => (
              <option key={min} value={i}>
                {stageNames[i]} · {min} capítulos
              </option>
            ))}
          </select>
          {previewStage !== null && (
            <span role="status">Simulação da arte. Seu progresso continua o mesmo.</span>
          )}
        </label>
      )}
  </div>;
}

function surfaceProps(item: { slug: string; preview: string; animation: string; media_url?: string | null; media_path?: string | null; media_type?: string }) {
  return { slug: item.slug, preview: item.preview, animation: item.animation, mediaUrl: item.media_url, mediaPath: item.media_path, mediaType: item.media_type };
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
  const confirmation = useRef<HTMLElement>(null);
  useEffect(() => {
    confirmation.current?.focus({ preventScroll: true });
    confirmation.current?.scrollIntoView({ block: "nearest" });
  }, []);
  const enough = Number.isSafeInteger(price) && price >= 0 && balance >= price;
  return <section ref={confirmation} tabIndex={-1} className="cosmetic-purchase-confirmation" aria-labelledby="cosmetic-purchase-title">
    <h3 id="cosmetic-purchase-title">{price === 0 ? "Resgate gratuito" : "Confirmar compra"}</h3>
    <p>Adicionar <strong>{name}</strong> ao seu inventário por <strong>{formatCoins(price)} Eternal Coins</strong>?</p>
    <dl><div><dt>Saldo atual</dt><dd>{formatCoins(balance)} EC</dd></div><div><dt>{price === 0 ? "Após o resgate" : "Após a compra"}</dt><dd>{enough ? `${formatCoins(balance - price)} EC` : "Saldo insuficiente"}</dd></div></dl>
    {error && <p role="alert" className="cosmetic-purchase-error">{error}</p>}
    <div className="cosmetic-purchase-confirmation__actions"><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Voltar à prévia</Button><Button type="button" disabled={busy || !enough} onClick={onConfirm}><Coins size={16} aria-hidden="true" />{busy ? "Confirmando…" : price === 0 ? "Confirmar resgate" : `Confirmar · ${formatCoins(price)} EC`}</Button></div>
  </section>;
}
