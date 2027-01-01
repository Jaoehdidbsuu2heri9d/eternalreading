import { useAnniversary } from "@/hooks/useAnniversary";
import { lazy, Suspense } from "react";
const GoldReveal = lazy(() => import("@/components/cosmetics/GoldCinema").then(m => ({default:m.GoldReveal})));
import {
  completePack,
  packHouse,
  packCategory,
  packLabel,
  packSlots,
  packOffer,
} from "@/lib/supreme";
import { SupremePoster } from "@/components/cosmetics/SupremeArt";
import { SupremeTrace } from "@/components/cosmetics/SupremeTrace";
import { useLinkedWorks } from "@/lib/cosmetic-collections";
import { useWishes, withFrameData } from "@/lib/atelier";
import {
  MissingWishes,
  WorkLink,
  FrameDetails,
  WishFilter,
  WishToggle,
} from "@/components/cosmetics/AtelierShelf";
import { createFileRoute, Link, useMatch } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { z } from "zod";
import { Coins, Eye, Lock, Pause, Play, Search, SlidersHorizontal, Shirt, ArrowUpRight, Gem, X } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { Input, Select } from "@/components/common/EInput";
import "@/components/cosmetics/shop-catalog.css";
import { CosmeticStudioPreview, CosmeticPurchaseConfirmation, CosmeticStudioHeader } from "@/components/cosmetics/CosmeticStudioPreview";
import { CollectionGallery } from "@/components/cosmetics/CollectionGallery";
import { equipBanner, equipPieces, useCollections } from "@/lib/cosmetic-collections";
import { ProfileEffectShowcase } from "@/components/cosmetics/ProfileEffectShowcase";
import { ANIME_PROFILE_STYLES } from "@/lib/profile-effects";
import { COSMETIC_PRICE_FILTERS, matchesCosmeticPrice, createCosmeticQuote, assertCurrentCosmeticQuote, buyQuotedCosmetic, isCosmeticQuoteError, type CosmeticQuote, type GoldReceipt } from "@/lib/cosmetic-shop";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useSession } from "@/hooks/useAuth";
import { formatCoins, shopError, SOURCE_LABEL, useCoinHistory, useWallet } from "@/lib/coins";
import { useCatalogTime, KIND_LABEL, RARITIES, RARITY_COLOR, RARITY_LABEL, type CosmeticRow } from "@/lib/cosmetics";
import { formatDate } from "@/lib/format";
import { LootCratesShop } from "@/components/loot/LootCratesShop";
import { PLAN_LABEL, type PlanTier } from "@/lib/types";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/loja")({
  staticData: { sitemap: false },
  validateSearch: z.object({ aba: z.enum(["baus", "historico", "colecoes"]).optional().catch(undefined) }),
  head: () => ({
    meta: [
      { title: "Loja de Cosméticos — Eternal" },
      { name: "description", content: "Troque suas Eternal Coins por efeitos de perfil, molduras, bordas animadas, fundos e banners." },
      { property: "og:title", content: "Loja de Cosméticos — Eternal" },
      { property: "og:description", content: "Cosméticos para o seu perfil, comprados com Eternal Coins." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShopPage,
});

const PLAN_RANK: Record<PlanTier, number> = { free: 0, eternal: 1, eternal_sunshine: 2 };

function ShopPage() {
  const collection = useMatch({ from: "/_authenticated/loja/colecoes/$slug", shouldThrow: false });
  return <ShopContent key={collection?.params.slug ?? "store"} collectionSlug={collection?.params.slug} />;
}

const searchText = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function ShopContent({ collectionSlug }: { collectionSlug: string | undefined }) {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const qc = useQueryClient();
  const giftAvailable = useAnniversary(user?.id);
  const wallet = useWallet(user?.id);
  const history = useCoinHistory(user?.id);
  const { aba } = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab = collectionSlug || aba === "colecoes" ? "collections" : aba === "baus" ? "crates" : aba === "historico" ? "history" : "shop";
  const collections = useCollections(false, !!user && tab === "shop");
  const setTab = (next: "shop" | "history" | "crates" | "collections") => {
    void navigate({
      to: "/loja",
      search: next === "shop" ? {} : { aba: next === "collections" ? "colecoes" : next === "crates" ? "baus" : "historico" },
      replace: !collectionSlug,
      resetScroll: true,
    });
  };
  const [kind, setKind] = useState("all");
  const [rarity, setRarity] = useState("all");
  const [price, setPrice] = useState("all");
  const [theme, setTheme] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [q, setQ] = useState("");
  const wishes = useWishes(user?.id);
  const atelier = wishes.entry.data;
  const [wished, setWished] = useState(false);
  const [sel, setSel] = useState<CosmeticRow | null>(null);
  const [receipt, setReceipt] = useState<GoldReceipt>();
  const [quote, setQuote] = useState<CosmeticQuote | null>(null);
  const [checkingQuote, setCheckingQuote] = useState(false);
  const purchaseInFlight = useRef(false);
  const [tryOn, setTryOn] = useState(true);
  const [previewPaused, setPreviewPaused] = useState(false);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const items = useQuery({
    queryKey: ["shop", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [all, mine] = await Promise.all([
        supabase.from("cosmetics").select("*").eq("active", true).eq("in_shop", true).order("coin_price"),
        supabase.from("user_cosmetics").select("cosmetic_id, equipped").eq("user_id", user!.id),
      ]);
      if (all.error) throw all.error;
      if (mine.error) throw mine.error;
      const catalog = (all.data ?? []) as unknown as CosmeticRow[];
      const titles = catalog.filter(packOffer);
      const groups = titles.flatMap(c => c.collection_slug ? [c.collection_slug] : []);
      const extras = groups.length
        ? await supabase.from("cosmetics").select("*").eq("active",true).eq("in_shop",false).in("collection_slug",groups)
        : {data:[], error:null};
      const packs = new Map<string,CosmeticRow[]>();
      for (const title of titles) {
        const pieces = completePack(title, (extras.data ?? []) as unknown as CosmeticRow[]);
        if (pieces) packs.set(title.id,pieces);
      }
      return {
        all: catalog,
        packs,
        collectionItems: [...catalog, ...[...packs.values()].flatMap(p=>p.slice(1))],
        owned: new Set((mine.data ?? []).map((m) => m.cosmetic_id)),
        equipped: new Set((mine.data ?? []).filter((m) => m.equipped).map((m) => m.cosmetic_id)),
      };
    },
  });

  const collectionData = useMemo(() => items.data && {...items.data, all:items.data.collectionItems}, [items.data]);
  const refresh = () =>
    Promise.all(
      [
        "atelier",
        "shop",
        "shop-frames",
        "wallet",
        "coin-history",
        "cosmetics",
        "equipped",
        "premium-hub",
        "profile",
        "profile-by-username",
      ].map((k) => qc.invalidateQueries({ queryKey: [k] })),
    );

  const buy = useMutation({
    mutationFn: ({ item, quote: currentQuote }: { item: CosmeticRow; quote: CosmeticQuote }) => buyQuotedCosmetic(supabase as SupabaseClient, currentQuote, item.slug),
    retry: false,
    onSuccess: async (ticket, { item }) => { setReceipt(ticket); setQuote(null); setMsg({ ok: true, text: packOffer(item) ? `As ${packSlots(item).length} peças de ${item.name} estão no inventário.` : `${item.name} adicionado aos seus cosméticos!` }); await refresh(); },
  });
  const equip = useMutation({
    mutationFn: async ({ c, on }: { c: CosmeticRow; on: boolean }) => {
      if (packOffer(c)) {
        const pieces=items.data?.packs.get(c.id);
        if (!user || !pieces) throw new Error("Conjunto indisponível.");
        return equipPieces(user.id,pieces);
      }
      if (!on && c.kind === "banner" && c.collection_slug !== undefined && profile?.gif_banner_equipped) return equipBanner(profile.id,c);
      const { error } = on ? await supabase.rpc("unequip_cosmetic", { p_cosmetic: c.id }) : await supabase.rpc("equip_cosmetic", { p_cosmetic: c.id });
      if (error) throw error;
    },
    onSuccess: async (_d, { c, on }) => { setMsg({ ok: true, text: packOffer(c) ? "Conjunto equipado!" : on ? "Item desequipado." : "Item equipado!" }); await refresh(); },
    onError: (_error, { c }) => setMsg({ ok: false, text: packOffer(c) ? "Não foi possível equipar o conjunto. Atualize a loja e confira suas peças." : "Este item está bloqueado para você agora." }),
  });

  const balance = wallet.data?.balance ?? 0;
  const now = useCatalogTime();
  const status = (c: CosmeticRow) => {
    const owned = !!items.data?.owned.has(c.id);
    const plan =
      !(owned && c.keep_after_plan) &&
      PLAN_RANK[(profile?.plan ?? "free") as PlanTier] < PLAN_RANK[c.required_plan];
    const level = (profile?.level ?? 1) < c.required_level;
    const soldOut = !owned && c.stock != null && c.stock <= 0;
    const outside = (c.starts_at && Date.parse(c.starts_at) > now) || (c.ends_at && Date.parse(c.ends_at) < now && !["keep", "rare"].includes(c.after_event ?? ""));
    const reason =
      !owned && outside
        ? "Fora do período"
        : plan
          ? `Exclusivo ${PLAN_LABEL[c.required_plan]}`
          : level
            ? `Requer nível ${c.required_level}`
            : soldOut
              ? "Esgotado"
              : null;
    return { owned, on: !!items.data?.equipped.has(c.id), reason, cantAfford: (c.coin_price ?? 0) > balance };
  };

  const weekday=new Date(now-10800000).getUTCDay();
  const classics=[5,6,0].includes(weekday)?(items.data?.all??[]).filter(c=>{
    if(!c.released_at||Date.parse(c.released_at)>now-90*86400000||c.edition_size||c.coin_price==null||packOffer(c))return false;
    const eligibility=status(c);
    return !eligibility.owned&&!eligibility.reason;
  }):[];
  const classic=classics.length?classics[Math.floor((now-10800000-86400000)/604800000)%classics.length]:undefined;
  const query = searchText(q.trim());
  const filterCount = [rarity, price, theme].filter(value => value !== "all").length;
  const filtered = !!(query || filterCount || kind !== "all" || wished);
  function resetFilters() {
    setQ("");
    setKind("all");
    setRarity("all");
    setPrice("all");
    setTheme("all");
    setWished(false);
  }
  const list = useMemo(() => (items.data?.all ?? []).filter((c) =>
          (!wished || !atelier || atelier.wishes.includes(c.id)) &&
    (kind === "all" || packCategory(c) === kind || c.kind === kind) && (rarity === "all" || c.rarity === rarity) &&
    (theme === "all" || c.frame_category === theme) &&
    matchesCosmeticPrice(c.coin_price, price) &&
    (!query || searchText([c.name, c.description, KIND_LABEL[c.kind], packOffer(c) ? packLabel(c) : "", c.frame_category].join(" ")).includes(query)),
      ).sort((a,b) => Number(packOffer(b))-Number(packOffer(a))),
    [items.data, kind, rarity, price, theme, query, atelier, wished],
  );

  const works = useLinkedWorks((collections.data ?? []).map((c) => c.work_id));
  const workFor = (item: CosmeticRow) =>
    works.data?.get(collections.data?.find((g) => g.slug === item.collection_slug)?.work_id ?? "");
  const selected = items.data?.collectionItems.find(item => item.id === sel?.id) ?? sel;
  const selectedPack = selected && items.data?.packs.get(selected.id);
  const selectedHouse = selectedPack && packHouse(selected?.slug);
  const hasPacks = items.data?.all.some((c) => packCategory(c) === "supreme");
  const hasPresence = items.data?.all.some((c) => packCategory(c) === "presence");
  const hasGold = items.data?.all.some((c) => packCategory(c) === "gold");
  const hasDomains = items.data?.all.some((c) => packCategory(c) === "domain");
  const hasFilms = items.data?.all.some((c) => packCategory(c) === "transcendent");
  const featured = items.data?.all.find(item => item.featured) ?? items.data?.all.find(item => item.kind === "effect") ?? items.data?.all[0];
  const featuredHouse = packHouse(featured?.slug);
  const animeEffects = useMemo(
    () =>
      ANIME_PROFILE_STYLES.map((style) =>
        items.data?.all.find((item) => item.kind === "effect" && item.effect?.style === style),
      ).filter((item): item is CosmeticRow => !!item),
    [items.data],
  );
  const busy = checkingQuote || buy.isPending || equip.isPending;
  const openPreview = (item: CosmeticRow, trigger?: HTMLButtonElement) => {
    if (trigger) previewTriggerRef.current = trigger;
    setSel(item); setQuote(null); setTryOn(true); setPreviewPaused(false); setMsg(null);
  };
  const requestPurchase = (item: CosmeticRow, trigger?: HTMLButtonElement) => {
    if (busy) return;
    if (trigger) openPreview(item, trigger);
    try { setQuote(createCosmeticQuote(item)); setMsg(null); }
    catch (error) { setMsg({ ok: false, text: (error as Error).message }); }
  };
  const confirmPurchase = async () => {
    if (!quote || purchaseInFlight.current || busy) return;
    purchaseInFlight.current = true; setCheckingQuote(true);
    try {
      const fresh = await items.refetch();
      if (fresh.error) throw fresh.error;
      const current = fresh.data?.all.find(item => item.id === quote.id);
      assertCurrentCosmeticQuote(current, quote);
      if (current && packOffer(current) && !fresh.data?.packs.has(current.id)) throw new Error("unavailable");
      await buy.mutateAsync({ item: current!, quote });
    } catch (error) {
      setMsg({ ok: false, text: isCosmeticQuoteError(error as Error) ? "A compra não foi concluída. Reabra o item e confira o preço atualizado antes de confirmar." : shopError((error as Error).message) });
      setQuote(null); void refresh();
    } finally { purchaseInFlight.current = false; setCheckingQuote(false); }
  };
  const renderActionButtons = (item: CosmeticRow, inStudio = false) => {
    const itemStatus = status(item);
    if (packOffer(item)) {
      const pack=items.data?.packs.get(item.id);
      if (!pack) return <div className="grid gap-1 text-xs text-muted-foreground">Conjunto indisponível<Button size="sm" disabled={items.isFetching} onClick={()=>void items.refetch()}>Tentar novamente</Button></div>;
      if (itemStatus.owned) {
        const equipped=pack.every(piece=>items.data?.equipped.has(piece.id));
        return <Button size="sm" className="min-h-11" disabled={busy || equipped} onClick={()=>equip.mutate({c:item,on:false})}>{equipped ? "Conjunto equipado" : "Equipar conjunto"}</Button>;
      }
    }
    if (!item.in_shop && !itemStatus.owned) {
      const pack=items.data?.all.find(c=>packOffer(c) && c.collection_slug===item.collection_slug);
      if (pack) return <Button size="sm" disabled={busy} onClick={e=>openPreview(pack,inStudio ? undefined : e.currentTarget)}>Ver conjunto</Button>;
    }
    if (itemStatus.owned) return <Button size="sm" className="min-h-11" variant={itemStatus.on ? "secondary" : "primary"} onClick={() => equip.mutate({ c: item, on: itemStatus.on })} disabled={busy}>{itemStatus.on ? "Desequipar" : "Equipar"}</Button>;
    if (itemStatus.reason) return <p className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="h-3.5 w-3.5" aria-hidden />{itemStatus.reason}</p>;
    const hasPrice = item.coin_price !== null && Number.isSafeInteger(item.coin_price) && item.coin_price >= 0;
    return <Button size="sm" className="min-h-11" aria-label={hasPrice && !itemStatus.cantAfford && item.coin_price ? `Comprar · ${formatCoins(item.coin_price)} EC` : undefined} onClick={event => requestPurchase(item, inStudio ? undefined : event.currentTarget)} disabled={!hasPrice || itemStatus.cantAfford || busy}>{!hasPrice ? "Preço indisponível" : itemStatus.cantAfford ? "Saldo insuficiente" : item.coin_price === 0 ? "Resgatar grátis" : !inStudio ? "Comprar" : `Comprar · ${formatCoins(item.coin_price!)} EC`}</Button>;
  };

  return (
    <div className="cosmetic-shop-page shop-catalog mx-auto max-w-6xl px-4 py-5 sm:py-7">
      <header className="shop-heading">
        <h1>Loja de Cosméticos</h1>
        <Link to="/personalizar" aria-label="Meus Cosméticos" title="Meus Cosméticos"><Shirt size={18} aria-hidden/><span>Meus Cosméticos</span></Link>
        <button type="button" className="shop-balance" onClick={() => setTab("history")} title="Ver histórico de Coins">
          <Coins size={17} aria-hidden/><span className="sr-only">Saldo da carteira</span>
          {wallet.data ? formatCoins(balance) + " EC" : "—"}
        </button>
      </header>
      {tab==="shop"&&<div className="mb-3 flex flex-wrap gap-4 text-sm font-semibold"><Link to="/vida" hash="mercado" className="py-2 text-amber-400">Mercado itinerante e galeria →</Link><Link to="/vida" hash="studio" className="py-2 text-primary">Criar visual →</Link></div>}
      {tab==="shop"&&classic&&<button type="button" className="mb-4 block max-w-full break-words rounded-xl border border-amber-400/30 px-4 py-3 text-left text-sm" onClick={e=>openPreview(classic,e.currentTarget)}>Do baú do mercador · {classic.name} · {classic.coin_price} EC →</button>}
      {tab === "shop" && giftAvailable && (
        <Link to="/personalizar" className="mb-4 flex items-center gap-3 rounded-2xl border border-indigo-300/30 bg-gradient-to-r from-indigo-950 to-slate-950 p-4 text-sm text-indigo-100">
          <img src="/favicon.png" alt="" className="size-11 rounded-full" />
          <span className="flex-1"><strong className="block text-base text-amber-100">3 anos de Clube Eterno</strong>Seu presente gratuito de aniversário está em Personalizar.</span>
          <ArrowUpRight size={19} aria-hidden />
        </Link>
      )}
      {msg && tab !== "crates" && (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`mb-4 text-sm ${msg.ok ? "text-success" : "text-destructive"}`}
        >
          {msg.text}
        </p>
      )}

      <div role="tablist" aria-label="Áreas da loja" className="shop-navigation">
        {([["shop", "Loja"], ["collections", "Coleções"], ["crates", "Baús & Drops"], ["history", "Histórico de Coins"]] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-label={l} id={`cosmetic-tab-${k}`} aria-controls="cosmetic-shop-panel" aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)}
            onKeyDown={event => {
              const tabs = ["shop", "collections", "crates", "history"] as const;
              const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
              if (!direction && event.key !== "Home" && event.key !== "End") return;
              event.preventDefault();
              const next = tabs[event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (tabs.indexOf(k) + direction + tabs.length) % tabs.length]!;
              setTab(next);
              document.getElementById(`cosmetic-tab-${next}`)?.focus();
            }}
          >{k === "history" ? <><span className="sm:hidden">Histórico</span><span className="hidden sm:inline">{l}</span></> : k==="crates" ? <><span className="sm:hidden">Baús</span><span className="hidden sm:inline">{l}</span></> : l}</button>
        ))}
      </div>

      <div id="cosmetic-shop-panel" role="tabpanel" aria-labelledby={`cosmetic-tab-${tab}`}>
      {tab === "collections" ? (
          <CollectionGallery
            slug={collectionSlug}
            profile={profile ?? null}
            data={collectionData}
            balance={balance}
            failed={items.isError}
            retry={() => void items.refetch()}
            preview={openPreview}
            action={(item) => (
              <>
                <WishToggle item={item} wishes={wishes} />
                {renderActionButtons(item)}
              </>
            )}
          />
      ) : tab === "history" ? (
        <>
          <div className="surface-panel mb-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <span className="gradient-eternal flex h-11 w-11 items-center justify-center rounded-full"><Coins className="h-5 w-5 text-primary-foreground" aria-hidden /></span>
              <div><p className="text-xs text-muted-foreground">Saldo atual</p><p className="text-2xl font-bold">{formatCoins(balance)}</p></div>
            </div>
            <div><p className="text-xs text-muted-foreground">Recebidas</p><p className="text-lg font-semibold text-success">+{formatCoins(wallet.data?.earned ?? 0)}</p></div>
            <div><p className="text-xs text-muted-foreground">Gastas</p><p className="text-lg font-semibold">−{formatCoins(wallet.data?.spent ?? 0)}</p></div>
            {profile?.plan === "free" && (
              <p className="text-sm text-muted-foreground sm:col-span-3">Consulte os benefícios de Coins e personalização de cada assinatura. <Link to="/planos" className="text-primary hover:underline">Ver planos</Link></p>
            )}
          </div>
        <div className="surface-panel overflow-hidden rounded-2xl">
          {history.isLoading ? <p className="p-4 text-sm text-muted-foreground">Carregando histórico…</p> : history.isError ? (
            <div role="alert" className="p-5 text-sm text-destructive">
              Não foi possível carregar seu histórico. <button type="button" className="font-semibold underline underline-offset-4" onClick={() => history.refetch()}>Tentar novamente</button>
            </div>
          ) : (history.data ?? []).length === 0 ? <p className="p-4 text-sm text-muted-foreground">Nenhuma movimentação ainda.</p> : (
            <ul className="divide-y divide-border">
              {history.data!.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{SOURCE_LABEL[t.source] ?? t.source}</p>
                    <p className="truncate text-xs text-muted-foreground">{t.reason} · {formatDate(t.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${t.amount > 0 ? "text-success" : ""}`}>{t.amount > 0 ? "+" : "−"}{formatCoins(Math.abs(t.amount))}</p>
                    <p className="text-xs text-muted-foreground">saldo {formatCoins(t.balance_after)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        </>
      ) : tab === "crates" ? (
        <LootCratesShop />
      ) : (
        <>
            {animeEffects.length > 0 ? (
              <ProfileEffectShowcase
                items={animeEffects}
                suspended={!!selected}
                onPreview={openPreview}
              />
            ) : (
              featured && (
                <div className="cosmetic-shop-hero__feature">
                  <button
                    type="button"
                    onClick={(event) => openPreview(featured, event.currentTarget)}
                    aria-label={`Experimentar ${featured.name}`}
                  >
                    {featuredHouse ? <SupremePoster house={featuredHouse} /> : <CosmeticStudioPreview
                      item={withFrameData(featured, atelier)}
                      profile={featured.slug.startsWith("aura-") ? (profile ?? null) : null}
                      compact
                    />}
                  </button>
                  <p>{featured.name} · experimente no seu perfil</p>
                </div>
              )
            )}

          <div className="shop-tools">
            <div className="shop-query">
              <Search size={17} aria-hidden/>
              <Input type="search" placeholder="Pesquisar cosméticos…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Pesquisar item" />
            </div>
            <button className="shop-refine" type="button" aria-expanded={filtersOpen} aria-controls="shop-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
              <SlidersHorizontal size={16} aria-hidden/>Filtros{filterCount ? " ("+filterCount+")" : ""}
            </button>
            <div className="shop-filters" id="shop-filters" data-open={filtersOpen}>
              <Select aria-label="Filtrar por categoria" value={kind} onChange={e=>setKind(e.target.value)}>
                <option value="all">Categorias</option>
                {hasPresence && <option value="presence">Eternal Presence</option>}
                {hasGold && <option value="gold">EternalGold</option>}
                {hasDomains && <option value="domain">Domínios</option>}
                {hasFilms && <option value="transcendent">Transcendentes</option>}
                {hasPacks && <option value="supreme">Supremos</option>}
                {Object.entries(KIND_LABEL).map(([k,l])=><option key={k} value={k}>{l}</option>)}
              </Select>
              <Select value={rarity} onChange={(e) => setRarity(e.target.value)} aria-label="Filtrar por raridade">
                <option value="all">Todas as raridades</option>
                {RARITIES.map((r) => <option key={r} value={r}>{RARITY_LABEL[r]}</option>)}
              </Select>
              <Select value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Filtrar por faixa de preço">
                {COSMETIC_PRICE_FILTERS.map(filter => <option key={filter.value} value={filter.value}>{filter.label}</option>)}
              </Select>
              <Select value={theme} onChange={(e) => setTheme(e.target.value)} aria-label="Filtrar por tema">
                <option value="all">Todos os temas</option>
                {Array.from(new Set((items.data?.all ?? []).map((item) => item.frame_category).filter((v): v is string => !!v))).sort().map((v) => <option key={v} value={v}>{v.charAt(0).toUpperCase()+v.slice(1)}</option>)}
              </Select>
            </div>
          </div>
          <div className="shop-kinds" role="group" aria-label="Categorias em destaque">
            {[
              ["all","Todos","Todos os cosméticos"],
              ...(hasPresence ? [["presence","Eternal Presence"]] : []),
              ...(hasGold ? [["gold","EternalGold"]] : []),
              ...(hasDomains ? [["domain","Domínios"]] : []),
              ...(hasFilms ? [["transcendent","Transcendentes","Conjuntos transcendentes"]] : []),
              ...(hasPacks ? [["supreme","Supremos","Conjuntos supremos"]] : []),
              ["effect","Efeitos","Efeitos de perfil"],["frame","Molduras"],["border","Bordas","Bordas animadas"],
            ].map(([value,label,accessible])=>(
              <button type="button" key={value} aria-label={accessible ?? label} aria-pressed={kind===value} onClick={()=>setKind(value!)}>
                {value==="gold" && <Gem size={15} aria-hidden/>}{label}
              </button>
            ))}

          </div>
          <div className="shop-summary">
            <span aria-live="polite">{items.isLoading ? "Carregando catálogo…" : list.length + (list.length===1 ? " item" : " itens")}</span>
            {filtered && <button type="button" onClick={resetFilters}><X size={14} aria-hidden/>Limpar filtros</button>}
            <WishFilter wishes={wishes} active={wished} onChange={setWished} />
            <Link to="/loja/molduras">Ateliê de molduras <ArrowUpRight size={14} aria-hidden/></Link>
          </div>
          {wished && <MissingWishes wishes={wishes} />}
          {items.isLoading ? (
            <div className="shop-products" aria-label="Carregando cosméticos">
              {Array.from({ length: 6 }).map((_, index) => <div key={index} className="overflow-hidden rounded-2xl border border-border/70 bg-card"><div className="aspect-[16/10] animate-pulse bg-surface-2" /><div className="space-y-2 p-4"><div className="h-4 w-2/3 animate-pulse rounded bg-surface-2" /><div className="h-3 w-1/2 animate-pulse rounded bg-surface-2" /></div></div>)}
            </div>
          ) : items.isError ? (
            <div role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 p-5 text-sm">
              <p className="font-semibold text-foreground">Não foi possível carregar a loja.</p>
              <p className="mt-1 text-muted-foreground">Confira sua conexão e tente novamente. Seus itens e saldo não foram alterados.</p>
              <Button className="mt-3" variant="outline" size="sm" onClick={() => items.refetch()}>Tentar novamente</Button>
            </div>
          ) : list.length === 0 ? (
            <div className="rounded-2xl border border-border px-4 py-10 text-center">
              <p>{wished ? "Nenhum desejo encontrado." : "Nenhum cosmético encontrado."}</p>
              {filtered && <Button type="button" variant="outline" className="mt-4" onClick={resetFilters}>Ver todos os itens</Button>}
            </div>
          ) : (
            <div className="shop-products">
              {list.map((c) => {
                const house = packHouse(c.slug);
                const color = house && /^#[a-f0-9]{6}$/i.test(c.preview) ? c.preview : RARITY_COLOR[c.rarity];
                const s = status(c);
                return (
                  <div key={c.id} data-rarity={c.rarity} className={`eternal-shop-card surface-panel overflow-hidden rounded-2xl ${s.on ? "glow-ring" : ""}`}
                    style={{ ["--cosmetic-rarity" as string]: color }}>
                    <button type="button" className="eternal-shop-card__visual block w-full" onClick={event => openPreview(c, event.currentTarget)} aria-label={`Prévia de ${c.name}`} aria-haspopup="dialog">
                        {house ? <SupremePoster house={house}/> : <CosmeticStudioPreview
                          item={withFrameData(c, atelier)}
                          profile={c.slug.startsWith("aura-") ? (profile ?? null) : null}
                          compact
                        />}
                      <span className="cosmetic-shop-card__preview-label"><Eye size={12} aria-hidden="true" /> Ver no perfil</span>
                    </button>
                    <div className="cosmetic-shop-card__details">
                      <div className="cosmetic-shop-card__title">
                        <h3>{c.name}</h3>
                        <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ color, background: `${color}22` }}>{RARITY_LABEL[c.rarity]}</span>
                      </div>
                      <p className="cosmetic-shop-card__description">{c.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.collection_slug && collections.data?.some(group=>group.slug===c.collection_slug) && <Link className="mr-2 text-primary hover:underline" to="/loja/colecoes/$slug" params={{slug:c.collection_slug}}>{collections.data.find(group=>group.slug===c.collection_slug)?.name}</Link>}
                        {house ? packLabel(c) + " · " + packSlots(c).length + " peças" : KIND_LABEL[c.kind]}{c.required_plan !== "free" ? ` • ${PLAN_LABEL[c.required_plan]}` : ""}{c.stock != null ? ` • ${c.stock} restantes` : ""}
                      </p>
                        <WorkLink work={workFor(c)} />
                        <FrameDetails item={c} atelier={atelier} />
                        <WishToggle item={c} wishes={wishes} />
                      <div className="cosmetic-shop-card__actions">
                        <span className="cosmetic-shop-card__price"><Coins className="h-4 w-4" aria-hidden />{s.owned ? "Adquirido" : c.coin_price === null ? "—" : `${formatCoins(c.coin_price)} EC`}</span>
                        {renderActionButtons(c)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      </div>
      <Dialog open={!!selected} onOpenChange={open => { if (!open && !busy) { setSel(null); setQuote(null); } }}>
        {selected && <DialogContent onCloseAutoFocus={event => { event.preventDefault(); previewTriggerRef.current?.focus(); previewTriggerRef.current = null; }} onEscapeKeyDown={event => { if (busy) event.preventDefault(); }} onInteractOutside={event => { if (busy) event.preventDefault(); }} className="cosmetic-studio-dialog surface-panel max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-2xl border-border p-0 sm:rounded-2xl [&>button:last-child]:hidden">
          <CosmeticStudioHeader title={selected.name} description={`${selectedPack ? packLabel(selected) : KIND_LABEL[selected.kind]} · ${RARITY_LABEL[selected.rarity]} · Estúdio de personalização`} busy={busy} />
          <div className="cosmetic-studio-dialog__layout">
              <div className="cosmetic-studio-dialog__scene">
                <CosmeticStudioPreview
                  {...(selectedPack ? {outfit:selectedPack} : {item:withFrameData(selected,atelier)})}
                  profile={profile ?? null}
                  useOwnProfile={tryOn}
                  paused={previewPaused}
                />
              <div className="cosmetic-studio-dialog__controls"><Button type="button" variant="ghost" aria-pressed={tryOn} disabled={!profile} onClick={() => setTryOn(true)}>Meu perfil</Button><Button type="button" variant="ghost" aria-pressed={!tryOn} onClick={() => setTryOn(false)}>Demonstração</Button><Button type="button" variant="ghost" aria-pressed={previewPaused} onClick={() => setPreviewPaused(value => !value)}>{previewPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}{previewPaused ? "Reproduzir" : "Pausar"}</Button></div>
            </div>
            <div className="cosmetic-studio-dialog__details"><p>{selected.description}</p>
                {selectedPack && selectedHouse && <>
                  <ul className="grid gap-1 text-sm">{selectedPack.map(piece=><li key={piece.id}><span className="text-muted-foreground">{KIND_LABEL[piece.kind]} · </span>{piece.name}</li>)}</ul>
                  <div className="grid gap-2 text-sm">
                    <p><SupremeTrace house={selectedHouse} surface="comment" paused={previewPaused}/>Seus comentários</p>
                    <p className="relative rounded-xl p-3"><SupremeTrace house={selectedHouse} surface="rank" paused={previewPaused}/>Seu destaque no ranking</p>
                  </div>
                </>}
                <WorkLink work={workFor(selected)} />
                <FrameDetails item={selected} atelier={atelier} />
                {!quote && <WishToggle item={selected} wishes={wishes} />}
              <dl className="cosmetic-studio-dialog__facts"><dt>Raridade</dt><dd style={{ color: RARITY_COLOR[selected.rarity] }}>{RARITY_LABEL[selected.rarity]}</dd><dt>Preço</dt><dd>{!selected.in_shop && selected.collection_slug?.startsWith("supreme-") ? "Incluído no conjunto" : selected.coin_price === null ? "Indisponível" : `${formatCoins(selected.coin_price)} Eternal Coins`}</dd>{selected.required_plan !== "free" && <><dt>Plano</dt><dd>{PLAN_LABEL[selected.required_plan]}</dd></>}{selected.required_level > 1 && <><dt>Nível</dt><dd>{selected.required_level}</dd></>}{selected.stock != null && <><dt>Disponibilidade</dt><dd>{selected.stock} restantes</dd></>}</dl>
              {msg && <p role={msg.ok ? "status" : "alert"} className={`cosmetic-studio-dialog__notice ${msg.ok ? "text-success" : "text-destructive"}`}>{msg.text}</p>}
              {quote && quote.id === selected.id ? <CosmeticPurchaseConfirmation name={selectedPack ? selected.name+" · "+selectedPack.length+" peças" : selected.name} price={quote.price} balance={balance} busy={busy} error={msg && !msg.ok ? msg.text : null} onCancel={() => { setQuote(null); setMsg(null); }} onConfirm={() => void confirmPurchase()} /> : <div className="cosmetic-studio-dialog__actions">{renderActionButtons(selected, true)}</div>}
              <p className="cosmetic-studio-dialog__hint">{selectedPack ? `Uma compra entrega as ${selectedPack.length} peças. Equipar substitui os ${selectedPack.length} itens dessas categorias. Você pode misturar as peças no editor. Não altera pontos do ranking.` : "Visualizar é gratuito. Seu saldo só muda depois de confirmar a compra. O item não é equipado automaticamente."}</p>
            </div>
          </div>
        {receipt && <Suspense fallback={null}><GoldReveal receipt={receipt} close={() => setReceipt(undefined)} /></Suspense>}
        </DialogContent>}
      </Dialog>
    </div>
  );
}
