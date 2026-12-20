import { GoldReveal } from "@/components/cosmetics/GoldCinema";
import { goldFor } from "@/lib/supreme";
import { useCollections, useLinkedWorks } from "@/lib/cosmetic-collections";
import { loadAtelierCatalog, useWishes, withFrameData } from "@/lib/atelier";
import {
  FrameComparison,
  WorkLink,
  FrameDetails,
  WishFilter,
  WishToggle,
} from "@/components/cosmetics/AtelierShelf";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { CalendarDays, Coins, Crown, Eye, Flame, Lock, Pause, Play, Sparkles, Zap } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { Input, Select } from "@/components/common/EInput";
import { frameMotionHint } from "@/lib/performance";
import { usePerformance } from "@/components/PerformanceProvider";
import { PageHeader } from "@/components/PageHeader";
import { CosmeticStudioPreview, CosmeticPurchaseConfirmation, CosmeticStudioHeader } from "@/components/cosmetics/CosmeticStudioPreview";
import { COSMETIC_PRICE_FILTERS, matchesCosmeticPrice, createCosmeticQuote, assertCurrentCosmeticQuote, buyQuotedCosmetic, isCosmeticQuoteError, type CosmeticQuote, type GoldReceipt } from "@/lib/cosmetic-shop";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useSession } from "@/hooks/useAuth";
import { formatCoins, shopError, useWallet } from "@/lib/coins";
import {
  useCatalogTime, ANIMATION_LABEL, EFFECT_LABEL, EXCLUSIVE_LABEL, hasEffect, RARITIES, RARITY_COLOR, RARITY_LABEL, type CosmeticRow,
} from "@/lib/cosmetics";
import { PLAN_LABEL, type PlanTier } from "@/lib/types";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/loja_/molduras")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Molduras — Loja Eternal" },
      { name: "description", content: "Molduras neon, elementais, mágicas, sombrias e de evento para o seu avatar." },
      { property: "og:title", content: "Molduras — Loja Eternal" },
      { property: "og:description", content: "Escolha e teste molduras no seu próprio avatar antes de comprar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FramesShop,
});

const PLAN_RANK: Record<PlanTier, number> = { free: 0, eternal: 1, eternal_sunshine: 2 };
const RARITY_RANK: Record<string, number> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5, secret: 6 };
const isAnimated = (c: CosmeticRow) => hasEffect(c.effect) || c.animation !== "none" || c.media_type === "video" || /\.(gif|apng(?:\.png)?|webp)(?:$|[?#])/i.test(c.media_path ?? c.media_url ?? "");
const HIGHLIGHTS = [
  { id: "hot", label: "Em alta", Icon: Flame },
  { id: "new", label: "Lançamentos", Icon: Sparkles },
  { id: "legend", label: "Lendárias", Icon: Crown },
  { id: "anim", label: "Animadas", Icon: Zap },
  { id: "event", label: "Evento atual", Icon: CalendarDays },
] as const;

function FramesShop() {
  const { user } = useSession();
  const motionHint = frameMotionHint(usePerformance());
  const { data: profile } = useProfile(user);
  const qc = useQueryClient();
  const wallet = useWallet(user?.id);
  const [q, setQ] = useState("");
  const wishes = useWishes(user?.id);
  const atelier = wishes.entry.data;
  const [wished, setWished] = useState(false);
  const [cat, setCat] = useState("all");
  const [rarity, setRarity] = useState("all");
  const [price, setPrice] = useState("all");
  const [type, setType] = useState("all");
  const [avail, setAvail] = useState("all");
  const [sort, setSort] = useState("recent");
  const [hl, setHl] = useState<string | null>(null);
  const [sel, setSel] = useState<CosmeticRow | null>(null);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [tryOn, setTryOn] = useState(true);
  const [previewPaused, setPreviewPaused] = useState(false);
  const [receipt, setReceipt] = useState<GoldReceipt>();
  const [quote, setQuote] = useState<CosmeticQuote | null>(null);
  const [checkingQuote, setCheckingQuote] = useState(false);
  const purchaseInFlight = useRef(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const data = useQuery({
    queryKey: ["shop-frames", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [catalog, cats, pop, achs, unlocked] = await Promise.all([
        loadAtelierCatalog(user!.id, true),
        supabase.from("frame_categories").select("slug,name").eq("active", true).order("sort"),
        supabase.rpc("frame_popularity"),
        supabase.from("achievements").select("id,name"),
        supabase.from("user_achievements").select("achievement_id").eq("user_id", user!.id),
      ]);
      return {
        ...catalog,
        // Effect-only themes share this table but have no frames to show.
        cats: (cats.data ?? []).filter((category) =>
          catalog.all.some((item) => item.frame_category === category.slug),
        ),
        pop: new Map((pop.data ?? []).map((p) => [p.cosmetic_id, Number(p.owners)])),
        achName: new Map((achs.data ?? []).map((a) => [a.id, a.name])),
        unlocked: new Set((unlocked.data ?? []).map((a) => a.achievement_id)),
      };
    },
  });

  const refresh = () =>
    Promise.all(
      [
        "atelier",
        "shop-frames",
        "shop",
        "wallet",
        "coin-history",
        "cosmetics",
        "equipped",
        "premium-hub",
      ].map((k) => qc.invalidateQueries({ queryKey: [k] })),
    );
  const buy = useMutation({
    mutationFn: ({ item, quote: currentQuote }: { item: CosmeticRow; quote: CosmeticQuote }) => buyQuotedCosmetic(supabase as SupabaseClient, currentQuote, item.slug),
    retry: false,
    onSuccess: async (ticket, { item }) => { setReceipt(ticket); setQuote(null); setMsg({ ok: true, text: `${item.name} adicionada ao seu inventário!` }); await refresh(); },
  });
  const equip = useMutation({
    mutationFn: async ({ c, on }: { c: CosmeticRow; on: boolean }) => {
      const { error } = on ? await supabase.rpc("unequip_cosmetic", { p_cosmetic: c.id }) : await supabase.rpc("equip_cosmetic", { p_cosmetic: c.id });
      if (error) throw error;
    },
    onSuccess: (_d, { on }) => { setMsg({ ok: true, text: on ? "Moldura removida." : "Moldura equipada no seu avatar!" }); refresh(); },
    onError: () => setMsg({ ok: false, text: "Esta moldura está bloqueada para você agora." }),
  });

  const balance = wallet.data?.balance ?? 0;
  const d = data.data;
  const collections = useCollections(false, !!user);
  const works = useLinkedWorks([
    ...(collections.data ?? []).map((g) => g.work_id),
    ...(d?.all ?? []).map((i) => i.frame_work_id),
  ]);
  const workFor = (c: CosmeticRow) =>
    works.data?.get(
      c.frame_work_id ?? collections.data?.find((g) => g.slug === c.collection_slug)?.work_id ?? "",
    );
  const now = useCatalogTime();
  const eventLive = (c: CosmeticRow) => !!c.ends_at && (!c.starts_at || now >= +new Date(c.starts_at)) && now <= +new Date(c.ends_at);

  const status = (c: CosmeticRow) => {
    const owned = !!d?.owned.has(c.id);
    const on = !!d?.equipped.has(c.id);
    const planLock = PLAN_RANK[(profile?.plan ?? "free") as PlanTier] < PLAN_RANK[c.required_plan] && !(owned && c.keep_after_plan);
    const achLock = !!c.required_achievement_id && !d?.unlocked.has(c.required_achievement_id);
    const levelLock = (profile?.level ?? 1) < c.required_level;
    const notStarted = !!c.starts_at && now < +new Date(c.starts_at);
    const ended = !!c.ends_at && now > +new Date(c.ends_at) && !["keep", "rare"].includes(c.after_event ?? "unavailable");
    const soldOut = c.stock != null && c.stock <= 0;
    const reason = planLock ? (c.required_plan === "eternal_sunshine" ? "Exclusivo Sunshine" : `Exclusivo ${PLAN_LABEL[c.required_plan]}`)
      : achLock ? `Conquista necessária: ${d?.achName.get(c.required_achievement_id!) ?? "—"}`
      : levelLock ? `Requer nível ${c.required_level}`
      : !owned && (notStarted || ended) ? "Evento" : !owned && soldOut ? "Esgotado"
      : !owned && !c.in_shop && !["unlockable", "subscription"].includes(c.availability) ? "Item exclusivo" : null;
    const free = !c.in_shop && ["unlockable", "subscription"].includes(c.availability);
    const state = on ? "EQUIPADO" : owned || (free && !reason) ? "ADQUIRIDO" : reason ? "BLOQUEADO" : "COMPRAR";
    return { owned, on, reason, free, state, cantAfford: (c.coin_price ?? 0) > balance };
  };

  const list = useMemo(() => {
    if (!d) return [];
    const t = q.trim().toLowerCase();
    let rows = d.all.filter((c) => {
      const s = status(c);
      if (wished && atelier && !atelier.wishes.includes(c.id)) return false;
      if (t && !c.name.toLowerCase().includes(t) && !c.description.toLowerCase().includes(t)) return false;
      if (cat !== "all" && c.frame_category !== cat) return false;
      if (rarity !== "all" && c.rarity !== rarity) return false;
      if (price !== "all" && (!c.in_shop || !matchesCosmeticPrice(c.coin_price, price))) return false;
      if (type === "static" && isAnimated(c)) return false;
      if (type === "animated" && !isAnimated(c)) return false;
      if (avail === "exclusive" && !c.exclusive_tag && c.required_plan === "free") return false;
      if (avail === "available" && s.reason) return false;
      if (avail === "notowned" && s.owned) return false;
      if (hl === "hot" && !(d.pop.get(c.id) ?? 0)) return false;
      if (hl === "new" && now - +new Date(c.released_at ?? 0) > 30 * 864e5) return false;
      if (hl === "legend" && !["legendary", "mythic"].includes(c.rarity)) return false;
      if (hl === "anim" && !isAnimated(c)) return false;
      if (hl === "event" && !eventLive(c)) return false;
      return true;
    });
    const by: Record<string, (a: CosmeticRow, b: CosmeticRow) => number> = {
      recent: (a, b) => +new Date(b.released_at ?? 0) - +new Date(a.released_at ?? 0),
      popular: (a, b) => (d.pop.get(b.id) ?? 0) - (d.pop.get(a.id) ?? 0),
      cheap: (a, b) => (a.coin_price ?? 0) - (b.coin_price ?? 0),
      pricey: (a, b) => (b.coin_price ?? 0) - (a.coin_price ?? 0),
      rarity: (a, b) => (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0),
      az: (a, b) => a.name.localeCompare(b.name, "pt-BR"),
    };
    rows = [...rows].sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || by[sort]!(a, b));
    return rows;
  }, [d, wished, atelier, q, cat, rarity, price, type, avail, sort, hl, profile, balance, now]); // eslint-disable-line react-hooks/exhaustive-deps

  const catName = (s?: string | null) => d?.cats.find((c) => c.slug === s)?.name ?? "—";

  const selected = d?.all.find(item => item.id === sel?.id) ?? sel;
  const featured = d?.all.find(item => item.featured) ?? d?.all[0];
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
      const fresh = await data.refetch();
      if (fresh.error) throw fresh.error;
      const current = fresh.data?.all.find(item => item.id === quote.id);
      assertCurrentCosmeticQuote(current, quote);
      await buy.mutateAsync({ item: current!, quote });
    } catch (error) {
      const purchaseError = error as Error & { code?: string };
      setMsg({ ok: false, text: isCosmeticQuoteError(purchaseError)
        ? "A compra não foi concluída. Reabra o item e confira o preço atualizado antes de confirmar."
        : purchaseError.message.includes("achievement") ? "Você precisa da conquista necessária." : shopError(purchaseError.message) });
      setQuote(null); void refresh();
    } finally { purchaseInFlight.current = false; setCheckingQuote(false); }
  };
  const renderAction = (item: CosmeticRow, inStudio = false) => {
    const itemStatus = status(item);
    if (itemStatus.on) return <Button size="sm" className="min-h-11" variant="secondary" onClick={() => equip.mutate({ c: item, on: true })} disabled={busy}>Desequipar</Button>;
    if (itemStatus.state === "ADQUIRIDO") return <Button size="sm" className="min-h-11" onClick={() => equip.mutate({ c: item, on: false })} disabled={busy}>Equipar</Button>;
    if (itemStatus.reason) return <p className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="h-3.5 w-3.5" aria-hidden />{itemStatus.reason}</p>;
    const hasPrice = item.coin_price !== null && Number.isSafeInteger(item.coin_price) && item.coin_price >= 0;
    return (
      <Button
        size="sm"
        className="min-h-11"
        onClick={(event) => requestPurchase(item, inStudio ? undefined : event.currentTarget)}
        disabled={!hasPrice || itemStatus.cantAfford || busy}
      >
        {!hasPrice
          ? "Preço indisponível"
          : itemStatus.cantAfford
            ? "Saldo insuficiente"
            : item.coin_price === 0
              ? "Resgatar grátis"
              : `Comprar · ${formatCoins(item.coin_price!)} EC`}
      </Button>
    );
  };

  const kindLabel = (c: CosmeticRow) => hasEffect(c.effect) ? EFFECT_LABEL[c.effect.style!] ?? "Animada" : c.media_type === "video" ? "Vídeo" : c.animation === "none" && isAnimated(c) ? "Animada" : ANIMATION_LABEL[c.animation] ?? "Estática";

  return (
    <div className="cosmetic-shop-page mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <nav className="mb-3 text-sm text-muted-foreground"><Link to="/loja" className="hover:text-primary">Loja</Link> / Molduras</nav>
      <section className="eternal-shop-hero eternal-shop-hero--frames mb-6 overflow-hidden rounded-3xl border border-primary/20 p-5 sm:p-7">
        <div>
          <span className="eternal-shop-hero__eyebrow">Ateliê Eternal · coleção de molduras</span>
          <PageHeader title="Molduras" subtitle={motionHint} />
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-black/25 px-4 py-2 text-sm">
            <Coins className="h-4 w-4 text-amber-300" aria-hidden />
            <span className="text-muted-foreground">Saldo disponível</span>
            <strong className="text-amber-200">{formatCoins(balance)} EC</strong>
          </div>
          <Link
            to="/configuracoes"
            hash="frame-motion"
            hashScrollIntoView={{ block: "center" }}
            className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-violet-300 underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            Ajustar movimento
          </Link>
        </div>
        {featured && (
          <div className="cosmetic-shop-hero__feature">
            <button
              type="button"
              onClick={(event) => openPreview(featured, event.currentTarget)}
              aria-label={`Experimentar ${featured.name}`}
            >
              <CosmeticStudioPreview
                item={withFrameData(featured, atelier)}
                profile={featured.slug.startsWith("aura-") ? (profile ?? null) : null}
                compact
              />
            </button>
            <p>{featured.name} · experimente no seu perfil</p>
          </div>
        )}
      </section>

      {msg && <p role={msg.ok ? "status" : "alert"} className={`mb-4 text-sm ${msg.ok ? "text-success" : "text-destructive"}`}>{msg.text}</p>}

      <div className="mb-4 flex flex-wrap gap-2">
        {profile && d && (
          <FrameComparison
            status={status}
            openPreview={openPreview}
            key={profile.id}
            profile={profile}
            items={d.all}
            atelier={atelier}
          />
        )}
        <WishFilter wishes={wishes} active={wished} onChange={setWished} />
        {HIGHLIGHTS.map(({ id, label, Icon }) => (
          <button type="button" key={id} onClick={() => setHl(hl === id ? null : id)} aria-pressed={hl === id}
            className={`eternal-shop-highlight inline-flex min-h-10 items-center gap-2 rounded-full px-3 py-1.5 text-sm transition ${hl === id ? "gradient-eternal text-primary-foreground" : "surface-panel text-muted-foreground hover:text-foreground"}`}>
            <Icon className="h-4 w-4" aria-hidden />{label}
          </button>
        ))}
      </div>

      <div className="eternal-shop-toolbar mb-6 grid gap-3 rounded-2xl p-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input placeholder="Pesquisar molduras..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Pesquisar molduras" />
        <Select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoria">
          <option value="all">Todas as categorias</option>
          {(d?.cats ?? []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </Select>
        <Select value={rarity} onChange={(e) => setRarity(e.target.value)} aria-label="Raridade">
          <option value="all">Todas as raridades</option>
          {RARITIES.map((r) => <option key={r} value={r}>{RARITY_LABEL[r]}</option>)}
        </Select>
        <Select value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Preço">
          {COSMETIC_PRICE_FILTERS.map(filter => <option key={filter.value} value={filter.value}>{filter.label}</option>)}
        </Select>
        <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="Tipo">
          <option value="all">Estáticas e animadas</option><option value="static">Estáticas</option><option value="animated">Animadas</option>
        </Select>
        <Select value={avail} onChange={(e) => setAvail(e.target.value)} aria-label="Disponibilidade">
          <option value="all">Todas</option><option value="available">Disponíveis</option><option value="notowned">Não adquiridas</option><option value="exclusive">Exclusivas</option>
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar">
          <option value="recent">Mais recentes</option><option value="popular">Mais populares</option><option value="cheap">Menor preço</option>
          <option value="pricey">Maior preço</option><option value="rarity">Raridade</option><option value="az">A-Z</option>
        </Select>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground" aria-live="polite">{data.isLoading ? "Carregando coleção…" : `${list.length} ${list.length === 1 ? "moldura encontrada" : "molduras encontradas"}`}</p>
        {hl && <button type="button" onClick={() => setHl(null)} className="text-xs font-semibold text-primary hover:underline">Remover destaque selecionado</button>}
      </div>

      {data.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Carregando molduras">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="overflow-hidden rounded-2xl border border-border/70 bg-card"><div className="h-44 animate-pulse bg-surface-2" /><div className="space-y-2 p-4"><div className="h-4 w-2/3 animate-pulse rounded bg-surface-2" /><div className="h-3 w-1/2 animate-pulse rounded bg-surface-2" /></div></div>)}
        </div>
      ) : data.isError ? (
        <div role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 p-5 text-sm">
          <p className="font-semibold text-foreground">Não foi possível carregar a coleção de molduras.</p>
          <p className="mt-1 text-muted-foreground">Tente novamente. Nenhuma compra ou alteração de inventário foi realizada.</p>
          <Button className="mt-3" variant="outline" size="sm" onClick={() => data.refetch()}>Tentar novamente</Button>
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/80 bg-card/35 px-6 py-10 text-center">
          <p className="text-sm font-semibold">Nenhuma moldura encontrada.</p>
          <p className="mt-1 text-xs text-muted-foreground">Altere os filtros para ver outros itens da coleção.</p>
          <Button type="button" className="mt-4" size="sm" variant="outline" onClick={() => { setQ(""); setCat("all"); setRarity("all"); setPrice("all"); setType("all"); setAvail("all"); setSort("recent"); setHl(null); }}>Limpar filtros</Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => {
            const s = status(c); const color = RARITY_COLOR[c.rarity] ?? "#94a3b8";
            return (
              <article key={c.id} data-rarity={c.rarity} className={`eternal-shop-card surface-panel overflow-hidden rounded-2xl ${s.on ? "glow-ring" : ""}`}
                style={{ ["--cosmetic-rarity" as string]: color }}>
                <button type="button" onClick={event => openPreview(c, event.currentTarget)} aria-label={`Ver ${c.name}`} aria-haspopup="dialog"
                  className="eternal-shop-card__visual relative block w-full">
                  <CosmeticStudioPreview
                    item={withFrameData(c, atelier)}
                    profile={c.slug.startsWith("aura-") ? (profile ?? null) : null}
                    compact
                  />
                  {c.featured && <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/80 px-2 py-0.5 text-xs"><Sparkles className="h-3 w-3" aria-hidden />Destaque</span>}
                  <span className="absolute right-3 top-3 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide">{s.state}</span>
                  <span className="cosmetic-shop-card__preview-label"><Eye size={12} aria-hidden="true" /> Ver no perfil</span>
                </button>
                <div className="cosmetic-shop-card__details">
                  <div className="cosmetic-shop-card__title">
                    <h3>{c.name}</h3>
                    <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ color, background: `${color}22` }}>{RARITY_LABEL[c.rarity]}</span>
                  </div>
                  <p className="cosmetic-shop-card__description">{c.description}</p>
                  <p className="text-xs text-muted-foreground">{catName(c.frame_category)} · {kindLabel(c)}</p>
                  {c.exclusive_tag && <p className="text-xs font-medium text-primary">{EXCLUSIVE_LABEL[c.exclusive_tag]}</p>}
                  {c.collection_slug &&
                    collections.data?.some((g) => g.slug === c.collection_slug) && (
                      <Link
                        className="text-xs text-primary"
                        to="/loja/colecoes/$slug"
                        params={{ slug: c.collection_slug }}
                      >
                        {collections.data.find((g) => g.slug === c.collection_slug)?.name}
                      </Link>
                    )}
                  <WorkLink work={workFor(c)} />
                  <FrameDetails item={c} atelier={atelier} />
                  <WishToggle item={c} wishes={wishes} />
                  <div className="cosmetic-shop-card__actions">
                    <span className="cosmetic-shop-card__price">{s.owned || s.state === "ADQUIRIDO" ? "Adquirido" : c.in_shop && c.coin_price !== null ? <><Coins size={16} aria-hidden="true" />{formatCoins(c.coin_price)} EC</> : "Exclusiva"}</span>
                    {renderAction(c)}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={open => { if (!open && !busy) { setSel(null); setQuote(null); } }}>
        {selected && <DialogContent onCloseAutoFocus={event => { event.preventDefault(); previewTriggerRef.current?.focus(); previewTriggerRef.current = null; }} onEscapeKeyDown={event => { if (busy) event.preventDefault(); }} onInteractOutside={event => { if (busy) event.preventDefault(); }} className="cosmetic-studio-dialog surface-panel max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-2xl border-border p-0 sm:rounded-2xl [&>button:last-child]:hidden">
          <CosmeticStudioHeader title={selected.name} description={`${catName(selected.frame_category)} · ${RARITY_LABEL[selected.rarity]} · Estúdio de personalização`} busy={busy} />
          <div className="cosmetic-studio-dialog__layout">
              <div className="cosmetic-studio-dialog__scene">
                <CosmeticStudioPreview
                  item={withFrameData(selected, atelier)}
                  profile={profile ?? null}
                  useOwnProfile={tryOn}
                  paused={previewPaused}
                />
              <div className="cosmetic-studio-dialog__controls"><Button type="button" variant="ghost" aria-pressed={tryOn} disabled={!profile} onClick={() => setTryOn(true)}>Meu perfil</Button><Button type="button" variant="ghost" aria-pressed={!tryOn} onClick={() => setTryOn(false)}>Demonstração</Button><Button type="button" variant="ghost" aria-pressed={previewPaused} onClick={() => setPreviewPaused(value => !value)}>{previewPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}{previewPaused ? "Reproduzir" : "Pausar"}</Button></div>
            </div>
            <div className="cosmetic-studio-dialog__details"><p>{selected.description}</p>
                <WorkLink work={workFor(selected)} />
                <FrameDetails item={selected} atelier={atelier} />
                {!quote && <WishToggle item={selected} wishes={wishes} />}
              <dl className="cosmetic-studio-dialog__facts"><dt>Raridade</dt><dd style={{ color: RARITY_COLOR[selected.rarity] }}>{RARITY_LABEL[selected.rarity]}</dd><dt>Categoria</dt><dd>{catName(selected.frame_category)}</dd><dt>Tipo</dt><dd>{isAnimated(selected) ? kindLabel(selected) === "Animada" ? "Animada" : `Animada · ${kindLabel(selected)}` : "Estática"}</dd>
                {selected.in_shop && selected.coin_price !== null && <><dt>Preço</dt><dd>{formatCoins(selected.coin_price)} Eternal Coins</dd></>}{selected.required_plan !== "free" && <><dt>Plano</dt><dd>{PLAN_LABEL[selected.required_plan]}</dd></>}{selected.required_achievement_id && <><dt>Conquista</dt><dd>{d?.achName.get(selected.required_achievement_id) ?? "—"}</dd></>}{selected.required_level > 1 && <><dt>Nível</dt><dd>{selected.required_level}</dd></>}{selected.ends_at && <><dt>Evento até</dt><dd>{new Date(selected.ends_at).toLocaleDateString("pt-BR")}</dd></>}{selected.stock != null && <><dt>Disponibilidade</dt><dd>{selected.stock} restantes</dd></>}
              </dl>
              {msg && <p role={msg.ok ? "status" : "alert"} className={`cosmetic-studio-dialog__notice ${msg.ok ? "text-success" : "text-destructive"}`}>{msg.text}</p>}
              {quote && quote.id === selected.id ? <CosmeticPurchaseConfirmation name={goldFor(selected.slug) ? selected.name + " · 8 peças numeradas em conjunto" : selected.name} price={quote.price} balance={balance} busy={busy} error={msg && !msg.ok ? msg.text : null} onCancel={() => { setQuote(null); setMsg(null); }} onConfirm={() => void confirmPurchase()} /> : <div className="cosmetic-studio-dialog__actions">{renderAction(selected, true)}</div>}
              <p className="cosmetic-studio-dialog__hint">Visualizar é gratuito. Seu saldo só muda depois de confirmar a compra. A moldura não é equipada automaticamente.</p>
            </div>
          </div>
        {receipt && <GoldReveal receipt={receipt} close={() => setReceipt(undefined)} />}
        </DialogContent>}
      </Dialog>
    </div>
  );
}
