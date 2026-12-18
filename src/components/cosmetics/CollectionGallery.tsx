import { SupremePoster } from "./SupremeArt";
import { houseFor, packLabel, packSlots, supremeTitle } from "@/lib/supreme";
import { WorkLink, FrameDetails } from "./AtelierShelf";
import { useLinkedWorks } from "@/lib/cosmetic-collections";
import { useAtelier, withFrameData } from "@/lib/atelier";
import { RelicFrame } from "./RelicArt";
import { AscendantArt } from "./AscendantArt";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ArrowLeft, Coins, Eye, Sparkles, Check, Pause, Play } from "lucide-react";
import { Input, Select } from "@/components/common/EInput";
import { Button } from "@/components/common/EButton";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { UserAvatar } from "@/components/UserAvatar";
import {
  CosmeticStudioHeader,
  CosmeticStudioPreview,
  type StudioProfile,
} from "./CosmeticStudioPreview";
import { CosmeticPreview, CosmeticSurface } from "./CosmeticPreview";
import {
  COLLECTION_CATEGORIES,
  collectionSearch,
  useCollections,
  type Collection,
} from "@/lib/cosmetic-collections";
import {
  KIND_LABEL,
  RARITY_LABEL,
  RARITIES,
  RARITY_COLOR,
  hasEffect,
  type CosmeticRow,
} from "@/lib/cosmetics";
import { COSMETIC_PRICE_FILTERS, matchesCosmeticPrice } from "@/lib/cosmetic-shop";
import { formatCoins } from "@/lib/coins";
import "./collection-gallery.css";

type Props = {
  slug?: string | undefined;
  profile: StudioProfile | null;
  balance: number;
  data?: { all: CosmeticRow[]; owned: Set<string>; equipped: Set<string> } | undefined;
  failed: boolean;
  retry: () => void;
  preview: (item: CosmeticRow, button: HTMLButtonElement) => void;
  action: (item: CosmeticRow) => ReactNode;
};
type Group = { collection: Collection; items: CosmeticRow[] };
const theme = (c: Collection) =>
  ({ "--accent-art": c.accent, "--shade-art": c.secondary }) as CSSProperties;
function Cover({ group, hero = false }: { group: Group; hero?: boolean }) {
  const house = houseFor(group.collection.slug + "-title", "title");
  const art =
    group.items.find((c) => c.kind === "banner") ??
    group.items.find((c) => c.kind === "background");
  return (
    <div aria-hidden className="collection-cover">
      {house && <SupremePoster house={house} />}
      {group.collection.slug === "reliquias-do-crepusculo" && (
        <div className="relic-sky">
          <div>
            <RelicFrame kind="moth" color="#7fffe3" size={140} active={false} />
          </div>
          <div>
            <RelicFrame kind="oni" color="#ff626e" size={140} active={false} />
          </div>
        </div>
      )}
      {group.collection.slug === "ascensao-das-auras" && (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_67%_33%,#794697,#180f32_55%,#070910)]">
          <div className="absolute top-16 right-[17%] size-32 sm:size-44">
            <AscendantArt kind="shadow" color="#c39bff" level={5} size={160} active={hero} />
          </div>
        </div>
      )}
      {!house && art && (
        <CosmeticSurface
          preview={art.preview}
          animation={hero ? art.animation : "none"}
          mediaUrl={art.media_url}
          mediaPath={art.media_path}
          mediaType={art.media_type}
          paused={!hero && art.media_type !== "video"}
          className="size-full"
        />
      )}
    </div>
  );
}
function TryCollection({ group, profile }: { group: Group; profile: StudioProfile | null }) {
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const sample = group.items.filter(
    (c, index, all) => all.findIndex((x) => x.kind === c.kind) === index,
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          className="mt-5 bg-white text-slate-950 hover:bg-white/90"
          variant="secondary"
          onClick={() => setPaused(false)}
        >
          <Sparkles size={16} aria-hidden />
          Experimentar conjunto
        </Button>
      </DialogTrigger>
      <DialogContent className="cosmetic-studio-dialog max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto rounded-2xl p-0 [&>button:last-child]:hidden">
        <CosmeticStudioHeader
          title={group.collection.name}
          description="Prévia com uma peça de cada tipo. Nenhum item será comprado ou equipado."
        />
        <div className="grid gap-4 p-4">
          <CosmeticStudioPreview profile={profile} outfit={sample} paused={paused} />
          <p className="text-sm text-muted-foreground">{sample.map((c) => c.name).join(" · ")}</p>
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="secondary" onClick={() => setPaused(!paused)}>
              {paused ? <Play size={16} /> : <Pause size={16} />}
              {paused ? "Reproduzir" : "Pausar"}
            </Button>
            <Button onClick={() => setOpen(false)}>Ver peças</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Piece({ item, profile }: { item: CosmeticRow; profile: StudioProfile | null }) {
  if (item.kind === "frame" || (item.kind === "border" && hasEffect(item.effect))) {
    return (
      <UserAvatar
        username={profile?.username ?? "Eternal"}
        avatarUrl={profile?.avatar_url}
        avatarPath={profile?.avatar_path}
        showFrame={false}
        size={100}
        previewFrame={item.kind === "frame" ? item : null}
        previewAura={
          item.kind === "border" && hasEffect(item.effect)
            ? { effect: item.effect, color: item.preview, animation: item.animation }
            : null
        }
      />
    );
  }
  return (
    <CosmeticPreview
      kind={item.kind}
      name={item.name}
      preview={item.preview}
      animation={item.animation}
      mediaUrl={item.media_url}
      mediaPath={item.media_path}
      mediaType={item.media_type}
      effect={item.effect}
      slug={item.slug}
      frameCategory={item.frame_category}
      rarity={item.rarity}
      className="h-full"
    />
  );
}

export function CollectionGallery({
  slug,
  profile,
  balance,
  data,
  failed,
  retry,
  preview,
  action,
}: Props) {
  const catalog = useCollections();
  const atelier = useAtelier(profile?.id);
  const works = useLinkedWorks((catalog.data ?? []).map((c) => c.work_id));
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [kind, setKind] = useState("all");
  const [rarity, setRarity] = useState("all");
  const [price, setPrice] = useState("all");
  const groups = useMemo(() => {
    const bySlug = new Map<string, CosmeticRow[]>();
    for (const item of data?.all ?? []) {
      if (!item.collection_slug) continue;
      const bucket = bySlug.get(item.collection_slug) ?? [];
      bucket.push(item);
      bySlug.set(item.collection_slug, bucket);
    }
    return (catalog.data ?? [])
      .map((collection) => ({
        collection,
        items: (bySlug.get(collection.slug) ?? []).sort(
          (a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.name.localeCompare(b.name, "pt-BR"),
        ),
      }))
      .filter((g) => g.items.length)
      .map((g) => ({ ...g, items: g.items.map((i) => withFrameData(i, atelier.data)) }));
  }, [catalog.data, data, atelier.data]);
  const group = groups.find((g) => g.collection.slug === slug);
  const pack = group?.items.find(supremeTitle);
  const phrase = collectionSearch(search);
  const match = (c: CosmeticRow) => collectionSearch(c.name + " " + c.description).includes(phrase);
  const results = groups.filter(
    (g) =>
      (category === "all" || g.collection.category === category) &&
      (collectionSearch(g.collection.name + " " + g.collection.description).includes(phrase) ||
        g.items.some(match)),
  );
  const pieces =
    group?.items.filter(
      (c) =>
        match(c) &&
        (kind === "all" || kind === c.kind) &&
        (rarity === "all" || rarity === c.rarity) &&
        (price === "free" ? c.coin_price === 0 : matchesCosmeticPrice(c.coin_price, price)),
    ) ?? [];
  const progress = (g: Group) => g.items.filter((c) => data?.owned.has(c.id)).length;
  const back = (
    <Link
      to="/loja"
      search={{ aba: "colecoes" }}
      className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft size={16} />
      Todas as coleções
    </Link>
  );
  if (failed || catalog.isError)
    return (
      <div role="alert">
        Não foi possível carregar as coleções.{" "}
        <Button
          variant="ghost"
          onClick={() => {
            retry();
            void catalog.refetch();
          }}
        >
          Tentar novamente
        </Button>
      </div>
    );
  if (catalog.isPending || !data) return <p role="status">Carregando coleções…</p>;
  if (slug && !group)
    return (
      <div>
        {back}
        <p role="status">Esta coleção está indisponível.</p>
      </div>
    );
  if (!group)
    return (
      <section>
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">Coleções</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Explore um universo e experimente as peças no seu perfil.
            </p>
          </div>
          <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-2">
            <Input
              aria-label="Buscar coleção"
              placeholder="Buscar coleção ou peça"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              aria-label="Tema da coleção"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">Todos os temas</option>
              {Object.entries(COLLECTION_CATEGORIES)
                .filter(([key]) => groups.some((g) => g.collection.category === key))
                .map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
            </Select>
          </div>
        </header>
        <div className="grid gap-5 lg:grid-cols-2">
          {results.map((g) => {
            const c = g.collection;
            return (
              <Link
                key={c.slug}
                to="/loja/colecoes/$slug"
                params={{ slug: c.slug }}
                style={theme(c)}
                className="collection-cover-card"
              >
                <Cover group={g} />
                <div>
                  <div className="collection-kicker">{COLLECTION_CATEGORIES[c.category]}</div>
                  <h2>{c.name}</h2>
                  <p>{c.description}</p>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>
                      {progress(g)} de {g.items.length} no inventário
                    </span>
                    <strong className="inline-flex items-center gap-1">
                      Ver coleção <ArrowUpRight size={16} />
                    </strong>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
        {!results.length && <p role="status">Nenhuma coleção encontrada.</p>}
      </section>
    );
  const { collection: c } = group;
  const slots = c.required_slots ?? Array.from(new Set(group.items.map((i) => i.kind)));
  const missing = slots.filter(
    (kind) => !group.items.some((item) => item.kind === kind && data.equipped.has(item.id)),
  );
  return (
    <section style={theme(c)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {back}
        <div className="flex items-center gap-2 text-sm text-amber-200">
          <Coins size={16} aria-hidden />
          {formatCoins(balance)} EC
        </div>
      </div>
      <header className="collection-hero">
        <Cover group={group} hero />
        <div>
          <div className="collection-kicker">
            {COLLECTION_CATEGORIES[c.category]} · {progress(group)} de {group.items.length} peças
          </div>
          <h1>{c.name}</h1>
          <p>{c.description}</p>
          <WorkLink work={works.data?.get(c.work_id ?? "")} />
          {slots.length > 1 && (
            <p className="mt-2 text-sm text-amber-200">
              {missing.length
                ? "Falta equipar · " + missing.map((k) => KIND_LABEL[k]).join(" · ")
                : "Conjunto completo · efeito ativo"}
              <span className="block text-xs">
                Uma peça por categoria obrigatória · {slots.map((k) => KIND_LABEL[k]).join(" · ")}
              </span>
            </p>
          )}
          {pack && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold">
                {packLabel(pack)} · {packSlots(pack).length} peças
              </span>
              {action(pack)}
            </div>
          )}
          <TryCollection group={group} profile={profile} />
        </div>
      </header>
      <div className="collection-filters my-5 grid min-w-0 grid-cols-2 gap-2 md:grid-cols-4">
        <Input
          aria-label="Pesquisar na coleção"
          placeholder="Buscar peça"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          aria-label="Categoria da peça"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="all">Categorias</option>
          {Object.entries(KIND_LABEL)
            .filter(([key]) => group.items.some((i) => i.kind === key))
            .map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
        </Select>
        <Select
          aria-label="Raridade da peça"
          value={rarity}
          onChange={(e) => setRarity(e.target.value)}
        >
          <option value="all">Raridades</option>
          {RARITIES.filter((r) => group.items.some((i) => i.rarity === r)).map((r) => (
            <option key={r} value={r}>
              {RARITY_LABEL[r]}
            </option>
          ))}
        </Select>
        <Select aria-label="Preço da peça" value={price} onChange={(e) => setPrice(e.target.value)}>
          {COSMETIC_PRICE_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {
                {
                  all: "Preços",
                  low: "Até 600 EC",
                  mid: "601–1.500 EC",
                  high: "Acima de 1.500 EC",
                }[f.value]
              }
            </option>
          ))}
          <option value="free">Grátis</option>
        </Select>
      </div>
      {!pieces.length && <p role="status">Nenhuma peça encontrada com esses filtros.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {pieces.map((item) => (
          <article className="collection-piece" key={item.id}>
            <button
              className="collection-piece-art"
              aria-label={"Prévia de " + item.name}
              aria-haspopup="dialog"
              onClick={(event) => preview(item, event.currentTarget)}
            >
              <Piece item={item} profile={profile} />
              <span>
                <Eye size={14} aria-hidden />
                Prévia
              </span>
            </button>
            <div className="flex flex-1 flex-col items-start gap-2 p-4">
              <div className="flex w-full flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                <span>{KIND_LABEL[item.kind]}</span>
                <span
                  style={{ color: `color-mix(in srgb,${RARITY_COLOR[item.rarity]} 70%,white)` }}
                >
                  {RARITY_LABEL[item.rarity]}
                </span>
              </div>
              <h2 className="text-lg font-semibold">{item.name}</h2>
              <p className="mb-2 flex-1 text-sm text-muted-foreground">{item.description}</p>
              {data.owned.has(item.id) ? (
                <span className="inline-flex items-center gap-1 text-xs text-success">
                  <Check size={14} />
                  {data.equipped.has(item.id) ? "Equipado" : "No inventário"}
                </span>
              ) : (
                <span className="text-sm font-semibold text-amber-200">
                  {pack && !item.in_shop
                    ? "Incluído no conjunto"
                    : item.coin_price === 0
                      ? "Grátis"
                      : item.coin_price === null
                        ? "Sem preço"
                        : formatCoins(item.coin_price) + " EC"}
                </span>
              )}
              <FrameDetails item={item} atelier={atelier.data} />
              {action(item)}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
