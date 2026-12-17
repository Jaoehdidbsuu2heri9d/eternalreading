import { Link } from "@tanstack/react-router";
import { RARITY_LABEL } from "@/lib/cosmetics";
import { formatCoins } from "@/lib/coins";
import { useState } from "react";
import { ArrowLeftRight, Heart, Pause, Play } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Select } from "@/components/common/EInput";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { UserAvatar } from "@/components/UserAvatar";
import { CosmeticStudioHeader, type StudioProfile } from "./CosmeticStudioPreview";
import type { CosmeticRow } from "@/lib/cosmetics";
import { evolves, progression, serial } from "@/lib/frame-style";
import { withFrameData, type Atelier, type useWishes } from "@/lib/atelier";

type Wishes = ReturnType<typeof useWishes>;
export function WishToggle({ wishes, item }: { wishes: Wishes; item: CosmeticRow }) {
  const { entry, mutation } = wishes;
  if (!entry.data) return null;
  const saved = entry.data.wishes.includes(item.id);
  return (
    <div>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={"Desejos · " + item.name}
        disabled={mutation.isPending}
        onClick={() => mutation.mutate({ id: item.id, remove: saved })}
        className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:text-rose-300"
      >
        <Heart size={16} fill={saved ? "currentColor" : "none"} aria-hidden />
        {saved ? "Na lista de desejos" : "Adicionar aos desejos"}
      </button>
      {mutation.isError && mutation.variables.id === item.id && (
        <p role="alert" className="text-xs text-rose-300">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}

export function WishFilter({
  wishes,
  active,
  onChange,
}: {
  wishes: Wishes;
  active: boolean;
  onChange: (active: boolean) => void;
}) {
  const { entry } = wishes;
  if (entry.isError)
    return (
      <button
        type="button"
        className="min-h-11 text-sm text-rose-200"
        onClick={() => void entry.refetch()}
      >
        Tentar carregar desejos
      </button>
    );
  if (!entry.data) return null;
  return (
    <button
      type="button"
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-rose-200/20 px-4 text-sm text-rose-100 hover:bg-rose-500/10 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-rose-500/20"
      aria-pressed={active}
      onClick={() => onChange(!active)}
    >
      <Heart size={15} fill={active ? "currentColor" : "none"} aria-hidden /> Lista de desejos
    </button>
  );
}

export function FrameDetails({
  item,
  atelier,
}: {
  item: CosmeticRow;
  atelier: Atelier | null | undefined;
}) {
  if (item.kind !== "frame") return null;
  const number = atelier?.frames[item.id]?.number;
  if (item.edition_size)
    return (
      <p className="text-sm text-amber-200">
        {number
          ? serial(number, item.edition_size)
          : "Série de " + item.edition_size + " · " + (item.stock ?? 0) + " disponíveis"}
      </p>
    );
  if (!evolves(item.slug) || !atelier) return null;
  const {
    active: stage,
    next,
    names: stageNames,
    unlocked,
  } = progression(
    item.slug,
    atelier.reads,
    atelier.thresholds,
    item.frame_tuning?.stage ?? atelier.frames[item.id]?.tuning?.stage,
  );
  return (
    <div className="my-1 space-y-1 text-xs text-violet-200">
      <p className="flex flex-wrap justify-between gap-1">
        <strong>{stageNames[stage]}</strong>
        {next ? atelier.reads + " / " + next + " capítulos" : "Evolução máxima"}
      </p>
      {stage !== unlocked && <p>Fase máxima liberada · {stageNames[unlocked]}</p>}
      <progress
        className="aura-progress block h-1.5 w-full accent-violet-400"
        style={{ color: item.frame_tuning?.color ?? "#bda9ff" }}
        value={next ? atelier.reads : 1}
        max={next ?? 1}
        aria-label={"Evolução de " + item.name}
      />
      {next && <p className="text-muted-foreground">Próxima fase · {stageNames[unlocked + 1]}</p>}
    </div>
  );
}

export function FrameComparison({
  items,
  status,
  openPreview,
  profile,
  atelier,
}: {
  items: CosmeticRow[];
  status: (item: CosmeticRow) => { owned: boolean; state: string; reason: string | null };
  openPreview: (item: CosmeticRow) => void;
  profile: StudioProfile;
  atelier: Atelier | null | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [pair, setPair] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  if (items.length < 2) return null;
  const a = items.find((item) => item.id === pair[0]) ?? items[0]!;
  const b =
    items.find((item) => item.id === pair[1] && item.id !== a.id) ??
    items.find((item) => item.id !== a.id)!;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="rounded-full px-4 text-sm">
          <ArrowLeftRight size={16} aria-hidden />
          Comparar molduras
        </Button>
      </DialogTrigger>
      <DialogContent className="cosmetic-studio-dialog max-h-[92dvh] w-[calc(100%_-_1rem)] max-w-xl overflow-y-auto rounded-2xl p-0 [&>button:last-child]:hidden">
        <CosmeticStudioHeader
          title="Comparar molduras"
          description="Veja as duas na sua foto. A comparação não altera seu perfil."
        />
        <div className="grid min-w-0 grid-cols-2 gap-2 p-2 sm:gap-4 sm:p-5">
          {[a, b].map((item, i) => (
            <div
              key={i}
              className="min-w-0 rounded-2xl border border-white/10 bg-gradient-to-b from-violet-400/10 to-transparent p-2 text-center sm:p-4"
            >
              <div className="aura-compare flex min-h-40 items-center justify-center">
                <UserAvatar
                  username={profile.username ?? "Eternal"}
                  avatarPath={profile.avatar_path}
                  avatarUrl={profile.avatar_url}
                  showFrame={false}
                  size={84}
                  previewFrame={withFrameData(item, atelier)}
                  motionPaused={paused}
                />
              </div>
              <p className="mb-3 break-words text-sm font-medium">{item.name}</p>
              <Select
                className="w-full min-w-0 truncate pl-2"
                aria-label={"Moldura " + (i + 1)}
                value={item.id}
                onChange={(e) => setPair(i ? [a.id, e.target.value] : [e.target.value, b.id])}
              >
                {items.map((c) => (
                  <option key={c.id} value={c.id} disabled={c.id === (i ? a : b).id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <p className="text-xs mt-2 text-violet-200">
                {RARITY_LABEL[item.rarity]} ·{" "}
                {item.in_shop && item.coin_price != null
                  ? item.coin_price
                    ? formatCoins(item.coin_price) + " EC"
                    : "Grátis"
                  : "Exclusiva"}
              </p>
              <p className="text-xs mt-1">
                {status(item).owned ? "No inventário" : (status(item).reason ?? status(item).state)}
              </p>
              <FrameDetails item={item} atelier={atelier} />
              <Button
                variant="ghost"
                className="min-h-11 px-1 text-xs"
                onClick={() => {
                  setOpen(false);
                  openPreview(item);
                }}
              >
                {status(item).owned
                  ? "Ver e equipar"
                  : status(item).state === "COMPRAR"
                    ? "Ver oferta"
                    : "Ver detalhes"}
              </Button>
            </div>
          ))}
        </div>
        <div className="flex justify-center pb-4">
          <Button variant="secondary" onClick={() => setPaused(!paused)} aria-pressed={paused}>
            {paused ? <Play size={15} /> : <Pause size={15} />}
            {paused ? "Reproduzir" : "Pausar animações"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function WorkLink({ work }: { work: { title: string; slug: string } | undefined }) {
  return work ? (
    <Link
      className="text-sm underline underline-offset-4 text-violet-200 hover:text-white"
      to="/obra/$slug"
      params={{ slug: work.slug }}
    >
      Ler {work.title}
    </Link>
  ) : null;
}
export function MissingWishes({ wishes }: { wishes: Wishes }) {
  const ids = wishes.entry.data?.unlisted ?? [];
  if (!ids.length) return null;
  return (
    <div className="text-xs text-muted-foreground">
      <p>
        {ids.length} desejo(s) fora da loja. Confira as molduras exclusivas em{" "}
        <Link className="underline" to="/loja/molduras">
          Molduras
        </Link>
        .
      </p>
      {ids.map((id) => (
        <Button
          key={id}
          variant="ghost"
          disabled={wishes.mutation.isPending}
          onClick={() => wishes.mutation.mutate({ id, remove: true })}
        >
          Remover desejo indisponível · {id.slice(-6)}
        </Button>
      ))}
      {wishes.mutation.isError && <p role="alert">{wishes.mutation.error.message}</p>}
    </div>
  );
}
