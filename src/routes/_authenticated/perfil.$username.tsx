import { Power } from "@/components/rupture/Season";
import { HunterIdentity } from "@/components/HunterIdentity";
import { LifeProfile, useLifeProfile, palette, useMotion } from "@/components/life/Visuals";
import { DivineMark, CreatorPortrait } from "@/components/divinity/Marks";
import { ClassIdentities, ClassIdentity } from "@/components/ClassIdentity";
import { RpgCrest } from "@/components/RpgCrest";
import { PeerControls } from "@/components/social/PeerControls";
import { GuildTags, GuildTag } from "@/components/guilds/GuildTag";
import "@/components/cosmetics/profile-launch.css";
import { SupremeInsignia } from "@/components/cosmetics/SupremeArt";
import { CinemaLite } from "@/components/cosmetics/CinemaLite";
import { DomainSignature } from "@/components/cosmetics/Domain";
import { domainFor, fullDomain, houseFor, isFilm } from "@/lib/supreme";
import { useSetStatus } from "@/lib/atelier";
import {
  PresenceAvatar,
  PresenceEditor,
  PresenceExtras,
  PresenceSky,
  Knight,
} from "@/components/cosmetics/Presence";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { authDeadline } from "@/lib/auth-request";
import { useProfileLayers } from "@/hooks/use-profile-performance";
import { CosmeticMotion, usePerformance } from "@/components/PerformanceProvider";
import { usePresence } from "@/lib/presence";
import { ProfileOutfit } from "@/components/cosmetics/ProfileOutfit";
import { ProfileCeremony } from "@/components/cosmetics/ProfileCeremony";
import { serial, stageNames, evolves, auraNames, auraFor, entranceFor } from "@/lib/frame-style";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type CSSProperties } from "react";
import { Activity, BookOpen, CalendarDays, Check, Copy, Crown, Flame, Heart, RotateCcw, Share2, Shield, Sparkles, Trophy } from "lucide-react";

import { Badge } from "@/components/common/EBadge";
import { AccountRankEmblem } from "@/components/AccountRankEmblem";
import { AchievementEmblem, AchievementRarity } from "@/components/AchievementEmblem";
import { achievementTier } from "@/lib/achievement-art";
import { MangaGrid } from "@/components/MangaGrid";
import { UserAvatar } from "@/components/UserAvatar";
import { lazy, Suspense } from "react";
const ProfileEditDialog = lazy(() => import("@/components/ProfileEditDialog").then(m => ({default:m.ProfileEditDialog})));
import { PremiumLoyaltyBadge, PremiumPlanBadge } from "@/components/premium/PremiumIdentityBadge";
import { MemberName } from "@/components/premium/MemberArt";
import { fetchPremiumIdentities, premiumNameClass } from "@/lib/premium/identity";
import { FollowPanel } from "@/components/social/FollowPanel";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicFavorites, signMediaUrls } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useEquipped, useSignedUrl } from "@/lib/media";
import { levelProgress, PLAN_LABEL, type Manga, type Profile } from "@/lib/types";
import { ACCOUNT_RANKS, getAccountRank, getAccountRankProgress } from "@/lib/account-ranks";
import { TitleProgress } from "@/components/TitleGallery";
import { useSession } from "@/hooks/useAuth";
import { cosmeticText } from "@/lib/cosmetics";
import { CosmeticImage } from "@/components/cosmetics/CosmeticImage";
import { BannerSurface, CosmeticSurface } from "@/components/cosmetics/CosmeticPreview";
import { BannerVideo } from "@/components/cosmetics/BannerVideo";
import { isAnimeProfileStyle, profileEffectStyle } from "@/lib/profile-effects";
import { ProfileTheater, ReaderSky } from "@/components/cosmetics/ProfileTheater";
import { cosmeticPalette } from "@/lib/cosmetic-art";
import { AwardsRibbon } from "@/components/awards/AwardsEntry";
import { hasEffect } from "@/lib/cosmetics";
import { isVideoPath } from "@/lib/media";

type FactionSeasonRewardRow = {
  season_id: string;
  faction_slug: string;
  reward_key: string;
  granted_at: string;
  season_name: string;
  faction_name: string;
  accent_color: string;
};

type ProfileWeeklyDay = { date: string; count: number; label: string };
type ProfilePublicStats = {
  works_read: number;
  chapters_read: number;
  achievements_count: number;
  current_streak: number;
  best_streak: number;
  week_chapters: number;
  weekly_activity: ProfileWeeklyDay[];
};

export const Route = createFileRoute("/_authenticated/perfil/$username")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Perfil — Eternal" },
      { name: "description", content: "Perfil de leitor na comunidade Eternal: nível, XP e favoritos." },
      { property: "og:title", content: "Perfil — Eternal" },
      { property: "og:description", content: "Conheça um leitor da comunidade Eternal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
  remountDeps: ({ params }) => params.username,
});

/** Perfil de um membro com todos os itens equipados. */
function ProfilePage() {
  const { username } = Route.useParams();
  const { user } = useSession();
  const qc = useQueryClient();
  const [selection, setSelection] = useState<string[] | null>(null);
  const [shareStatus, setShareStatus] = useState<"idle" | "done" | "error">("idle");
  const { ready, hidden, mode, reducedMotion, frameMotion, preference, protectedMode, device } = usePerformance();
  const [mobile] = useState(() => typeof navigator !== "undefined" &&
    (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)));
  const [effectsRequested, requestEffects] = useState(() => {
    if (!mobile) return false;
    try { return localStorage.getItem("eternal-profile-light") !== "1"; }
    catch { return true; }
  });
  function toggleEffects() {
    requestEffects(!effectsRequested);
    try { localStorage.setItem("eternal-profile-light", effectsRequested ? "1" : "0"); }
    catch { /* Keep the in-memory choice when storage is blocked. */ }
  }
  const [favoriteLimit, setFavoriteLimit] = useState(12);
  const [editingTrophies, setEditingTrophies] = useState(false);
  const profile = useQuery({
    queryKey: ["profile-by-username", username],
    staleTime: 20_000, retry: 1,
    queryFn: async () => {
      const { data, error } = await authDeadline(supabase.rpc("public_profile_by_username", { p_username: username }), 10_000);
      if (error) throw error;
      return (data?.[0] ?? null) as Profile | null;
    },
  });
  const p = profile.data;
  const { data: equipped, isError: equipmentFailed } = useEquipped(p?.id);
  const lifeProfile=useLifeProfile(p?.id);
  const lifeMotion=useMotion();
  const art=lifeProfile?.art;
  const duet=lifeProfile?.bonds.find(b=>b.wedding);
  const { ref: showcaseRef, near: nearShowcase } = useNearViewport<HTMLHeadingElement>("500px", false, !!p);
  const premiumIdentity = useQuery({
    queryKey: ["premium-public-identity", p?.id], enabled: !!p,
    queryFn: async () => (await fetchPremiumIdentities([p!.id])).get(p!.id) ?? null,
    staleTime: 60_000, retry: false,
  });
  const factionQ = useQuery({
    queryKey: ["profile-faction", p?.id],
    enabled: !!p,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("profile_faction", { p_user: p!.id });
      if (error) throw error;
      const row = data?.[0];
      if (!row) return null;
      return {
        faction_slug: row.faction_slug,
        contribution_points: row.contribution_points,
        faction: {
          slug: row.faction_slug,
          name: row.faction_name,
          accent_color: row.accent_color,
          emblem: row.emblem,
        },
      };
    },
    staleTime: 60_000,
  });
  const factionSeasonRewardsQ = useQuery({
    queryKey: ["profile-faction-season-rewards", p?.id],
    enabled: !!p,
    queryFn: async (): Promise<FactionSeasonRewardRow[]> => {
      const { data: grants, error: grantsError } = await supabase
        .from("faction_season_rewards")
        .select("season_id, faction_slug, reward_key, granted_at")
        .eq("user_id", p!.id)
        .order("granted_at", { ascending: false });
      if (grantsError) throw grantsError;
      if (!grants?.length) return [];

      const seasonIds = [...new Set(grants.map((grant) => grant.season_id))];
      const factionSlugs = [...new Set(grants.map((grant) => grant.faction_slug))];
      const [seasonsResult, factionsResult] = await Promise.all([
        supabase.from("faction_seasons").select("id, name").in("id", seasonIds),
        supabase.from("factions").select("slug, name, accent_color").in("slug", factionSlugs),
      ]);
      if (seasonsResult.error) throw seasonsResult.error;
      if (factionsResult.error) throw factionsResult.error;

      const seasonNames = new Map((seasonsResult.data ?? []).map((season) => [season.id, season.name]));
      const factionBySlug = new Map((factionsResult.data ?? []).map((faction) => [faction.slug, faction]));
      return grants.map((grant) => {
        const faction = factionBySlug.get(grant.faction_slug);
        return {
          ...grant,
          season_name: seasonNames.get(grant.season_id) ?? "Temporada Eternal",
          faction_name: faction?.name ?? grant.faction_slug,
          accent_color: faction?.accent_color ?? "#A78BFA",
        };
      });
    },
    staleTime: 60_000,
  });
  const betaTesterBadgeQ = useQuery({
    queryKey: ["profile-beta-tester-badge", p?.id],
    enabled: !!p,
    queryFn: async () => {
      const { data: badge, error: badgeError } = await supabase.from("cosmetics")
        .select("id").eq("slug", "eternal-beta-tester").eq("active", true).maybeSingle();
      if (badgeError) throw badgeError;
      if (!badge) return false;
      const { data: owned, error: ownedError } = await supabase.from("user_cosmetics")
        .select("cosmetic_id").eq("user_id", p!.id).eq("cosmetic_id", badge.id).maybeSingle();
      if (ownedError) throw ownedError;
      return !!owned;
    },
    staleTime: 60_000,
  });
  const favs = useQuery({ queryKey: ["public-favorites", p?.id], enabled: !!p, queryFn: () => fetchPublicFavorites(p!.id) });
  const { ref: headerRef, near: headerNear } = useNearViewport<HTMLDivElement>("180px", true, !!p);
  const { ref: cardRef, near: cardNear } = useNearViewport<HTMLDivElement>("100px", true, !!p && mobile);
  const { quality, intro, finishEntry, portrait, cover, scene, unlocked, local, compactEntry, ambientOnly, replayKey, replayEntry } = useProfileLayers(
    mobile, effectsRequested && !!equipped, headerNear, cardNear,
  );
  const mobileEffects = mobile && effectsRequested && ready && !hidden && (headerNear || cardNear);
  const domain = fullDomain(equipped);
  const presence = usePresence(p?.id, domain === "umbra", !scene);
  const combination = useSetStatus(Object.values(equipped ?? {}));
  const complete = combination && !combination.missing.length ? combination : undefined;
  const frame = equipped?.["frame"];
  // GIF só aparece se o dono ainda tiver plano (conferido também ao salvar).
  const mediaActive = ready && !hidden && !protectedMode && !reducedMotion;
  const bannerVisible = ready && headerNear && !hidden && !intro;
  const gifUrl = useSignedUrl("profile-banners", bannerVisible && p && p.plan !== "free" && p.gif_banner_equipped ? p.gif_banner_path : null);

  const stats = useQuery({
    queryKey: ["profile-public-stats", p?.id],
    enabled: !!p,
    queryFn: async (): Promise<ProfilePublicStats> => {
      const { data, error } = await supabase.rpc("profile_public_stats", { p_user: p!.id });
      if (error) throw error;
      const result = data?.[0] as unknown as ProfilePublicStats | undefined;
      return result ?? {
        works_read: 0,
        chapters_read: 0,
        achievements_count: 0,
        current_streak: 0,
        best_streak: 0,
        week_chapters: 0,
        weekly_activity: [],
      };
    },
    staleTime: 60_000,
  });

  const earnedTitles = useQuery({
    queryKey: ["achievement-titles", p?.id],
    enabled: !!p && nearShowcase, staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_achievement_titles")
        .select("title, earned_at").eq("user_id", p!.id).order("earned_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const trophyQ = useQuery({
    queryKey: ["profile-achievements", p?.id],
    enabled: !!p && nearShowcase, staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("profile_achievements", { p_user: p!.id });
      if (error) throw error;
      return (data ?? []) as { id: string; name: string; icon: string | null; rarity: string; unlocked_at: string; featured: boolean; owners_pct: number }[];
    },
  });
  const selected = selection ?? (trophyQ.data ?? []).filter((a) => a.featured).map((a) => a.id);
  const saveFeatured = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("set_featured_achievements", { p_ids: selected });
      if (error) throw error;
    },
    onSuccess: async () => {
      setSelection(null);
      await Promise.all([qc.invalidateQueries({ queryKey: ["profile-achievements", p?.id] }), qc.invalidateQueries({ queryKey: ["achievements", user?.id] })]);
    },
  });

  if (!p && (profile.isError || profile.isPaused)) return (
    <div role="alert" className="p-8">
      <p>{profile.isPaused ? "Você está sem conexão." : "Não foi possível carregar o perfil."}</p>
      <button type="button" disabled={profile.isFetching} onClick={() => void profile.refetch()} className="mt-3 min-h-11 rounded-xl bg-primary px-4 text-primary-foreground">
        {profile.isFetching ? "Carregando…" : "Tentar novamente"}
      </button>
    </div>
  );
  if (profile.isLoading) return <div role="status" className="p-8 text-muted-foreground">Carregando perfil…</div>;
  if (!p) return <div className="p-8">Perfil não encontrado.</div>;
  const lv = levelProgress(p.xp, p.level);
  const accountRank = getAccountRank(p.level);
  const accountRankProgress = getAccountRankProgress(p.xp, p.level);
  const bannerItem = equipped?.["banner"];
  const coverHouse = houseFor(bannerItem?.slug, "banner");
  const compactCover = mobile && !cover && coverHouse && !gifUrl && !bannerItem?.media_path && !bannerItem?.media_url;
  const theme = equipped?.["theme"];
  const bgItem = equipped?.["background"] ?? (domainFor(theme?.slug, "theme") ? undefined : theme);
  const borderItem = equipped?.["border"];
  const canPlay = mediaActive && frameMotion !== "off";
  const entryItem = frame ?? bannerItem ?? equipped?.["effect"] ??
    Object.values(equipped ?? {}).find(item => item.collection_slug || item.slug?.startsWith("supreme-"));
  const entryHouse = houseFor(frame?.slug, "frame") ?? coverHouse ??
    houseFor(equipped?.["effect"]?.slug, "effect") ?? houseFor(borderItem?.slug, "border") ??
    houseFor(equipped?.["title"]?.slug, "title");
  const entryKind = entranceFor(frame?.slug) ?? entryHouse;
  const desktopLite = !mobile && mode === "light" &&
    (preference === "light" || device.saveData || isFilm(entryKind));
  const entryTier = canPlay && headerNear ? (desktopLite ? "lite" : compactEntry) : undefined;
  const compactSet = mobileEffects && cardNear && !intro && !scene && !!entryItem;
  const localArt = local && mode !== "light" && cardNear;
  const blockedReason = reducedMotion ? "Movimento reduzido no aparelho"
    : frameMotion === "off" ? "Molduras pausadas nas configurações"
    : protectedMode ? "Proteção gráfica ativa"
    : preference === "light" ? "Modo leve · Moldura e banner ativos"
    : device.saveData ? "Economia de dados ativa"
    : "Efeitos reduzidos por desempenho";
  const profileEffect = scene || localArt || (unlocked && effectsRequested && (hidden || !cardNear || quality === "full"))
    ? equipped?.["effect"] : undefined;
  const effectStyle = profileEffectStyle(profileEffect?.effect?.style) ?? undefined;
  const reserveArtSpace = !mobile && (isAnimeProfileStyle(effectStyle) || effectStyle === "butterflies");
  const profileTheme = {
    ...presence.vars,

    "--set-tone": cosmeticPalette(bgItem?.preview ?? theme?.preview ?? equipped?.["effect"]?.preview, accountRank.color).base,
    "--reader-ink":
      frame?.frame_tuning?.color ??
      cosmeticPalette(
        profileEffect?.preview ?? theme?.preview ?? frame?.preview ?? bannerItem?.preview,
        accountRank.color,
      ).base,
  } as CSSProperties;
  const title = cosmeticText(equipped?.["title"]);
  const prestigeTone = /^era-star-[1-5]-title$/.test(equipped?.["title"]?.slug ?? "") ? equipped?.["title"]?.preview : undefined;
  const badge = cosmeticText(equipped?.["badge"]);
  const isMe = user?.id === p.id;
  const customIsVideo = isVideoPath(p.gif_banner_path);
  const legacyBySeason = new Map<string, FactionSeasonRewardRow>();
  for (const reward of factionSeasonRewardsQ.data ?? []) {
    if (!legacyBySeason.has(reward.season_id)) legacyBySeason.set(reward.season_id, reward);
  }
  const warLegacies = [...legacyBySeason.values()].slice(0, 3).map((reward) => ({
    ...reward,
    champion: (factionSeasonRewardsQ.data ?? []).some(
      (item) => item.season_id === reward.season_id && item.reward_key === "champion_dragon",
    ),
  }));
  const weeklyActivity = stats.data?.weekly_activity ?? [];
  const maxActivity = Math.max(1, ...weeklyActivity.map((day) => day.count));
  const statCards = [
    { label: "Obras lidas", value: stats.data?.works_read, icon: BookOpen, tone: "text-violet-300", wash: "bg-violet-400/10" },
    { label: "Capítulos", value: stats.data?.chapters_read, icon: CalendarDays, tone: "text-sky-300", wash: "bg-sky-400/10" },
    { label: "Favoritos", value: favs.data?.total, icon: Heart, tone: "text-pink-300", wash: "bg-pink-400/10" },
    { label: "Missões", value: stats.data?.achievements_count, icon: Trophy, tone: "text-amber-300", wash: "bg-amber-400/10" },
    { label: "Dias seguidos", value: stats.data?.current_streak, icon: Flame, tone: "text-orange-300", wash: "bg-orange-400/10" },
  ];
  const shareProfile = async () => {
    const url = new URL(`/perfil/${encodeURIComponent(p.username)}`, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title: `${p.display_name ?? p.username} — Eternal Reading`, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
      setShareStatus("done");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setShareStatus("done");
      } catch {
        setShareStatus("error");
      }
    }
  };

  return (
    <div
      {...(scene ? presence.props : {})}
      data-update-block={editingTrophies || undefined}
      data-profile-quality={mobile ? quality : undefined}
      data-mobile-house={entryHouse || undefined}
      data-local-art={((local || (mobile && entryTier === "lite" && !ambientOnly)) && canPlay) || undefined}
      data-banner-motion={compactCover && bannerVisible && mediaActive || undefined}
      data-mobile-effects={mobileEffects && !portrait ? (canPlay && (quality === "balanced" || entryTier === "lite") ? "animated" : "still") : undefined}
      data-compact-profile={mobile || undefined}
      data-profile-scene={mobile && scene ? true : undefined}
      data-duet={presence.partner ? (p.username < presence.partner ? "dawn" : "dusk") : undefined}
      style={profileTheme}
      data-domain={scene ? domain : undefined}
      className="reader-profile reader-launch relative isolate min-h-full min-w-0 overflow-x-clip"
    >
      {cover && scene && mode !== "light" && bgItem && (
        <CosmeticSurface
          preview={bgItem.preview}
          animation={bgItem.animation}
          mediaUrl={bgItem.media_url}
          mediaPath={bgItem.media_path}
          mediaType={bgItem.media_type}
          paused={mobile && !!(gifUrl || bannerItem?.media_type === "video" || frame?.media_type === "video")}
          className="reader-backdrop pointer-events-none absolute inset-x-0 top-0 -z-10 h-[min(100svh,900px)]"
        />
      )}
      {!mobile && bgItem && <div aria-hidden className="reader-shade" />}
      <div className="reader-content relative mx-auto max-w-6xl px-3 pb-10 sm:px-4">
        <div ref={cardRef}>
        <ProfileBorder compact={mobile} item={(!mobile || effectsRequested) && borderItem && !hasEffect(borderItem.effect) ? borderItem : undefined} paused={!canPlay || (!scene && !compactSet)}>
          <div className="reader-showcase">
            <div ref={headerRef} className="reader-cover relative overflow-hidden">
              {!bannerVisible || compactCover ? (
                <div aria-hidden className="size-full" style={{ background: bannerItem?.preview }}>
                  {!bannerItem && <ReaderSky />}
                  {bannerItem?.slug === "connect-orbit-banner" && <img alt="" className="size-full object-cover" src="/collections/connect/bridge.svg" />}
                  {bannerItem?.slug === "first-dawn-banner" && <img alt="" className="size-full object-cover" src="/collections/dawn/sky.svg" />}
                  {coverHouse && (
                    <img alt="" decoding="async" className="size-full object-cover"
                      fetchPriority="high" src={`/collections/supreme/${coverHouse}-banner.${coverHouse === "jubileu" ? "svg" : "webp"}`} />
                  )}
                </div>
              ) : gifUrl ? (
                <CosmeticMotion>
                  {customIsVideo ? <BannerVideo src={gifUrl} /> : <CosmeticImage src={gifUrl} className="h-full w-full object-cover" />}
                </CosmeticMotion>
              ) : bannerItem ? (
                <BannerSurface slug={bannerItem.slug} preview={bannerItem.preview} animation={bannerItem.animation} mediaUrl={bannerItem.media_url} mediaPath={bannerItem.media_path} mediaType={bannerItem.media_type} className="h-full w-full" />
              ) : (
                <ReaderSky />
              )}
              {((mobile && effectsRequested) || desktopLite) && entryItem && (
                <CinemaLite key={replayKey}
                  tier={entryTier}
                  ambientOnly={ambientOnly && !replayKey}
                  house={entryHouse}
                  frameSlug={frame?.slug}
                  theme={entryHouse ?? entryItem.collection_slug ?? entryItem.slug ?? entryItem.kind}
                  color={frame?.frame_tuning?.color ?? complete?.accent ?? cosmeticPalette(entryItem.preview, accountRank.color).base}
                />
              )}
              {mobile && cover && scene && <span aria-hidden className="reader-cover-stars" />}
              <div className="reader-horizon absolute inset-0" />
              {scene && (!mobile || cover) && <PresenceSky scene={presence} />}
              {scene && presence.enabled("guardian") && (mobile ? cover : reserveArtSpace) && (
                <div className="pr-knight pr-cover-guard">
                  <Knight monarch={mobile && presence.monarch} />
                </div>
              )}
              {((!mobile && !desktopLite) || intro) && !protectedMode && <ProfileCeremony
                key={p.id}
                enter={!!equipped || equipmentFailed}
                visitorKey={mobile ? undefined : p.id}
                onFinish={mobile ? finishEntry : undefined}
                edition={frame?.edition_no}
                kind={entryKind}
                set={complete}
                color={
                  frame?.frame_tuning?.color ?? cosmeticPalette(frame?.preview, accountRank.color).base
                }
              />}
              {mobileEffects && quality === "light" && !!equipped && !(entryTier && entryItem) && (
                <span role="status" className="absolute top-2 right-2 z-10 rounded-full bg-black/85 px-3 py-1 text-xs text-white">
                  {blockedReason}
                </span>
              )}
              {entryItem && !intro && canPlay && (entryTier || (mobile && scene && quality === "full")) && (
                <button type="button" className="reader-replay" onClick={replayEntry} aria-label="Rever entrada" title="Rever entrada">
                  <RotateCcw size={16} aria-hidden /> <span>Rever entrada</span>
                </button>
              )}
              {mobile && (
                <button type="button" aria-pressed={effectsRequested}
                  className="reader-switch" title={effectsRequested ? "Usar perfil leve" : "Ver efeitos"}
                  onClick={toggleEffects}>
                  <Sparkles size={17} aria-hidden /> <span>{effectsRequested ? "Usar perfil leve" : "Ver efeitos"}</span>
                </button>
              )}
            </div>
          <div data-compact-set={compactSet || undefined} className={`reader-identity relative isolate overflow-hidden rounded-[18px] bg-background/90 p-4 shadow-[0_24px_70px_-42px_rgba(0,0,0,.9)] sm:p-7 ${reserveArtSpace ? "profile-art-stage" : ""}`}>
            {!mobile && presence.enabled("guardian") && !reserveArtSpace && <div className="pr-knight"><Knight monarch={presence.monarch} /></div>}
            {compactSet && entryHouse && (
              <span aria-hidden="true" className="reader-set-crest" data-house={entryHouse} data-moving={canPlay && cardNear}>
                <SupremeInsignia house={entryHouse} />
              </span>
            )}
            <ClassIdentities divine ids={[p.id]}>
            <div className="profile-art-content relative z-[1] flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
              <div
                data-arrival-anchor
                data-wide-frame={mobile && houseFor(frame?.slug, "frame") || undefined}
                style={art?palette(art):undefined}
                className={`relative m-2 shrink-0 self-start sm:m-0 sm:self-center ${art&&scene?"life-frame "+lifeMotion:""}`}
                data-life-side={duet?(duet.left?"dawn":"dusk"):undefined}
              >
                <CreatorPortrait id={p.id} motion={mediaActive && !intro && (!mobile || effectsRequested)} />
                {!intro && cardNear && <HunterIdentity id={p.id} portrait/>}
                {scene && <ClassIdentity id={p.id} place="aura"/>}
                {!intro && cardNear && <DivineMark id={p.id} place="aura"/>}
                {scene && <PresenceAvatar scene={presence} />}
                <UserAvatar
                  userId={p.id}
                  username={p.username}
                  signature={intro ? null : premiumIdentity.data}
                  avatarPath={p.avatar_path}
                  avatarUrl={p.avatar_url}
                  motionPaused={!mediaActive || intro}
                  showFrame={portrait}
                  previewIcon={mobileEffects && !intro && cardNear && !portrait ? equipped?.["badge"] ?? null : null}
                  previewFrame={mobile && !intro && !portrait && cardNear ? (frame ?? null) : null}
                  size={mobile ? 84 : 120}
                  className="border-4 border-background shadow-xl ring-2 ring-primary/25"
                />
              </div>
              <div className="profile-art-info min-w-0 flex-1">
                <div className="reader-handle">@{p.username}</div>
                <h1
                  style={prestigeTone ? {color:prestigeTone,WebkitTextFillColor:prestigeTone,backgroundImage:"none"} : art&&scene?palette(art):undefined}
                  className={`${art&&scene?"life-name":""} text-2xl font-black leading-tight tracking-tight sm:text-3xl ${premiumNameClass(premiumIdentity.data?.member_nick==="off" ? undefined : premiumIdentity.data?.plan)}`}
                >
                  <MemberName still={!mediaActive || intro} identity={premiumIdentity.data}>{p.display_name ?? p.username}</MemberName>
                </h1>
                {cardNear && <Power id={p.id}/>}
                {lifeProfile&&<LifeProfile data={lifeProfile} quiet={!scene} name={p.display_name??p.username}/>}
                {title && (
                  <p
                    data-house={houseFor(equipped?.["title"]?.slug, "title")}
                    className="supreme-name mt-1 text-gradient-eternal text-sm font-semibold"
                  >
                    “{title}”
                  </p>
                )}
                <div className="reader-insignia mt-3 flex flex-wrap items-center gap-2">
                  <RpgCrest id={p.id} />
                  {p.plan === "free" ? (
                    <Badge tone="muted">{PLAN_LABEL.free}</Badge>
                  ) : (
                    <PremiumPlanBadge plan={p.plan} />
                  )}
                  {domain && (!scene ? <Badge tone="primary">Domínio completo</Badge> : <DomainSignature domain={domain} />)}
                  {!domain && complete && (
                    <Badge tone="primary">Conjunto completo · {complete.name}</Badge>
                  )}
                  {frame?.slug === "first-dawn-frame" && frame.edition_no && (
                    <span className="rounded-full border border-amber-200/40 bg-violet-950 px-3 py-1 text-xs font-bold tracking-wider text-amber-200">
                      ✦ Fundador #{String(frame.edition_no).padStart(4, "0")}
                    </span>
                  )}
                  {frame?.edition_no && frame.edition_size && (
                    <Badge tone="muted">
                      {frame.name} · {serial(frame.edition_no, frame.edition_size)}
                    </Badge>
                  )}
                  {frame && evolves(frame.slug) && frame.stage !== undefined && (
                    <Badge tone="muted">
                      {frame.name} · {(auraFor(frame.slug) ? auraNames : stageNames)[frame.stage]}
                    </Badge>
                  )}
                  <ClassIdentity id={p.id} place="profile"/>
                  <PremiumLoyaltyBadge identity={premiumIdentity.data ?? undefined} />
                  {badge && badge !== title && <Badge tone="primary">{badge}</Badge>}
                  {betaTesterBadgeQ.data ? (
                    <span title="Assinatura real confirmada durante a beta antes do lançamento oficial" className="inline-flex items-center gap-1.5 rounded-full border border-violet-300/30 bg-violet-400/10 px-2.5 py-1 text-xs font-extrabold tracking-wide text-violet-200 shadow-[0_0_18px_rgba(167,139,250,0.12)]">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden /> Testador Beta
                    </span>
                  ) : null}
                  {factionQ.data?.faction && (
                    <Link to="/faccoes" title={`Membro da ${factionQ.data.faction.name}`}
                      className="inline-flex max-w-full flex-wrap items-center gap-1.5 break-all rounded-2xl border px-2.5 py-1 text-xs font-semibold transition hover:bg-secondary/70"
                      style={{ borderColor: `${factionQ.data.faction.accent_color}66`, color: factionQ.data.faction.accent_color }}>
                      <Shield className="h-3.5 w-3.5" aria-hidden /> {factionQ.data.faction.name} <GuildTags ids={[p.id]}><GuildTag id={p.id} full/></GuildTags>
                    </Link>
                  )}
                </div>
                <p className="reader-member mt-2 text-xs text-muted-foreground">
                  <CalendarDays size={13} aria-hidden /> Membro desde {formatDate(p.created_at)}
                </p>
                {p.bio && (
                  <p className="pr-bio mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
                    {p.bio}
                  </p>
                )}
                {presence.enabled("signature") && (
                  <p className="pr-sign">✧ {p.display_name ?? p.username}</p>
                )}
              </div>
              <a className="reader-xp" href="#classe">
                <span className="reader-rank"><AccountRankEmblem rank={accountRank} size="xs" />{accountRank.name}</span>
                <span>Nível {p.level}</span>
                <span aria-hidden className="reader-progress"><i style={{ width: `${lv.pct}%` }} /></span>
                <span>{p.xp.toLocaleString("pt-BR")} XP</span>
                <span className="reader-percent">{Math.round(lv.pct)}%</span>
              </a>
              <div className="profile-art-actions flex w-full flex-wrap items-center gap-2">
                {isMe && user && (
                  <>
                    <Suspense fallback={null}><ProfileEditDialog key={p.id} profile={p} userId={user.id} /></Suspense>
                    <Link to="/personalizar" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-3 py-2 text-xs font-bold text-primary transition hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden /> Personalizar
                    </Link>
                  </>
                )}
                {user && <PeerControls key={p.id} me={user.id} id={p.id} />}
                <button
                  type="button"
                  aria-label={shareStatus === "idle" ? "Compartilhar perfil" : undefined}
                  onClick={shareProfile}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-background/70 px-3 py-2 text-xs font-semibold transition hover:border-primary/40 hover:bg-secondary/60"
                >
                  {shareStatus === "done" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                  ) : shareStatus === "error" ? (
                    <Copy className="h-3.5 w-3.5" aria-hidden />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" aria-hidden />
                  )}
                  {shareStatus === "done"
                    ? "Link pronto"
                    : shareStatus === "error"
                      ? "Tentar compartilhar"
                      : "Compartilhar"}
                </button>
                {shareStatus === "error" ? <p role="status" className="w-full text-[10px] text-destructive">Não foi possível abrir o compartilhamento.</p> : null}
              </div>
            </div></ClassIdentities>
            {profileEffect && effectStyle && <ProfileTheater key={profileEffect.id} item={profileEffect} compact={mobile} suspended={!scene && !localArt} />}
          </div>
          </div>
        </ProfileBorder>
        </div>
        <nav className="reader-jumps" aria-label="Seções do perfil">
          <a href="#resumo"><BookOpen size={17} aria-hidden />Resumo</a>
          <a href="#classe"><Shield size={17} aria-hidden />Classe</a>
          <a href="#atividade"><Activity size={17} aria-hidden />Atividade</a>
          <a href="#trofeus"><Trophy size={17} aria-hidden />Missões</a>
          <a href="#favoritos"><Heart size={17} aria-hidden />Favoritos</a>
        </nav>
        <section id="resumo" className="reader-summary mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5" aria-label="Resumo do leitor">
          {statCards.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.label} className="group relative min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-card/95 to-card/55 p-3.5 shadow-[0_12px_32px_-26px_rgba(0,0,0,.9)] transition duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lg hover:shadow-primary/10 sm:p-4">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.wash} ${item.tone}`}>
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <p className="mt-3 truncate text-2xl font-black tabular-nums">{item.value == null ? "—" : item.value.toLocaleString("pt-BR")}</p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-foreground sm:text-xs">{item.label}</p>
              </article>
            );
          })}
        </section>
        <PresenceExtras
          key={"extras-" + p.id}
          scene={presence}
          pieces={equipped}
          level={p.level}
          username={p.username}
          title={title}
          book={favs.data?.items.find((book) => book.id === presence.choice.favorite)}
        />
        {isMe && (
          <PresenceEditor
            key={"editor-" + p.id}
            scene={presence}
            pieces={equipped}
            books={favs.data?.items ?? []}
          />
        )}
        <ProfileOutfit key={p.id} equipped={equipped} customBanner={!!gifUrl || (mobile && p.plan !== "free" && !!p.gif_banner_equipped && !!p.gif_banner_path)} />
        {isMe && <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-primary" to="/atividade" hash="legado">✦ Meu legado da beta e certificado →</Link>}
        {isMe && <AwardsRibbon uid={user?.id} personal />}
        <div className="mt-4">
          <FollowPanel userId={p.id} me={user?.id} />
        </div>
        {warLegacies.length ? (
          <section className="mt-4 rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-400/5 via-card to-violet-500/5 p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-300" aria-hidden />
              <div>
                <h2 className="font-bold">Legado da Guerra</h2>
                <p className="text-xs text-muted-foreground">Registros permanentes das temporadas das guildas.</p>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {warLegacies.map((legacy) => (
                <div key={legacy.season_id} className="flex min-w-0 items-start gap-3 rounded-xl border bg-background/40 p-3" style={{ borderColor: `${legacy.accent_color}55` }}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ color: legacy.accent_color, backgroundColor: `${legacy.accent_color}18` }}>
                    {legacy.champion ? <Crown className="h-5 w-5" aria-hidden /> : <Shield className="h-5 w-5" aria-hidden />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold" style={{ color: legacy.accent_color }}>
                      {legacy.champion ? "Campeão da temporada" : "Participante da temporada"}
                    </p>
                    <p className="mt-0.5 text-xs font-medium">{legacy.season_name}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{legacy.faction_name}</p>
                    {legacy.champion ? (
                      <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                        <Sparkles className="h-3 w-3" aria-hidden /> Moldura, título e aura do Fagulha desbloqueados
                      </p>
                    ) : (
                      <p className="mt-1 text-[10px] text-muted-foreground">Brasão de participação desbloqueado</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">Os cosméticos ficam na coleção para você equipar em Personalizar; o legado da temporada permanece registrado no perfil.</p>
          </section>
        ) : null}
        <div className="reader-journey">
        <section id="classe"
          className="surface-panel relative mt-6 overflow-hidden rounded-3xl border p-4 sm:p-5"
          style={{ borderColor: `${accountRank.color}55` }}
        >
          <div aria-hidden className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full blur-3xl" style={{ backgroundColor: `${accountRank.color}24` }} />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <AccountRankEmblem rank={accountRank} size="md" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Progressão do leitor</p>
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-primary">Classe da conta</p>
                <p className="text-xl font-black tracking-tight" style={{ color: accountRank.color }}>{accountRank.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Nível {p.level} · {p.xp.toLocaleString("pt-BR")} XP</p>
              </div>
            </div>
            <span className="shrink-0 rounded-xl border border-border bg-background/60 px-3 py-2 text-xs font-bold tabular-nums">{Math.round(lv.pct)}% do nível</span>
          </div>

          <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-secondary/80">
            <div
              className="h-full rounded-full transition-[width] duration-700"
              style={{
                width: `${lv.pct}%`,
                background: `linear-gradient(90deg, ${accountRank.color}, ${accountRankProgress.nextRank?.color ?? accountRank.color})`,
              }}
            />
          </div>
          <div className="relative mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold tabular-nums">{Math.max(0, lv.next - p.xp).toLocaleString("pt-BR")} XP para o próximo nível</span>
            <span className="text-muted-foreground">{accountRankProgress.nextRank ? `Próxima classe: ${accountRankProgress.nextRank.name}` : "Classe máxima alcançada"}</span>
          </div>

          <div className="relative mt-4 rounded-xl border border-border/70 bg-background/35 p-3">
            <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              <span>Ascensão de classe</span>
              <span style={{ color: accountRank.color }}>{Math.round(accountRankProgress.progress)}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-secondary/80">
              <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${accountRankProgress.progress}%`, backgroundColor: accountRank.color }} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {accountRankProgress.nextRank
                ? `Faltam ${accountRankProgress.xpToNext.toLocaleString("pt-BR")} XP para alcançar ${accountRankProgress.nextRank.name}.`
                : "Você alcançou a classe Deus. Seu nome está no topo da ascensão da Eternal."}
            </p>
          </div>

          <TitleProgress level={p.level} />
        </section>

        <section className="reader-activity surface-panel mt-4 rounded-3xl border-white/[0.07] bg-gradient-to-br from-card/85 to-card/50 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300"><CalendarDays className="h-5 w-5" aria-hidden /></span>
              <div>
                <h2 id="atividade" className="font-bold">Ritmo de leitura</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Atividade nos últimos sete dias</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xl font-black tabular-nums">{(stats.data?.week_chapters ?? 0).toLocaleString("pt-BR")}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">capítulos</p>
            </div>
          </div>
          {!weeklyActivity.length && <p className="my-5 rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">{stats.isPending ? "Carregando atividade…" : stats.isError ? "Atividade indisponível." : "Ainda não há leituras registradas nesta semana."}</p>}
          <div className="reader-chart mt-5 grid grid-cols-7 gap-2 sm:gap-3">
            {weeklyActivity.map((day) => {
              const date = new Date(`${day.date}T12:00:00`);
              const label = new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(date).replace(".", "");
              const barHeight = day.count ? Math.max(12, Math.round((day.count / maxActivity) * 100)) : 0;
              return (
                <div key={day.date} className="flex min-w-0 flex-col items-center gap-2" aria-label={`${label}: ${day.count} capítulos`}>
                  <div className="flex h-20 w-full items-end overflow-hidden rounded-xl bg-secondary/60 p-1.5">
                    <div className={`w-full rounded-lg transition-all duration-500 ${day.count ? "reader-bar" : "bg-transparent"}`} style={{ height: `${barHeight}%` }} />
                  </div>
                  <span className="text-[10px] font-semibold capitalize text-muted-foreground">{label}</span>
                  <span className={`text-xs font-bold tabular-nums ${day.count ? "text-foreground" : "text-muted-foreground"}`}>{day.count}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Flame className="h-3.5 w-3.5 text-orange-300" aria-hidden /> Sequência atual: <strong className="text-foreground">{stats.data?.current_streak ?? 0} dias</strong></span>
            <span>Recorde: <strong className="text-foreground">{stats.data?.best_streak ?? 0} dias</strong></span>
          </div>
        </section>

        </div>
        <details className="reader-ladder mt-4 rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card to-background p-4 sm:p-5">
          <summary className="flex cursor-pointer flex-wrap items-center gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Evolução</p>
              <h2 className="mt-1 text-lg font-black sm:text-xl">Escada de autoridade</h2>
              <p className="mt-1 text-xs text-muted-foreground">Cada classe possui seu próprio brasão. Sua jornada vai do Bronze até Deus.</p>
            </div>
            <span className="rounded-full border px-3 py-1.5 text-[10px] font-black uppercase tracking-wider" style={{ borderColor: `${accountRank.color}66`, color: accountRank.color }}>
              Classe atual · {accountRank.name}
            </span>
          </summary>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ACCOUNT_RANKS.map((rank) => {
              const unlocked = p.level >= rank.levelMin;
              const current = accountRank.key === rank.key;
              return (
                <article
                  key={rank.key}
                  aria-current={current ? "step" : undefined}
                  className={`relative flex min-w-0 items-center gap-2 overflow-hidden rounded-2xl border p-2.5 transition duration-300 sm:gap-3 sm:p-3 ${current ? "bg-primary/[0.07] shadow-lg" : unlocked ? "bg-background/55 hover:bg-background/80" : "bg-background/25 opacity-65"}`}
                  style={{ borderColor: current ? `${rank.color}99` : unlocked ? `${rank.color}35` : "hsl(var(--border))", boxShadow: current ? `0 0 24px ${rank.color}18` : undefined }}
                >
                  <AccountRankEmblem rank={rank} size="sm" muted={!unlocked} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black sm:text-sm" style={{ color: unlocked ? rank.color : undefined }}>{rank.name}</p>
                    <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Nível {rank.levelMin}+</p>
                    <p className={`mt-1 text-[9px] font-bold uppercase tracking-wide ${current ? "text-primary" : unlocked ? "text-emerald-300" : "text-muted-foreground"}`}>
                      {current ? "Classe atual" : unlocked ? "Conquistada" : "Bloqueada"}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </details>


        <div className="mb-3 mt-8 flex items-center justify-between gap-2">
          <h2 ref={showcaseRef} id="trofeus" className="reader-heading"><Trophy size={21} aria-hidden />Missões em destaque</h2>
          {isMe && <Link to="/conquistas" className="shrink-0 py-3 text-sm text-primary hover:underline">Ver todas</Link>}
        </div>
        {trophyQ.isError ? <p role="alert" className="rounded-xl border border-border p-3 text-sm text-muted-foreground">Não foi possível carregar a vitrine. <button type="button" onClick={() => void trophyQ.refetch()} className="font-semibold text-primary underline">Tentar novamente</button></p> : trophyQ.isPending ? <p role="status" className="text-sm text-muted-foreground">Carregando troféus...</p> : (trophyQ.data ?? []).filter((a) => a.featured).length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/40 px-4 py-6 text-center sm:px-6">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Trophy className="h-6 w-6" aria-hidden /></span>
            <p className="mt-3 font-semibold">Sua vitrine ainda está vazia</p>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{isMe ? "Escolha suas missões favoritas para mostrar aos outros leitores o que você já alcançou na Eternal." : "Este leitor ainda não selecionou missões para sua vitrine."}</p>
            {isMe ? <p className="mt-3 text-xs font-semibold text-primary">Use a seleção abaixo para destacar até cinco missões.</p> : null}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {(trophyQ.data ?? []).filter((a) => a.featured).slice(0, 5).map((a) => (
              <article key={a.id} className="achievement-showcase-card min-w-0 overflow-hidden rounded-2xl border bg-card/80 p-4" style={{ borderColor: achievementTier(a.rarity).color + "44", backgroundImage: "linear-gradient(135deg," + achievementTier(a.rarity).color + "12,transparent 65%)" }}>
                <div className="flex min-w-0 items-center gap-3">
                  <AchievementEmblem rarity={a.rarity} icon={a.icon} size="md" hidden={a.rarity === "secreto" && a.icon === "lock"}/>
                  <div className="min-w-0 flex-1"><AchievementRarity rarity={a.rarity}/><h3 className="mt-2 break-words font-black leading-snug">{a.name}</h3><p className="mt-1 text-xs text-muted-foreground">Concluída em {formatDate(a.unlocked_at)}</p>{a.rarity !== "secreto" && a.owners_pct != null && <p className="mt-2 text-[10px] font-medium text-muted-foreground">{a.owners_pct.toLocaleString("pt-BR")}% dos leitores</p>}</div>
                </div>
              </article>
            ))}
          </div>
        )}
        {isMe && trophyQ.isSuccess && (trophyQ.data ?? []).length > 0 && (
          <details onToggle={(event) => setEditingTrophies(event.currentTarget.open)} className="surface-panel mt-4 rounded-xl p-4">
            <summary className="cursor-pointer font-semibold">Escolher destaques (até 5) · {selected.length}/5</summary>
            <p className="mt-1 text-xs text-muted-foreground">Selecione missões já concluídas para aparecerem no seu perfil.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {editingTrophies && (trophyQ.data ?? []).map((a) => {
                const checked = selected.includes(a.id);
                return (
                  <label key={a.id} className={`flex min-h-14 min-w-0 cursor-pointer items-center gap-2 rounded-xl border p-2 text-sm ${checked ? "border-primary/50 bg-primary/10" : "border-border bg-background/20"}`}>
                    <input type="checkbox" checked={checked}
                      disabled={saveFeatured.isPending || (!checked && selected.length >= 5)}
                      onChange={(e) => setSelection(e.target.checked ? [...selected, a.id] : selected.filter((id) => id !== a.id))} />
                    <AchievementEmblem rarity={a.rarity} icon={a.icon} size="xs"/><span className="min-w-0 break-words">{a.name}</span>
                  </label>
                );
              })}
            </div>
            {saveFeatured.isError && <p role="alert" className="mt-2 text-sm text-destructive">Não foi possível salvar os destaques.</p>}
            {saveFeatured.isSuccess && <p role="status" className="mt-2 text-sm text-success">Destaques salvos.</p>}
            <button type="button" disabled={saveFeatured.isPending || trophyQ.isLoading}
              className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
              onClick={() => saveFeatured.mutate()}>
              {saveFeatured.isPending ? "Salvando…" : "Salvar destaques"}
            </button>
          </details>
        )}
        <h3 className="mb-3 mt-6 text-lg font-semibold">Missões recentes</h3>
        {!trophyQ.isSuccess ? null : (trophyQ.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma missão concluída ainda.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {(trophyQ.data ?? []).slice(0, 5).map((a) => (
              <span key={a.id} title={formatDate(a.unlocked_at)} className="surface-panel inline-flex min-w-0 max-w-full items-center gap-2 rounded-xl border border-border px-2 py-1.5 text-sm">
                <AchievementEmblem rarity={a.rarity} icon={a.icon} size="xs"/><span className="break-words">{a.name}</span>
              </span>
            ))}
          </div>
        )}

        {(earnedTitles.data ?? []).length > 0 && (
          <section className="surface-panel mt-6 rounded-2xl p-4" aria-label="Títulos especiais">
            <h3 className="text-lg font-semibold">Títulos especiais conquistados</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {(earnedTitles.data ?? []).map((t) => (
                <span key={t.title + t.earned_at} className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm font-semibold text-amber-300" title={formatDate(t.earned_at)}>✦ {t.title}</span>
              ))}
            </div>
          </section>
        )}
        <h2 id="favoritos" className="reader-heading mb-3 mt-8"><Heart size={21} aria-hidden />Favoritos</h2>
        {favs.isPending ? <p role="status">Carregando favoritos…</p> : favs.isError ? (
          <button type="button" className="min-h-11 underline" onClick={() => void favs.refetch()}>Tentar carregar favoritos novamente</button>
        ) : !favs.data.items.length ? (
          <p className="text-sm text-muted-foreground">Nenhum favorito ainda.</p>
        ) : (
          <>
            {Array.from({ length: Math.ceil(Math.min(favoriteLimit, favs.data.items.length) / 12) }, (_, index) => (
              <FavoriteCovers key={index} items={favs.data.items.slice(index * 12, index * 12 + 12)} />
            ))}
            {favoriteLimit < favs.data.items.length && (
              <button type="button" className="mt-4 min-h-11 w-full rounded-xl border border-border" onClick={() => setFavoriteLimit(n => n + 12)}>
                Mostrar mais favoritos
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Borda equipada ao redor do cabeçalho do perfil; animação pausa fora da tela. */
function ProfileBorder({ item, children, paused, compact }: { compact: boolean; paused: boolean; item?: { preview: string; animation: string } | undefined; children: React.ReactNode }) {
  if (!item) return <>{children}</>;
  if (compact) {
    return (
      <div className="reader-mobile-rim" style={{ background: item.preview }}>
        {!paused && item.animation !== "none" && <i aria-hidden />}
        {children}
      </div>
    );
  }
  return (
    <CosmeticSurface paused={paused} preview={item.preview} animation={item.animation} className="rounded-[20px] p-[2px]">
      {children}
    </CosmeticSurface>
  );
}


function FavoriteCovers({ items }: { items: Manga[] }) {
  const { ref, near } = useNearViewport<HTMLDivElement>("400px");
  const paths = items.map(item => item.cover_url);
  const covers = useQuery({
    queryKey: ["profile-favorite-covers", paths],
    enabled: near,
    staleTime: 60_000,
    retry: 1,
    queryFn: () => signMediaUrls(paths),
  });
  return (
    <div ref={ref} className="mt-3 min-h-12">
      {covers.data ? (
        <MangaGrid items={items.map((item, i) => ({ ...item, cover_url: covers.data[i] ?? null, banner_url: null }))} />
      ) : covers.isError ? (
        <button type="button" className="min-h-11 underline" onClick={() => void covers.refetch()}>Tentar carregar capas novamente</button>
      ) : <p role="status">Carregando capas…</p>}
    </div>
  );
}
