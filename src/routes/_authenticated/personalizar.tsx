import { loadAtelierCatalog, useAtelier, withFrameData } from "@/lib/atelier";
import { AnniversaryGift } from "@/components/cosmetics/AnniversaryGift";
import { FrameDetails } from "@/components/cosmetics/AtelierShelf";
import { createFileRoute, useLocation } from "@tanstack/react-router";
import { MemberStudio } from "@/components/premium/MemberStudio";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState } from "react";
import { Lock, Pause, Play } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { Badge } from "@/components/common/EBadge";
import { Input, Select } from "@/components/common/EInput";
import { Link } from "@tanstack/react-router";
import { GifBannerManager } from "@/components/GifBannerManager";
import { PageHeader } from "@/components/PageHeader";
import { OutfitEditor } from "@/components/cosmetics/OutfitEditor";
import { refreshCosmetics,equipBanner,useCollections } from "@/lib/cosmetic-collections";
import { CosmeticPreview } from "@/components/cosmetics/CosmeticPreview";
import { CosmeticStudioHeader, CosmeticStudioPreview } from "@/components/cosmetics/CosmeticStudioPreview";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useSession } from "@/hooks/useAuth";
import {
  useCatalogTime, ANIMATION_LABEL, AVAILABILITY_LABEL, EFFECT_LABEL, hasEffect, KIND_LABEL, RARITIES, RARITY_COLOR, RARITY_LABEL, needsOwnership, type CosmeticRow,
} from "@/lib/cosmetics";
import { PLAN_LABEL, type PlanTier } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/personalizar")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Personalizar — Eternal" },
      { name: "description", content: "Bordas, molduras, efeitos, fundos e banners animados para o seu perfil Eternal." },
      { property: "og:title", content: "Personalizar — Eternal" },
      { property: "og:description", content: "Deixe seu perfil com a sua cara." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CustomizePage,
});

const PLAN_RANK: Record<PlanTier, number> = { free: 0, eternal: 1, eternal_sunshine: 2 };

/** Catálogo + inventário ("Meus Cosméticos") com filtros e prévia antes de equipar. */
function CustomizePage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const qc = useQueryClient();
  const studio = useAtelier(user?.id);
  const atelier = studio.data;
  const fromWork = useLocation({
    select: (location) => (location.hash.startsWith("moldura-") ? location.hash.slice(8) : ""),
  });
  const [tab, setTab] = useState<"catalog" | "inventory">(fromWork ? "inventory" : "catalog");
  const [kind, setKind] = useState(fromWork ? "frame" : "all");
  const groups = useCollections(false,!!user);
  const [collection,setCollection] = useState("all");
  const [rarity, setRarity] = useState("all");
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState<CosmeticRow | null>(null);
  const [paused, setPaused] = useState(false);
  const previewTrigger = useRef<HTMLButtonElement | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const openPreview = (item: CosmeticRow, trigger: HTMLButtonElement) => {
    previewTrigger.current = trigger;
    setPreview(item); setPaused(false); setErr(null);
  };

  const items = useQuery({
    queryKey: ["cosmetics", user?.id],
    enabled: !!user,
    queryFn: () => loadAtelierCatalog(user!.id),
  });

  const toggle = useMutation({
    mutationFn: async ({ id, on }: { id: string; on: boolean }) => {
      const item = items.data?.all.find(c=>c.id===id);
      if (!on && item?.kind === "banner" && item.collection_slug !== undefined && profile?.gif_banner_equipped) return equipBanner(profile.id,item);
      const { error } = on
        ? await supabase.rpc("unequip_cosmetic", { p_cosmetic: id })
        : await supabase.rpc("equip_cosmetic", { p_cosmetic: id });
      if (error) throw error;
    },
    onSuccess: () => {
      setErr(null); setPreview(null);
      return refreshCosmetics(qc);
    },
    onError: () => setErr("Não foi possível alterar o item equipado. Confira os requisitos e tente novamente."),
  });

  const now = useCatalogTime();
  const status = useCallback(
    (c: CosmeticRow) => {
      const d = items.data;
      const owned = !!d?.owned.has(c.id);
      const lockedLevel = (profile?.level ?? 1) < c.required_level;
      const lockedPlan =
        !(owned && c.keep_after_plan) &&
        PLAN_RANK[(profile?.plan ?? "free") as PlanTier] < PLAN_RANK[c.required_plan];
      const lockedOwn = !owned && (needsOwnership(c.availability) || !!c.in_shop);
      const lockedDate =
        !owned &&
        ((c.starts_at && now < +new Date(c.starts_at)) ||
          (c.ends_at &&
            now > +new Date(c.ends_at) &&
            !["keep", "rare"].includes(c.after_event ?? "")));
      const reason = lockedPlan
        ? `Exclusivo ${PLAN_LABEL[c.required_plan]}`
        : lockedLevel
          ? `Requer nível ${c.required_level}`
          : lockedOwn
            ? c.in_shop
              ? c.coin_price === 0
                ? "Resgate gratuito na Loja"
                : `À venda na Loja • ${c.coin_price ?? 0} Coins`
              : c.availability === "event"
                ? "Item de evento"
                : "Item exclusivo"
            : lockedDate
              ? "Fora do período"
              : null;
      return { on: !!d?.equipped.has(c.id), locked: !!reason, reason, acquired: owned || !reason };
    },
    [items.data, profile, now],
  );

  const list = useMemo(() => {
    const filtered = (items.data?.all ?? []).filter((c) => {
      if (collection !== "all" && c.collection_slug !== collection) return false;
      if (kind !== "all" && c.kind !== kind) return false;
      if (rarity !== "all" && c.rarity !== rarity) return false;
      if (tab === "inventory" && !status(c).acquired) return false;
      if (q.trim() && !c.name.toLowerCase().includes(q.trim().toLowerCase())) return false;
      return true;
    });
    return fromWork
      ? filtered.sort((a, b) => Number(b.slug === fromWork) - Number(a.slug === fromWork))
      : filtered;
  }, [items.data, kind, rarity, tab, q, collection, status, fromWork]);

  const equippedList = (items.data?.all ?? [])
    .filter((c) => items.data?.equipped.has(c.id))
    .map((c) => withFrameData(c, atelier));

  const shopLink = (c: CosmeticRow) => c.collection_slug && groups.data?.some(g=>g.slug===c.collection_slug)
    ? <Link to="/loja/colecoes/$slug" params={{slug:c.collection_slug}} className="ml-1 text-primary hover:underline">Ver coleção</Link>
    : <Link to="/loja" className="ml-1 text-primary hover:underline">Ir à Loja</Link>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <PageHeader title="Personalizar" subtitle="Experimente suas molduras, auras e efeitos no perfil antes de equipar." />
      {profile && <MemberStudio profile={profile} />}
      {user && items.data && groups.data?.some(g => g.slug === "supreme-jubileu") && (
        <AnniversaryGift key={user.id} userId={user.id} catalog={items.data} personalBanner={!!profile?.gif_banner_equipped} />
      )}
      {profile && <Link to="/perfil/$username" params={{username:profile.username}} hash="presenca" className="mb-4 inline-flex min-h-11 items-center rounded-xl border border-primary/40 bg-primary/10 px-4 text-sm font-semibold">Personalizar presença · Nome, música e efeitos</Link>}
      {err && <p role="alert" className="mb-4 text-sm text-destructive">{err}</p>}
      {profile &&
        !studio.isPending &&
        items.data?.all.some((c) => c.collection_slug !== undefined) && (
          <OutfitEditor
            key={profile.id}
            atelier={atelier}
            profile={profile}
            equipped={equippedList}
            options={items.data.all
              .filter(
                (c) =>
                  items.data?.equipped.has(c.id) ||
                  (items.data?.owned.has(c.id) && !status(c).locked),
              )
              .map((c) => withFrameData(c, atelier))}
          />
        )}
      {studio.isError && (
        <Button variant="ghost" onClick={() => void studio.refetch()}>
          Tentar carregar visuais salvos
        </Button>
      )}
      {profile && <GifBannerManager profile={profile} />}

      <div role="tablist" className="mb-4 flex gap-2">
        {([["catalog", "Catálogo"], ["inventory", "Meus Cosméticos"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`min-h-11 rounded-full px-4 py-2 text-sm font-medium transition ${tab === k ? "gradient-eternal text-primary-foreground" : "surface-panel text-muted-foreground hover:text-foreground"}`}>
            {l}
          </button>
        ))}
      </div>

      {tab === "inventory" && (
        <div className="surface-panel mb-4 rounded-2xl p-4">
          <p className="mb-2 text-sm font-medium">Equipados agora</p>
          {equippedList.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum item equipado.</p> : (
            <div className="flex flex-wrap gap-2">
              {equippedList.map((c) => <Badge key={c.id} tone="primary">{KIND_LABEL[c.kind]}: {c.name}</Badge>)}
            </div>
          )}
        </div>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {!!groups.data?.length && <Select aria-label="Filtrar por coleção" value={collection} onChange={event=>setCollection(event.target.value)}><option value="all">Todas as coleções</option>{groups.data.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}</Select>}
        <Input placeholder="Pesquisar…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Pesquisar cosmético" />
        <label className="text-sm">
          <span className="sr-only">Categoria</span>
          <Select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filtrar por categoria">
            <option value="all">Todas as categorias</option>
            {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </Select>
        </label>
        <label className="text-sm">
          <span className="sr-only">Raridade</span>
          <Select value={rarity} onChange={(e) => setRarity(e.target.value)} aria-label="Filtrar por raridade">
            <option value="all">Todas as raridades</option>
            {RARITIES.map((r) => <option key={r} value={r}>{RARITY_LABEL[r]}</option>)}
          </Select>
        </label>
      </div>

      {items.isPending ? <p role="status" className="text-sm text-muted-foreground">Carregando seus cosméticos…</p> : items.isError ? <div role="alert" className="space-y-3 rounded-xl border border-destructive/30 p-4"><p className="text-sm">Não foi possível carregar o inventário.</p><Button variant="secondary" onClick={() => void items.refetch()}>Tentar novamente</Button></div> : list.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum item encontrado.</p> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => {
            const s = status(c);
            const color = RARITY_COLOR[c.rarity];
            const high = ["legendary", "mythic"].includes(c.rarity);
            return (
              <div
                key={c.id}
                id={"moldura-" + c.slug}
                className={`surface-panel scroll-mt-20 overflow-hidden rounded-2xl ${s.on ? "glow-ring" : ""}`}
                style={{ borderTop: `2px solid ${color}`, boxShadow: high ? `0 0 24px -12px ${color}` : undefined }}>
                <button className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring" onClick={(event) => openPreview(c, event.currentTarget)} aria-label={`Prévia de ${c.name}`}>
                  <CosmeticPreview
                    stage={withFrameData(c, atelier).stage}
                    frameTuning={atelier?.frames[c.id]?.tuning}
                    kind={c.kind}
                    name={c.name}
                    preview={c.preview}
                    animation={c.animation}
                    mediaUrl={c.media_url}
                    mediaPath={c.media_path}
                    mediaType={c.media_type}
                    effect={c.effect}
                    slug={c.slug}
                    frameCategory={c.frame_category}
                    rarity={c.rarity}
                  />
                </button>
                <div className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{c.name}</p>
                    <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ color, background: `${color}22` }}>{RARITY_LABEL[c.rarity]}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{c.description}</p>
                  <FrameDetails item={c} atelier={atelier} />
                  <p className="text-xs text-muted-foreground">{KIND_LABEL[c.kind]} • {hasEffect(c.effect) ? EFFECT_LABEL[c.effect.style!] ?? "Animada" : c.media_type === "video" ? "Vídeo" : ANIMATION_LABEL[c.animation]}</p>
                  <p className="text-xs font-medium">
                    {s.on ? <span className="text-success">Equipado</span> : s.locked ? <span className="text-muted-foreground">Bloqueado</span> : <span className="text-primary">Desbloqueado</span>}
                  </p>
                  {s.locked ? (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="h-3.5 w-3.5" aria-hidden />{s.reason}{c.in_shop && shopLink(c)}</p>
                  ) : (
                    <div className="flex gap-2">
                      <Button size="sm" className="min-h-11" disabled={toggle.isPending} variant={s.on ? "secondary" : "primary"} onClick={() => toggle.mutate({ id: c.id, on: s.on })}>
                        {s.on ? "Desequipar" : "Equipar"}
                      </Button>
                      <Button size="sm" className="min-h-11" variant="ghost" onClick={(event) => openPreview(c, event.currentTarget)}>Prévia</Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!preview} onOpenChange={(open) => { if (!open && !toggle.isPending) setPreview(null); }}>
        {preview && <DialogContent onCloseAutoFocus={(event) => { event.preventDefault(); previewTrigger.current?.focus(); }} onEscapeKeyDown={(event) => { if (toggle.isPending) event.preventDefault(); }} onInteractOutside={(event) => { if (toggle.isPending) event.preventDefault(); }} className="cosmetic-studio-dialog max-h-[90dvh] w-[calc(100%_-_1.5rem)] max-w-xl overflow-y-auto rounded-2xl p-0 [&>button:last-child]:hidden">
          <CosmeticStudioHeader title={preview.name} description={`${RARITY_LABEL[preview.rarity]} • ${AVAILABILITY_LABEL[preview.availability]}. ${preview.description}`} busy={toggle.isPending} />
          <div className="grid gap-4 p-4 sm:p-6">
              <FrameDetails item={preview} atelier={atelier} />
              <CosmeticStudioPreview
                item={withFrameData(preview, atelier)}
                profile={profile ?? null}
                paused={paused}
              />
          <Button type="button" variant="ghost" className="min-h-11 justify-self-start" aria-pressed={!paused} onClick={() => setPaused((value) => !value)}>{paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}{paused ? "Ativar animação" : "Pausar animação"}</Button>
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          {status(preview).locked && <p className="text-sm text-muted-foreground">{status(preview).reason}{preview.in_shop && shopLink(preview)}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" disabled={toggle.isPending} onClick={() => setPreview(null)}>Fechar</Button>
            {!status(preview).locked && <Button disabled={toggle.isPending} onClick={() => toggle.mutate({ id: preview.id, on: status(preview).on })}>{toggle.isPending ? "Salvando…" : status(preview).on ? "Desequipar" : "Equipar"}</Button>}
          </div>
          </div>
        </DialogContent>}
      </Dialog>
    </div>
  );
}
