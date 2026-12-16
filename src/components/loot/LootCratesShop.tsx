import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import * as Tabs from "@radix-ui/react-tabs";
import { BookOpen, Coins, PackageOpen, Sparkles } from "lucide-react";
import { usePerformance } from "@/components/PerformanceProvider";
import { useSession } from "@/hooks/useAuth";
import { groupCrates, INVENTORY_PAGE_SIZE, lootPercent, readingDrops } from "@/lib/loot-vault";
import { useEventChest } from "@/hooks/useEventChest";
import { eventKindOf } from "@/lib/event-chests";
import { EventChestPanel } from "./EventChestPanel";
import { VaultChest } from "./VaultChest";

import { Button } from "@/components/common/EButton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buyLootCrate, getLootCenter, openLootCrate } from "@/lib/loot.functions";
import { formatCoins } from "@/lib/coins";
import { CosmeticPreview } from "@/components/cosmetics/CosmeticPreview";

type RarityMeta = { label: string; color: string; panel: string; glow: string };

const RARITY: Record<string, RarityMeta> & { common: RarityMeta } = {
  common: { label: "Comum", color: "#94a3b8", panel: "from-slate-500/15 via-slate-950/70 to-slate-900/30", glow: "shadow-slate-400/10" },
  uncommon: { label: "Incomum", color: "#34d399", panel: "from-emerald-500/15 via-slate-950/70 to-teal-950/30", glow: "shadow-emerald-400/10" },
  rare: { label: "Raro", color: "#38bdf8", panel: "from-sky-500/20 via-slate-950/75 to-blue-950/40", glow: "shadow-sky-400/20" },
  epic: { label: "Épico", color: "#a78bfa", panel: "from-violet-500/25 via-slate-950/75 to-fuchsia-950/40", glow: "shadow-violet-400/25" },
  legendary: { label: "Lendário", color: "#f59e0b", panel: "from-amber-400/25 via-slate-950/75 to-orange-950/50", glow: "shadow-amber-400/25" },
  mythic: { label: "Mítico", color: "#f0abfc", panel: "from-fuchsia-500/30 via-slate-950/80 to-purple-950/60", glow: "shadow-fuchsia-400/30" },
  secret: { label: "Secreto", color: "#f43f9e", panel: "from-pink-500/25 via-slate-950/80 to-rose-950/60", glow: "shadow-pink-400/30" },
};

type LootCenter = Awaited<ReturnType<typeof getLootCenter>>;
type Crate = LootCenter["crates"][number];
type Owned = LootCenter["inventory"][number];

function RewardOdds({ crate, compensation }: { crate: Crate; compensation: number }) {
  const rewards = crate.rewards;
  if (!rewards.length) return null;
  const weight = rewards.reduce((sum, reward) => sum + Number(reward.weight), 0);
  const cosmetics = rewards.filter((reward) => reward.cosmetic);
  const owned = cosmetics.filter((reward) => reward.cosmetic?.owned).length;
  return (
    <details className="mt-3 rounded-xl border border-white/10 bg-black/20 px-3 text-xs text-white/80">
      <summary className="cursor-pointer py-3.5 font-semibold">
        Ver recompensas e probabilidades
      </summary>
      {cosmetics.length > 0 && (
        <p className="mb-2 text-violet-200">
          Na coleção · {owned} de {cosmetics.length} cosméticos
        </p>
      )}
      <ul className="divide-y divide-white/10">
        {rewards.map((reward) => (
          <li key={reward.id} className="flex items-center justify-between gap-2 py-2">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {reward.reward_type === "coins"
                ? formatCoins(Number(reward.coin_amount)) + " EC"
                : reward.cosmetic?.name}
              {reward.cosmetic?.owned && <span className="block text-emerald-300">Já tenho</span>}
            </span>
            <strong
              className="shrink-0 tabular-nums"
              style={{ color: RARITY[reward.cosmetic?.rarity ?? crate.rarity]?.color }}
            >
              {lootPercent(weight ? (Number(reward.weight) / weight) * 100 : 0)}
            </strong>
          </li>
        ))}
      </ul>
      {!!cosmetics.length && (
        <p className="pb-3 pt-1 text-white/65">
          {compensation
            ? "Cosméticos repetidos rendem " + formatCoins(compensation) + " EC."
            : "Cosméticos repetidos não rendem moedas."}
        </p>
      )}
    </details>
  );
}

type OpeningResult = Awaited<ReturnType<typeof openLootCrate>>;

function sourceLabel(source: string) {
  if (source === "event") return "Especial de evento";
  return source === "reading"
    ? "Capítulo lido"
    : source === "shop"
      ? "Loja de baús"
      : "Concessão da equipe";
}

export function LootCratesShop() {
  const { user } = useSession();
  return user ? <Vault key={user.id} userId={user.id} /> : null;
}

function Vault({ userId }: { userId: string }) {
  const { reducedMotion, mode } = usePerformance();
  const event = useEventChest(userId);
  const [page, setPage] = useState(0);
  const [quote, setQuote] = useState<{ id: string; price: number; name: string } | null>(null);
  const activeOpening = useRef<Owned | null>(null);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"inventory" | "shop" | "history">("inventory");
  const [opening, setOpening] = useState<{
    id: string;
    name: string;
    rarity: string;
    eventKind: string | null;
  } | null>(null);
  const [result, setResult] = useState<(OpeningResult & { item: Owned }) | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [skipAnimation, setSkipAnimation] = useState(false);
  const purchaseRequests = useRef(new Map<string, string>());

  const center = useQuery({
    queryKey: ["loot-center", userId, page],
    queryFn: () => getLootCenter({ data: { page } }),
    refetchInterval: (query) => {
      const resetAt = query.state.data?.resetAt;
      return resetAt ? Math.max(60_000, resetAt - Date.now() + 1000) : false;
    },
  });

  const crates = useMemo(() => center.data?.crates ?? [], [center.data]);
  const availableCrates = useMemo(
    () => crates.filter((crate) => crate.active && (crate.rewards?.length ?? 0) > 0),
    [crates],
  );
  const special = event && availableCrates.find((crate) => crate.id === event.crateId);
  const dropCrates = useMemo(
    () => availableCrates.filter((crate) => Number(crate.drop_weight) > 0),
    [availableCrates],
  );
  const totalDropWeight = dropCrates.reduce((sum, crate) => sum + Number(crate.drop_weight), 0);
  const configuredDropChance = Number(center.data?.settings?.drop_chance_percent ?? 0);
  const limit = center.data?.settings?.max_daily_drops ?? 0;
  const daily = center.data?.dailyDrops ?? 0;
  const drops = readingDrops(
    !!center.data?.settings?.enabled,
    configuredDropChance,
    limit,
    daily,
    totalDropWeight,
  );
  const compensation = center.data?.settings?.duplicate_coin_compensation ?? 0;
  const shopCrates = availableCrates.filter(
    (crate) => crate.in_shop && Number(crate.coin_price) > 0,
  );
  const inventory = center.data?.inventory ?? [];
  const history = center.data?.history ?? [];

  const groups = groupCrates(inventory);
  const total = center.data?.inventoryCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / INVENTORY_PAGE_SIZE));
  const next = inventory.find(
    (item) =>
      item.crate_type_id === result?.item.crate_type_id &&
      item.source === result?.item.source &&
      item.id !== result?.item.id,
  );
  const offer =
    quote && shopCrates.find((item) => item.id === quote.id && item.coin_price === quote.price);
  const instant = skipAnimation || reducedMotion || mode === "light";
  if (!opening && !result && center.data && page >= pages) setPage(pages - 1);
  useEffect(() => {
    if (!opening || !result) return;
    const timer = window.setTimeout(() => setOpening(null), instant ? 0 : 720);
    return () => window.clearTimeout(timer);
  }, [opening, result, instant]);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["loot-center"] });
    void queryClient.invalidateQueries({ queryKey: ["wallet"] });
    void queryClient.invalidateQueries({ queryKey: ["coin-history"] });
    void queryClient.invalidateQueries({ queryKey: ["cosmetics"] });
    void queryClient.invalidateQueries({ queryKey: ["shop"] });
    void queryClient.invalidateQueries({ queryKey: ["shop-frames"] });
  };

  const buy = useMutation({
    retry: false,
    mutationFn: async ({ id: crateId, price }: NonNullable<typeof quote>) => {
      const requestId = purchaseRequests.current.get(crateId) ?? crypto.randomUUID();
      purchaseRequests.current.set(crateId, requestId);
      return buyLootCrate({ data: { crateId, requestId, expectedPrice: price } });
    },
    onSuccess: (_result, { id: crateId }) => {
      purchaseRequests.current.delete(crateId);
      setQuote(null);
      setPage(0);
      setTab("inventory");
      setMessage("Baú comprado e adicionado ao seu inventário.");
      refresh();
    },
    onError: (error: Error) => {
      setQuote(null);
      setMessage(
        error.message.includes("insufficient")
          ? "Saldo de Eternal Coins insuficiente."
          : error.message.includes("price changed")
            ? "A oferta mudou. Confira o preço atualizado antes de comprar."
            : "Não foi possível confirmar a compra. Confira seu inventário antes de tentar de novo.",
      );
      refresh();
    },
  });

  const open = useMutation({
    retry: false,
    mutationFn: (item: Owned) => openLootCrate({ data: { crateId: item.id } }),
    onMutate: (item) => {
      activeOpening.current = item;
      setOpening({
        id: item.id,
        name: item.crate?.name ?? "Baú",
        rarity: item.crate?.rarity ?? "common",
        eventKind: eventKindOf(item.crate),
      });
      setSkipAnimation(false);
      setResult(null);
      setMessage(null);
    },
    onSuccess: (reward, item) => {
      queryClient.setQueryData<LootCenter>(["loot-center", userId, page], (previous) => {
        if (
          !previous ||
          previous.unavailable ||
          !previous.inventory.some((entry) => entry.id === item.id)
        )
          return previous;
        return {
          ...previous,
          inventory: previous.inventory.filter((entry) => entry.id !== item.id),
          inventoryCount: previous.inventoryCount - 1,
        };
      });
      if (activeOpening.current?.id === item.id) setResult({ ...reward, item });
      else setMessage("Baú aberto. Confira sua recompensa em Descobertas.");
      refresh();
    },
    onError: (error: Error) => {
      setOpening(null);
      setMessage(
        error.message.includes("no active rewards")
          ? "Este baú está sem recompensas disponíveis. Ele continua no seu inventário."
          : "Não foi possível confirmar a abertura. Confira suas descobertas antes de tentar novamente.",
      );
      refresh();
    },
  });

  function closeOpening() {
    activeOpening.current = null;
    setOpening(null);
    setResult(null);
  }

  const activeTabClass = (key: string) =>
    tab === key
      ? "border-violet-300/35 bg-violet-500/15 text-violet-100"
      : "border-white/[0.07] bg-white/[0.025] text-white/55 hover:text-white";

  if (center.isLoading)
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 text-sm text-muted-foreground">
        Carregando seus baús…
      </div>
    );
  if (center.data?.unavailable)
    return (
      <div className="rounded-2xl border border-violet-300/15 bg-violet-500/[0.04] p-6">
        <p className="font-semibold text-foreground">O Cofre de Relíquias está sendo preparado.</p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Seus capítulos e as demais recompensas continuam disponíveis. Volte mais tarde para
          conferir os baús.
        </p>
      </div>
    );
  if (!center.data)
    return (
      <div
        role="alert"
        className="rounded-2xl border border-destructive/25 bg-destructive/5 p-5 text-sm"
      >
        <p>Não foi possível carregar o sistema de baús.</p>
        <Button className="mt-3" size="sm" variant="outline" onClick={() => center.refetch()}>
          Tentar novamente
        </Button>
      </div>
    );

  return (
    <section className="space-y-3 sm:space-y-5">
      <div className="relative overflow-hidden rounded-3xl border border-violet-300/20 bg-gradient-to-br from-[#211238] via-[#100e19] to-[#171126] p-4 shadow-[0_24px_70px_-38px_rgba(139,92,246,.65)] sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-fuchsia-500/15 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-2 sm:items-start">
          <div className="contents sm:block">
            <div className="w-full">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-violet-200">
                <Sparkles className="h-4 w-4" />
                Cofre de relíquias
              </p>
              <h1 className="mt-1 text-xl font-black tracking-tight text-white sm:text-3xl">
                Baús & descobertas
              </h1>
            </div>
            <p className="text-sm text-white/75 sm:mt-2">
              {total === 1 ? "1 baú para abrir" : total + " baús para abrir"}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-300/20 bg-black/25 px-3 py-1 sm:px-4 sm:py-3">
            <p className="sr-only text-[10px] uppercase tracking-widest text-white/70 sm:not-sr-only">
              Sua carteira
            </p>
            <p className="flex items-center gap-2 text-sm font-bold text-amber-200 sm:mt-1 sm:text-lg">
              <Coins className="h-4 w-4" />
              {formatCoins(center.data.balance)} EC
            </p>
          </div>
        </div>
        <div className="relative mt-3 space-y-2 rounded-2xl border border-white/10 bg-black/25 p-3 text-sm sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-white">
            <span className="inline-flex items-center gap-2">
              <BookOpen className="size-4 text-violet-300" />
              Baús por leitura hoje
            </span>
            <span className="tabular-nums text-violet-200">
              {daily} / {limit}
            </span>
          </div>
          {limit > 0 && (
            <div className="h-2 overflow-hidden rounded-full bg-white/10" aria-hidden>
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-300"
                style={{ width: drops.progress + "%" }}
              />
            </div>
          )}
          <p className="text-xs leading-5 text-white/75">
            {drops.reached
              ? "Limite de hoje atingido. Novas chances à meia-noite, no horário de Brasília."
              : drops.available
                ? lootPercent(drops.chance) +
                  " de chance por capítulo novo concluído. Reinicia à meia-noite em Brasília."
                : "A distribuição de baús por leitura está pausada. Você ainda pode abrir os que já recebeu."}
          </p>
        </div>
      </div>

      {event && special && (
        <EventChestPanel event={event} name={special.name}>
          <RewardOdds crate={special} compensation={compensation} />
        </EventChestPanel>
      )}

      {message && (
        <p
          role="status"
          className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/80"
        >
          {message}
        </p>
      )}
      {center.isError && (
        <p role="alert" className="text-sm text-amber-200">
          Não foi possível atualizar o inventário.{" "}
          <button className="underline" onClick={() => center.refetch()}>
            Tentar novamente
          </button>
        </p>
      )}

      <Tabs.Root
        value={tab}
        onValueChange={(value) => setTab(value as typeof tab)}
        className="space-y-3 sm:space-y-5"
      >
        <Tabs.List className="grid grid-cols-3 gap-1 sm:flex sm:gap-2" aria-label="Seções dos baús">
          {(
            [
              ["inventory", "Meus baús"],
              ["shop", "Loja de baús"],
              ["history", "Descobertas"],
            ] as const
          ).map(([key, label]) => (
            <Tabs.Trigger
              key={key}
              value={key}
              className={`min-h-11 rounded-xl border px-1 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${activeTabClass(key)}`}
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="inventory" className="space-y-3">
          {inventory.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
              <VaultChest rarity="epic" color="#a78bfa" />
              <p className="mt-3 font-semibold text-white">Nenhum baú fechado por aqui.</p>
              <p className="mt-1 text-sm text-white/65">
                {drops.chance > 0
                  ? "Termine um capítulo novo para ter a chance de encontrar um baú."
                  : "Quando receber um baú, ele vai aparecer aqui."}
              </p>
              <Link
                to="/explorar"
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white"
              >
                <BookOpen className="size-4" />
                Explorar obras
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {groups.map((stack) => {
                const item = stack[0]!;
                const crate = item.crate;
                const meta = RARITY[crate?.rarity ?? "common"] ?? RARITY.common;
                return (
                  <article
                    key={item.id}
                    className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${meta.panel} p-4 shadow-xl ${meta.glow}`}
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-px"
                      style={{ background: meta.color }}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-bold uppercase tracking-[.18em]"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs text-white/65">{sourceLabel(item.source)}</span>
                    </div>
                    <div className="relative my-2">
                      <VaultChest rarity={crate?.rarity ?? "common"} color={meta.color} eventKind={eventKindOf(crate)} />
                      {stack.length > 1 && (
                        <span className="absolute bottom-0 right-0 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1 text-sm font-bold text-white">
                          ×{stack.length}
                        </span>
                      )}
                    </div>
                    <h3 className="break-words text-center text-lg font-bold text-white">
                      {crate?.name ?? "Baú Eternal"}
                    </h3>
                    <p className="mt-1 break-words text-center text-xs leading-5 text-white/65">
                      {crate?.description ?? "Uma relíquia aguardando para ser aberta."}
                    </p>
                    <div className="mt-auto">
                      {crate && <RewardOdds crate={crate} compensation={compensation} />}
                      <Button
                        className="mt-4 w-full"
                        onClick={() => open.mutate(item)}
                        disabled={open.isPending || !crate}
                      >
                        <PackageOpen className="h-4 w-4" />
                        {open.isPending && opening?.id === item.id
                          ? "Revelando…"
                          : stack.length > 1
                            ? "Abrir um baú"
                            : "Abrir baú"}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {pages > 1 && (
            <nav
              className="flex flex-wrap items-center justify-center gap-3 text-xs"
              aria-label="Páginas do inventário"
            >
              <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
                Anterior
              </Button>
              <span>
                {page + 1} de {pages}
              </span>
              <Button
                variant="outline"
                disabled={page + 1 >= pages}
                onClick={() => setPage(page + 1)}
              >
                Próxima
              </Button>
            </nav>
          )}
        </Tabs.Content>
        <Tabs.Content value="shop">
          {shopCrates.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-white/65">
              A loja de baús ainda não possui itens disponíveis.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shopCrates.map((crate) => {
                const meta = RARITY[crate.rarity] ?? RARITY.common;
                const rarityWeight = Number(crate.drop_weight);
                const odds =
                  totalDropWeight > 0 ? (rarityWeight / totalDropWeight) * drops.chance : 0;
                return (
                  <article
                    key={crate.id}
                    className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${meta.panel} p-4`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-xs font-bold uppercase tracking-widest"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs text-white/65">
                        {lootPercent(odds)} por capítulo
                      </span>
                    </div>
                    <VaultChest rarity={crate.rarity} color={meta.color} />
                    <h3 className="break-words text-lg font-bold text-white">{crate.name}</h3>
                    <p className="mt-1 min-h-10 break-words text-sm text-white/65">
                      {crate.description}
                    </p>
                    <div className="mt-auto">
                      <RewardOdds crate={crate} compensation={compensation} />
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="flex items-center gap-1 font-bold text-amber-200">
                          <Coins className="h-4 w-4" />
                          {formatCoins(crate.coin_price ?? 0)} EC
                        </span>
                        <Button
                          onClick={() => {
                            setMessage(null);
                            setQuote({ id: crate.id, name: crate.name, price: crate.coin_price! });
                          }}
                          disabled={buy.isPending || center.data.balance < (crate.coin_price ?? 0)}
                        >
                          {center.data.balance < (crate.coin_price ?? 0)
                            ? "Saldo insuficiente"
                            : "Comprar"}
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Tabs.Content>

        <Tabs.Content value="history">
          {history.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-white/65">
              Suas descobertas aparecerão aqui depois da primeira abertura.
            </p>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-white/10">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-white/[0.02] p-4 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{entry.reward_name}</p>
                    <p className="mt-1 text-xs text-white/65">
                      {entry.crate?.name ?? "Baú"} ·{" "}
                      {new Date(entry.created_at).toLocaleString("pt-BR")}
                    </p>
                    {entry.duplicate_converted && (
                      <p className="mt-1 text-xs text-amber-200">
                        Duplicata convertida em {formatCoins(entry.coins_awarded)} Eternal Coins
                      </p>
                    )}
                  </div>
                  <span
                    className="rounded-full border px-3 py-1 text-xs font-semibold"
                    style={{
                      borderColor: (RARITY[entry.reward_rarity] ?? RARITY.common).color + "55",
                      color: (RARITY[entry.reward_rarity] ?? RARITY.common).color,
                    }}
                  >
                    {(RARITY[entry.reward_rarity] ?? RARITY.common).label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Tabs.Content>
      </Tabs.Root>

      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
        <h3 className="font-semibold text-white">Probabilidades transparentes</h3>
        <p className="mt-1 text-sm text-white/65">
          Chance configurada por capítulo · {lootPercent(configuredDropChance)}. Se sair um baú,
          estas são as chances de cada tipo. As compras e os presentes da equipe ficam fora do
          limite diário.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {dropCrates.map((crate) => {
            const meta = RARITY[crate.rarity] ?? RARITY.common;
            const odds =
              totalDropWeight > 0 ? (Number(crate.drop_weight) / totalDropWeight) * 100 : 0;
            return (
              <span
                key={crate.id}
                className="rounded-full border px-3 py-1.5 text-xs"
                style={{ borderColor: meta.color + "55", color: meta.color }}
              >
                {crate.name} · {lootPercent(odds)}
              </span>
            );
          })}
        </div>
      </div>

      <Dialog
        open={!!quote}
        onOpenChange={(visible) => {
          if (!visible) setQuote(null);
        }}
      >
        {quote && (
          <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md grid-cols-[minmax(0,1fr)] overflow-y-auto rounded-3xl border-white/10 bg-[#100d19] text-white">
            <DialogHeader>
              <DialogTitle>Confirmar compra</DialogTitle>
              <DialogDescription className="break-words text-white/75">
                Comprar {quote.name} por {formatCoins(quote.price)} EC? A compra adiciona o baú
                fechado ao inventário.
              </DialogDescription>
            </DialogHeader>
            {offer && <RewardOdds crate={offer} compensation={compensation} />}
            {!offer ? (
              <p role="alert">A oferta mudou. Confira o preço atualizado na loja.</p>
            ) : (
              <p className="text-sm text-amber-200">
                Saldo após a compra · {formatCoins(center.data.balance - quote.price)} EC
              </p>
            )}
            <Button
              disabled={buy.isPending || !offer || center.data.balance < quote.price}
              onClick={() => buy.mutate(quote)}
            >
              {buy.isPending ? "Comprando…" : "Confirmar por " + formatCoins(quote.price) + " EC"}
            </Button>
            <Button variant="outline" disabled={buy.isPending} onClick={() => setQuote(null)}>
              Cancelar
            </Button>
          </DialogContent>
        )}
      </Dialog>

      <Dialog
        open={!!opening || !!result}
        onOpenChange={(visible) => {
          if (!visible) closeOpening();
        }}
      >
        {(opening || result) && (
          <DialogContent
            onPointerDownOutside={(event) => {
              if (opening) event.preventDefault();
            }}
            className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md grid-cols-[minmax(0,1fr)] overflow-y-auto rounded-3xl border-white/10 bg-[#100d19] text-white"
          >
            {opening ? (
              <div className="py-6 text-center">
                <DialogHeader>
                  <DialogTitle className="break-words text-white">
                    Abrindo {opening.name}
                  </DialogTitle>
                  <DialogDescription className="text-white/75">
                    {result ? "Recompensa confirmada!" : "Aguardando a confirmação do servidor…"}
                  </DialogDescription>
                </DialogHeader>
                <div className="my-7">
                  <VaultChest
                    eventKind={opening.eventKind}
                    rarity={opening.rarity}
                    color={RARITY[opening.rarity]?.color ?? "#a78bfa"}
                    phase={instant ? "idle" : result ? "reveal" : "waiting"}
                  />
                </div>
                <p className="text-xs text-white/60">
                  A animação não altera sua recompensa. Sons não são reproduzidos.
                </p>
                {!instant && (
                  <Button className="mt-4" variant="outline" onClick={() => setSkipAnimation(true)}>
                    Pular animação
                  </Button>
                )}
              </div>
            ) : result ? (
              <div className="py-5 text-center">
                <DialogHeader>
                  <DialogTitle className="text-xl font-black text-white sm:text-2xl">
                    Descoberta revelada!
                  </DialogTitle>
                  <DialogDescription className="text-white/65">
                    {result.crate_name} ·{" "}
                    {RARITY[result.crate_rarity]?.label ?? result.crate_rarity}
                  </DialogDescription>
                </DialogHeader>
                <div className="relative mx-auto my-6 grid min-h-40 w-full max-w-[18rem] place-items-center overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
                  <span
                    className="pointer-events-none absolute inset-0 opacity-25 blur-2xl"
                    style={{ background: RARITY[result.reward_rarity]?.color ?? "#a78bfa" }}
                  />
                  {result.original_reward_type === "cosmetic" ? (
                    <div className="relative w-full">
                      <CosmeticPreview
                        kind={result.reward_metadata?.kind ?? "frame"}
                        slug={result.item.crate?.rewards.find((r) => r.cosmetic_id === result.cosmetic_id)?.cosmetic?.slug}
                        name={result.reward_name}
                        rarity={result.reward_rarity}
                        preview={result.reward_preview ?? "#8b5cf6"}
                        animation={result.reward_metadata?.animation ?? "none"}
                        mediaUrl={result.reward_metadata?.media_url}
                        mediaPath={result.reward_metadata?.media_path}
                        mediaType={result.reward_metadata?.media_type}
                        effect={result.reward_metadata?.effect}
                        className="h-36 rounded-xl"
                      />
                    </div>
                  ) : (
                    <Coins className="relative h-24 w-24 text-amber-200" />
                  )}
                </div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[.22em]"
                  style={{ color: RARITY[result.reward_rarity]?.color ?? "#c4b5fd" }}
                >
                  {RARITY[result.reward_rarity]?.label ?? result.reward_rarity}
                </p>
                <h3 className="mt-2 break-words text-2xl font-black text-white">
                  {result.duplicate_converted
                    ? "Cosmético repetido!"
                    : result.reward_type === "coins"
                      ? "Moedas recebidas"
                      : result.reward_name}
                </h3>
                <p className="mx-auto mt-2 max-w-sm break-words text-sm leading-6 text-white/70">
                  {result.duplicate_converted
                    ? "Você já tem " +
                      result.reward_name +
                      ". " +
                      (result.coins_awarded
                        ? "O valor da conversão foi para a sua carteira."
                        : "Este baú não concede moedas por repetições.")
                    : result.reward_description}
                </p>
                {result.coins_awarded > 0 && (
                  <p className="mt-4 flex items-center justify-center gap-2 text-lg font-bold text-amber-200">
                    <Coins className="h-5 w-5" />+{formatCoins(result.coins_awarded)} Eternal Coins
                  </p>
                )}
                {result.reward_type === "cosmetic" && !result.duplicate_converted && (
                  <Link
                    className="mt-3 inline-flex min-h-11 items-center font-semibold text-violet-200"
                    to="/personalizar"
                  >
                    Ver meus cosméticos →
                  </Link>
                )}
                {next && (
                  <Button
                    className="mt-4 w-full"
                    disabled={open.isPending}
                    onClick={() => open.mutate(next)}
                  >
                    Abrir próximo do mesmo tipo
                  </Button>
                )}
                <Button
                  className="mt-3 w-full"
                  variant={next ? "outline" : "primary"}
                  onClick={closeOpening}
                >
                  Continuar
                </Button>
              </div>
            ) : null}
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
