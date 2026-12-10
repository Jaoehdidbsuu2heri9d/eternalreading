import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { Coins, Package, PackageOpen, Sparkles } from "lucide-react";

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

const OPEN_MOTION: Record<string, string> = {
  common: "animate-bounce",
  rare: "animate-pulse",
  epic: "animate-spin",
  legendary: "animate-ping",
  mythic: "loot-chest-mythic",
};

type OpeningResult = Awaited<ReturnType<typeof openLootCrate>>;

function sourceLabel(source: string) {
  return source === "reading" ? "Capítulo lido" : source === "shop" ? "Loja de baús" : "Concessão da equipe";
}

export function LootCratesShop() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"inventory" | "shop" | "history">("inventory");
  const [opening, setOpening] = useState<{ id: string; name: string; rarity: string } | null>(null);
  const [result, setResult] = useState<OpeningResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [skipAnimation, setSkipAnimation] = useState(false);
  const purchaseRequests = useRef(new Map<string, string>());

  const center = useQuery({
    queryKey: ["loot-center"],
    queryFn: () => getLootCenter(),
  });

  const crates = center.data?.crates ?? [];
  const availableCrates = useMemo(
    () => crates.filter((crate) => crate.active && (crate.rewards?.length ?? 0) > 0),
    [crates],
  );
  const dropCrates = useMemo(
    () => availableCrates.filter((crate) => Number(crate.drop_weight) > 0),
    [availableCrates],
  );
  const totalDropWeight = dropCrates.reduce((sum, crate) => sum + Number(crate.drop_weight), 0);
  const configuredDropChance = Number(center.data?.settings?.drop_chance_percent ?? 0);
  const dropsEnabled = !!center.data?.settings?.enabled;
  const dropChance = dropsEnabled ? configuredDropChance : 0;
  const shopCrates = availableCrates.filter((crate) => crate.in_shop);
  const inventory = center.data?.inventory ?? [];
  const history = center.data?.history ?? [];

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["loot-center"] });
    void queryClient.invalidateQueries({ queryKey: ["wallet"] });
    void queryClient.invalidateQueries({ queryKey: ["coin-history"] });
    void queryClient.invalidateQueries({ queryKey: ["cosmetics"] });
    void queryClient.invalidateQueries({ queryKey: ["shop"] });
  };

  const buy = useMutation({
    mutationFn: async (crateId: string) => {
      const requestId = purchaseRequests.current.get(crateId) ?? crypto.randomUUID();
      purchaseRequests.current.set(crateId, requestId);
      return buyLootCrate({ data: { crateId, requestId } });
    },
    onSuccess: (_result, crateId) => {
      purchaseRequests.current.delete(crateId);
      setMessage("Baú comprado e adicionado ao seu inventário.");
      refresh();
    },
    onError: (error: Error) => setMessage(error.message.includes("insufficient")
      ? "Saldo de Eternal Coins insuficiente."
      : "Não foi possível comprar este baú. Seu saldo não foi alterado se a compra falhou."),
  });

  const open = useMutation({
    mutationFn: (crateId: string) => openLootCrate({ data: { crateId } }),
    onMutate: (crateId) => {
      const crate = inventory.find((item) => item.id === crateId);
      setOpening({ id: crateId, name: crate?.crate?.name ?? "Baú", rarity: crate?.crate?.rarity ?? "common" });
      setSkipAnimation(false);
      setResult(null);
      setMessage(null);
    },
    onSuccess: (reward) => { setOpening(null); setResult(reward); refresh(); },
    onError: (error: Error) => { setOpening(null); setMessage(error.message.includes("already opened")
      ? "Este baú já foi aberto."
      : "Não foi possível abrir o baú. Tente atualizar a página."); },
  });

  const activeTabClass = (key: string) => tab === key
    ? "border-violet-300/35 bg-violet-500/15 text-violet-100"
    : "border-white/[0.07] bg-white/[0.025] text-white/55 hover:text-white";

  if (center.isLoading) return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 text-sm text-muted-foreground">Carregando seus baús…</div>;
  if (center.data?.unavailable) return (
    <div className="rounded-2xl border border-violet-300/15 bg-violet-500/[0.04] p-6">
      <p className="font-semibold text-foreground">O Cofre de Relíquias está sendo preparado.</p>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">O código já está integrado, mas a migration do banco ainda não foi aplicada no Lovable Cloud. Suas leituras e recompensas atuais continuam funcionando normalmente.</p>
    </div>
  );
  if (center.isError || !center.data) return (
    <div role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 p-5 text-sm">
      <p>Não foi possível carregar o sistema de baús.</p>
      <Button className="mt-3" size="sm" variant="outline" onClick={() => center.refetch()}>Tentar novamente</Button>
    </div>
  );

  return (
    <section className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl border border-violet-300/20 bg-gradient-to-br from-[#211238] via-[#100e19] to-[#171126] p-5 shadow-[0_24px_70px_-38px_rgba(139,92,246,.65)] sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-fuchsia-500/15 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.24em] text-violet-200/65">ETERNAL RELIC VAULT</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">Baús & descobertas</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/55">Cada leitura pode revelar uma relíquia. Abra seus baús, descubra cosméticos e construa sua coleção.</p>
          </div>
          <div className="rounded-2xl border border-amber-300/20 bg-black/25 px-4 py-3">
            <p className="text-[10px] uppercase tracking-widest text-white/40">Sua carteira</p>
            <p className="mt-1 flex items-center gap-2 text-lg font-bold text-amber-200"><Coins className="h-4 w-4" />{formatCoins(center.data.balance)} EC</p>
          </div>
        </div>
        <div className="relative mt-5 grid gap-2 rounded-2xl border border-white/[0.08] bg-black/20 p-3 text-xs text-white/60 sm:grid-cols-3">
          <p>Chance configurada por capítulo: <strong className="text-white">{configuredDropChance.toLocaleString("pt-BR")}%</strong></p>
          <p>Limite diário por leitor: <strong className="text-white">{center.data.settings?.max_daily_drops ?? 0} baús</strong></p>
          <p>Sistema: <strong className={dropsEnabled ? "text-emerald-300" : "text-amber-200"}>{dropsEnabled ? "Ativo" : "Desativado pela equipe"}</strong></p>
        </div>
      </div>

      {message && <p role="status" className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/75">{message}</p>}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Seções dos baús">
        {([
          ["inventory", "Meus baús"],
          ["shop", "Loja de baús"],
          ["history", "Descobertas"],
        ] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${activeTabClass(key)}`}>{label}</button>
        ))}
      </div>

      {tab === "inventory" && (
        inventory.length === 0
          ? <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
              <Package className="mx-auto h-9 w-9 text-violet-200/50" />
              <p className="mt-3 font-semibold text-white">Seu inventário está esperando a primeira descoberta.</p>
              <p className="mt-1 text-sm text-white/45">Leia capítulos completos para ter a chance de encontrar um baú.</p>
            </div>
          : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {inventory.map((item) => {
                const crate = item.crate;
                const meta = RARITY[crate?.rarity ?? "common"] ?? RARITY.common;
                return (
                  <article key={item.id} className={`relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${meta.panel} p-4 shadow-xl ${meta.glow}`}>
                    <div className="absolute inset-x-0 top-0 h-px" style={{ background: meta.color }} />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[.18em]" style={{ color: meta.color }}>{meta.label}</span>
                      <span className="text-[10px] text-white/35">{sourceLabel(item.source)}</span>
                    </div>
                    <div className="flex min-h-32 items-center justify-center">
                      <div className="relative">
                        <span className="absolute -inset-5 rounded-full opacity-50 blur-xl" style={{ background: meta.color }} />
                        <Package className="relative h-20 w-20 drop-shadow-2xl" style={{ color: meta.color }} strokeWidth={1.25} />
                        <Sparkles className="absolute -right-3 -top-2 h-6 w-6 animate-pulse" style={{ color: meta.color }} />
                      </div>
                    </div>
                    <h3 className="text-center text-lg font-bold text-white">{crate?.name ?? "Baú Eternal"}</h3>
                    <p className="mt-1 text-center text-xs text-white/45">{crate?.description ?? "Uma relíquia aguardando para ser aberta."}</p>
                    <Button className="mt-4 w-full" onClick={() => open.mutate(item.id)} disabled={open.isPending || !crate}>
                      <PackageOpen className="mr-2 h-4 w-4" />{open.isPending && opening?.id === item.id ? "Revelando…" : "Abrir baú"}
                    </Button>
                  </article>
                );
              })}
            </div>
      )}

      {tab === "shop" && (
        shopCrates.length === 0
          ? <p className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-white/45">A loja de baús ainda não possui itens disponíveis.</p>
          : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shopCrates.map((crate) => {
                const meta = RARITY[crate.rarity] ?? RARITY.common;
                const rarityWeight = Number(crate.drop_weight);
                const odds = totalDropWeight > 0 ? (rarityWeight / totalDropWeight) * dropChance : 0;
                return (
                  <article key={crate.id} className={`overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${meta.panel} p-4`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-widest" style={{ color: meta.color }}>{meta.label}</span>
                      <span className="text-xs text-white/40">Drop estimado: {odds.toLocaleString("pt-BR", { maximumFractionDigits: 3 })}% por capítulo</span>
                    </div>
                    <div className="grid min-h-28 place-items-center">
                      <Package className="h-16 w-16" style={{ color: meta.color }} strokeWidth={1.2} />
                    </div>
                    <h3 className="text-lg font-bold text-white">{crate.name}</h3>
                    <p className="mt-1 min-h-10 text-sm text-white/50">{crate.description}</p>
                    <details className="mt-3 rounded-xl border border-white/[0.08] bg-black/15 p-3">
                      <summary className="cursor-pointer text-xs font-semibold text-white/70">Ver recompensas e probabilidades</summary>
                      <div className="mt-3 space-y-2">
                        {(crate.rewards ?? []).map((reward: { id: string; reward_type: string; coin_amount: number | null; weight: number; cosmetic: { name: string; rarity: string } | null }) => {
                          const poolWeight = (crate.rewards ?? []).reduce((total: number, item: { weight: number }) => total + Number(item.weight), 0);
                          const rewardChance = poolWeight > 0 ? Number(reward.weight) / poolWeight * 100 : 0;
                          const title = reward.reward_type === "coins"
                            ? `${formatCoins(Number(reward.coin_amount ?? 0))} Eternal Coins`
                            : reward.cosmetic?.name ?? "Cosmético";
                          const itemRarity = reward.reward_type === "coins" ? crate.rarity : reward.cosmetic?.rarity ?? crate.rarity;
                          const rarityMeta = RARITY[itemRarity] ?? RARITY.common;
                          return (
                            <div key={reward.id} className="flex items-center justify-between gap-3 text-xs">
                              <span className="min-w-0 truncate text-white/65">{title}</span>
                              <span className="shrink-0 font-semibold" style={{ color: rarityMeta.color }}>{rewardChance.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%</span>
                            </div>
                          );
                        })}
                        {(crate.rewards ?? []).length === 0 && <p className="text-xs text-white/40">Pool de recompensas ainda não configurado.</p>}
                      </div>
                    </details>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1 font-bold text-amber-200"><Coins className="h-4 w-4" />{formatCoins(crate.coin_price ?? 0)} EC</span>
                      <Button size="sm" onClick={() => buy.mutate(crate.id)} disabled={buy.isPending || center.data.balance < (crate.coin_price ?? 0)}>
                        {center.data.balance < (crate.coin_price ?? 0) ? "Saldo insuficiente" : "Comprar"}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
      )}

      {tab === "history" && (
        history.length === 0
          ? <p className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-white/45">Suas descobertas aparecerão aqui depois da primeira abertura.</p>
          : <div className="overflow-hidden rounded-2xl border border-white/10">
              {history.map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-white/[0.02] p-4 last:border-0">
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{entry.reward_name}</p>
                    <p className="mt-1 text-xs text-white/45">{entry.crate?.name ?? "Baú"} · {new Date(entry.created_at).toLocaleString("pt-BR")}</p>
                    {entry.duplicate_converted && <p className="mt-1 text-xs text-amber-200">Duplicata convertida em {formatCoins(entry.coins_awarded)} Eternal Coins</p>}
                  </div>
                  <span className="rounded-full border px-3 py-1 text-xs font-semibold" style={{ borderColor: (RARITY[entry.reward_rarity] ?? RARITY.common).color + "55", color: (RARITY[entry.reward_rarity] ?? RARITY.common).color }}>
                    {(RARITY[entry.reward_rarity] ?? RARITY.common).label}
                  </span>
                </div>
              ))}
            </div>
      )}

      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
        <h3 className="font-semibold text-white">Probabilidades transparentes</h3>
        <p className="mt-1 text-sm text-white/45">A chance geral é definida pela equipe. A raridade é distribuída proporcionalmente aos pesos ativos; dentro de cada baú, cada recompensa usa seu peso configurado.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {dropCrates.map((crate) => {
            const meta = RARITY[crate.rarity] ?? RARITY.common;
            const odds = totalDropWeight > 0 ? Number(crate.drop_weight) / totalDropWeight * 100 : 0;
            return <span key={crate.id} className="rounded-full border px-3 py-1.5 text-xs" style={{ borderColor: meta.color + "55", color: meta.color }}>{meta.label}: {odds.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% dos drops</span>;
          })}
        </div>
      </div>

      <Dialog open={!!opening || !!result} onOpenChange={(visible) => { if (!visible) { setOpening(null); setResult(null); } }}>
        {(opening || result) && (
          <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border-white/10 bg-[#100d19] text-white">
            {opening && !result ? (
              <div className="py-8 text-center">
                <DialogHeader>
                  <DialogTitle className="text-white">Abrindo {opening.name}</DialogTitle>
                  <DialogDescription className="text-white/45">A relíquia está revelando seu conteúdo…</DialogDescription>
                </DialogHeader>
                <div className="relative mx-auto my-9 grid h-36 w-36 place-items-center">
                  <span className={skipAnimation ? "hidden" : "absolute inset-0 animate-ping rounded-full opacity-20 motion-reduce:animate-none"} style={{ background: RARITY[opening.rarity]?.color ?? "#a78bfa" }} />
                  <PackageOpen className={skipAnimation ? "relative h-28 w-28" : `relative h-28 w-28 ${OPEN_MOTION[opening.rarity] ?? "animate-bounce"} motion-reduce:animate-none`} style={{ color: RARITY[opening.rarity]?.color ?? "#a78bfa" }} strokeWidth={1.1} />
                  {!skipAnimation && (
                    <>
                      <span className="absolute left-2 top-5 h-2 w-2 animate-ping rounded-full bg-white/70 motion-reduce:animate-none" />
                      <span className="absolute right-3 top-8 h-1.5 w-1.5 animate-pulse rounded-full bg-white/80 motion-reduce:animate-none" />
                      <span className="absolute bottom-5 left-7 h-1.5 w-1.5 animate-ping rounded-full bg-white/70 motion-reduce:animate-none" />
                    </>
                  )}
                </div>
                <p className="text-xs text-white/40">O resultado já é definido no servidor; a animação não altera a recompensa. Sons não são reproduzidos.</p>
                <Button className="mt-4" size="sm" variant="outline" onClick={() => setSkipAnimation(true)} disabled={skipAnimation}>
                  {skipAnimation ? "Animação pulada" : "Pular animação"}
                </Button>
              </div>
            ) : result ? (
              <div className="py-5 text-center">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-black text-white">Descoberta revelada!</DialogTitle>
                  <DialogDescription className="text-white/45">{result.crate_name} · {RARITY[result.crate_rarity]?.label ?? result.crate_rarity}</DialogDescription>
                </DialogHeader>
                <div className="relative mx-auto my-6 grid min-h-40 w-full max-w-[18rem] place-items-center overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
                  <span className="pointer-events-none absolute inset-0 opacity-25 blur-2xl" style={{ background: RARITY[result.reward_rarity]?.color ?? "#a78bfa" }} />
                  {result.original_reward_type === "cosmetic" ? (
                    <div className="relative w-full">
                      <CosmeticPreview
                        kind={result.reward_metadata?.kind ?? "frame"}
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
                <p className="text-[10px] font-bold uppercase tracking-[.22em]" style={{ color: RARITY[result.reward_rarity]?.color ?? "#c4b5fd" }}>{RARITY[result.reward_rarity]?.label ?? result.reward_rarity}</p>
                <h3 className="mt-2 text-2xl font-black text-white">{result.duplicate_converted ? "Cosmético repetido!" : result.reward_name}</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-white/55">{result.duplicate_converted ? "Você já possuía este cosmético. A recompensa foi convertida automaticamente." : result.reward_description}</p>
                {result.coins_awarded > 0 && <p className="mt-4 flex items-center justify-center gap-2 text-lg font-bold text-amber-200"><Coins className="h-5 w-5" />+{formatCoins(result.coins_awarded)} Eternal Coins</p>}
                <Button className="mt-6 w-full" onClick={() => { setResult(null); setOpening(null); setSkipAnimation(false); }}>Continuar</Button>
              </div>
            ) : null}
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
