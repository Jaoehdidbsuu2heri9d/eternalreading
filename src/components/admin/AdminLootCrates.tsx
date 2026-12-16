import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Package, Save, ShieldCheck } from "lucide-react";

import { eventChestStyle, eventKindOf } from "@/lib/event-chests";
import { VaultChest } from "@/components/loot/VaultChest";
import { Button } from "@/components/common/EButton";
import { Input, Select } from "@/components/common/EInput";
import {
  adminIssueLootCrate, adminSaveLootCrate, adminSaveLootReward,
  adminSaveLootSettings, getAdminLootDashboard,
} from "@/lib/loot.functions";

type CrateDraft = {
  id: string | null; slug: string; name: string; description: string; rarity: "common" | "rare" | "epic" | "legendary" | "mythic";
  active: boolean; inShop: boolean; coinPrice: number | null; dropWeight: number; sortOrder: number;
};
type RewardDraft = {
  id: string | null; crateTypeId: string; rewardType: "cosmetic" | "coins";
  cosmeticId: string | null; coinAmount: number | null; weight: number; active: boolean;
};

const RARITIES = ["common", "rare", "epic", "legendary", "mythic"] as const;
const rarityLabel: Record<string, string> = { common: "Comum", rare: "Raro", epic: "Épico", legendary: "Lendário", mythic: "Mítico" };

export function AdminLootCrates() {
  const queryClient = useQueryClient();
  const dashboard = useQuery({ queryKey: ["admin-loot-dashboard"], queryFn: () => getAdminLootDashboard() });
  const [specialId, setSpecialId] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [dropChance, setDropChance] = useState(6);
  const [dailyLimit, setDailyLimit] = useState(3);
  const [duplicateCoins, setDuplicateCoins] = useState(100);
  const [notice, setNotice] = useState<string | null>(null);
  const [newCrate, setNewCrate] = useState<CrateDraft>({
    id: null, slug: "", name: "", description: "", rarity: "common",
    active: false, inShop: false, coinPrice: null, dropWeight: 0, sortOrder: 10,
  });
  const [newReward, setNewReward] = useState<RewardDraft>({
    id: null, crateTypeId: "", rewardType: "cosmetic", cosmeticId: null,
    coinAmount: null, weight: 1, active: true,
  });
  const [grant, setGrant] = useState({ username: "", crateId: "", reason: "" });

  useEffect(() => {
    const settings = dashboard.data?.settings;
    if (!settings) return;
    setEnabled(settings.enabled);
    setDropChance(Number(settings.drop_chance_percent));
    setDailyLimit(settings.max_daily_drops);
    setDuplicateCoins(settings.duplicate_coin_compensation);
  }, [dashboard.data?.settings]);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-loot-dashboard"] });
    void queryClient.invalidateQueries({ queryKey: ["loot-center"] });
    void queryClient.invalidateQueries({ queryKey: ["event-chest"] });
  };

  const settingsMutation = useMutation({
    mutationFn: () => adminSaveLootSettings({ data: { enabled, dropChance, dailyLimit, duplicateCoins } }),
    onSuccess: () => { setNotice("Configurações dos drops salvas."); refresh(); },
    onError: (error: Error) => setNotice(error.message),
  });
  const crateMutation = useMutation({
    mutationFn: (draft: CrateDraft) => adminSaveLootCrate({ data: draft }),
    onSuccess: () => { setNotice("Baú salvo. Para ativá-lo, configure ao menos uma recompensa."); setNewCrate({ id: null, slug: "", name: "", description: "", rarity: "common", active: false, inShop: false, coinPrice: null, dropWeight: 0, sortOrder: (dashboard.data?.crates.length ?? 0) + 1 }); refresh(); },
    onError: (error: Error) => setNotice(error.message),
  });
  const rewardMutation = useMutation({
    mutationFn: (draft: RewardDraft) => adminSaveLootReward({ data: draft }),
    onSuccess: () => { setNotice("Recompensa salva."); setNewReward({ id: null, crateTypeId: "", rewardType: "cosmetic", cosmeticId: null, coinAmount: null, weight: 1, active: true }); refresh(); },
    onError: (error: Error) => setNotice(error.message),
  });
  const grantMutation = useMutation({
    mutationFn: () => adminIssueLootCrate({ data: grant }),
    onSuccess: () => { setNotice("Baú concedido e registrado na auditoria."); setGrant({ username: "", crateId: "", reason: "" }); refresh(); },
    onError: (error: Error) => setNotice(error.message),
  });

  if (dashboard.isLoading) return <p className="mt-8 text-sm text-muted-foreground">Carregando configuração de baús…</p>;
  if (dashboard.isError || !dashboard.data) return (
    <div role="alert" className="mt-8 rounded-2xl border border-destructive/20 p-5 text-sm">
      <p>Não foi possível abrir a administração dos baús.</p>
      <Button className="mt-3" size="sm" variant="outline" onClick={() => dashboard.refetch()}>Tentar novamente</Button>
    </div>
  );

  const crates = dashboard.data.crates;
  const cosmetics = dashboard.data.cosmetics;
  const specials = crates.filter((crate) => eventKindOf(crate));
  const selected = specials.find((crate) => crate.id === specialId);
  const visible = selected ? [selected] : crates.filter((crate) => !eventKindOf(crate));
  const visibleIds = new Set(visible.map((crate) => crate.id));
  const eventKind = eventKindOf(selected);

  return (
    <section className="mt-8 space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">ETERNAL RELIC VAULT</p>
        <h2 className="mt-1 text-2xl font-black">Baús, drops e recompensas</h2>
        <p className="mt-1 text-sm text-muted-foreground">Controle as chances, o catálogo de baús e os itens concedidos. Toda recompensa é calculada no banco.</p>
      </header>

      {notice && <p role="status" className="rounded-xl border border-border bg-card p-3 text-sm">{notice}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="surface-panel rounded-2xl p-4"><p className="text-xs text-muted-foreground">Baús distribuídos</p><p className="mt-1 text-2xl font-bold tabular-nums">{dashboard.data.stats.distributed.toLocaleString("pt-BR")}</p></div>
        <div className="surface-panel rounded-2xl p-4"><p className="text-xs text-muted-foreground">Baús abertos</p><p className="mt-1 text-2xl font-bold tabular-nums">{dashboard.data.stats.opened.toLocaleString("pt-BR")}</p></div>
      </div>

      <div className="surface-panel rounded-2xl p-5">
        <div className="mb-4 flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /><h3 className="font-semibold">Configuração global</h3></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
            <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
            <span><strong className="block">Drops ativos</strong><span className="text-xs text-muted-foreground">Ativa os drops após leituras válidas.</span></span>
          </label>
          <label className="space-y-1 text-sm"><span>Chance por capítulo (%)</span><Input type="number" min={0} max={100} step="0.01" value={dropChance} onChange={(event) => setDropChance(Number(event.target.value))} /></label>
          <label className="space-y-1 text-sm"><span>Limite diário por leitor</span><Input type="number" min={0} max={100} value={dailyLimit} onChange={(event) => setDailyLimit(Math.floor(Number(event.target.value)))} /></label>
          <label className="space-y-1 text-sm"><span>Compensação por duplicata (EC)</span><Input type="number" min={0} max={100000} value={duplicateCoins} onChange={(event) => setDuplicateCoins(Math.floor(Number(event.target.value)))} /></label>
        </div>
        <Button className="mt-4" onClick={() => settingsMutation.mutate()} disabled={settingsMutation.isPending}><Save className="mr-2 h-4 w-4" />Salvar configurações</Button>
      </div>

      <div className="surface-panel rounded-2xl p-5">
        <div className="mb-4 flex items-center gap-2"><Package className="h-5 w-5 text-primary" /><h3 className="font-semibold">Tipos de baú</h3></div>
        {specials.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-violet-300/20 bg-violet-400/5 p-3">
            {eventKind && (
              <div className="mx-auto w-28">
                <VaultChest rarity={selected?.rarity ?? "legendary"} eventKind={eventKind} color="#bf95ff" />
              </div>
            )}
            <div className="min-w-0 flex-1 basis-56">
              <label className="grid gap-2 text-sm font-semibold">
                Gerenciar baús e recompensas
                <Select value={selected?.id ?? ""} onChange={(event) => {
                  setSpecialId(event.target.value);
                  setNewReward((draft) => ({ ...draft, crateTypeId: event.target.value }));
                }}>
                  <option value="">Baús comuns e da loja</option>
                  <optgroup label="Baús especiais de eventos">
                    {specials.map((crate) => (
                      <option key={crate.id} value={crate.id}>
                        {eventChestStyle(eventKindOf(crate)!).label} · {crate.active ? "Ativo" : "Pausado"}
                      </option>
                    ))}
                  </optgroup>
                </Select>
              </label>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Com os drops ativos, o tema exibido no site entrega um baú no 1º, 5º e 10º capítulos novos de cada leitor. O limite diário vale apenas para os sorteios comuns.
              </p>
            </div>
          </div>
        )}
        <div className="space-y-3">
          {visible.map((crate) => (
            <CrateEditor key={crate.id} crate={crate} onSave={(draft) => crateMutation.mutate(draft)} saving={crateMutation.isPending} />
          ))}
        </div>
        <details className="mt-5 rounded-xl border border-dashed border-border p-4">
          <summary className="cursor-pointer text-sm font-semibold">Criar novo tipo de baú</summary>
          <CrateFields draft={newCrate} onChange={setNewCrate} />
          <Button className="mt-3" size="sm" onClick={() => crateMutation.mutate(newCrate)} disabled={crateMutation.isPending || !newCrate.slug || !newCrate.name}>Criar baú</Button>
        </details>
      </div>

      <div className="surface-panel rounded-2xl p-5">
        <h3 className="mb-1 font-semibold">Recompensas possíveis</h3>
        <p className="mb-4 text-xs text-muted-foreground">Escolha cosméticos já cadastrados ou Eternal Coins. Pesos maiores representam maior chance dentro daquele baú.</p>
        <div className="space-y-3">
          {dashboard.data.rewards.filter((reward) => visibleIds.has(reward.crate_type_id)).map((reward) => (
            <RewardEditor key={reward.id} reward={reward} crates={crates} cosmetics={cosmetics}
              onSave={(draft) => rewardMutation.mutate(draft)} saving={rewardMutation.isPending} />
          ))}
        </div>
        <details className="mt-5 rounded-xl border border-dashed border-border p-4">
          <summary className="cursor-pointer text-sm font-semibold">Adicionar recompensa</summary>
          <RewardFields draft={newReward} onChange={setNewReward} crates={crates} cosmetics={cosmetics} />
          <Button className="mt-3" size="sm" onClick={() => rewardMutation.mutate(newReward)}
            disabled={rewardMutation.isPending || !newReward.crateTypeId || (newReward.rewardType === "cosmetic" && !newReward.cosmeticId) || (newReward.rewardType === "coins" && !newReward.coinAmount)}>
            Adicionar recompensa
          </Button>
        </details>
      </div>

      <div className="surface-panel rounded-2xl p-5">
        <h3 className="mb-1 font-semibold">Conceder baú manualmente</h3>
        <p className="mb-4 text-xs text-muted-foreground">A concessão fica registrada nos logs administrativos.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input placeholder="Nome de usuário" value={grant.username} onChange={(event) => setGrant({ ...grant, username: event.target.value })} />
          <Select value={grant.crateId} onChange={(event) => setGrant({ ...grant, crateId: event.target.value })}>
            <option value="">Selecione um baú</option>
            {crates.filter((crate) => crate.active).map((crate) => <option key={crate.id} value={crate.id}>{crate.name}</option>)}
          </Select>
          <Input placeholder="Motivo obrigatório" value={grant.reason} onChange={(event) => setGrant({ ...grant, reason: event.target.value })} />
        </div>
        <Button className="mt-3" size="sm" onClick={() => grantMutation.mutate()} disabled={grantMutation.isPending || grant.username.length < 3 || !grant.crateId || grant.reason.trim().length < 3}>Conceder baú</Button>
      </div>
    </section>
  );
}

function CrateEditor({ crate, onSave, saving }: {
  crate: Record<string, unknown>;
  onSave: (draft: CrateDraft) => void;
  saving: boolean;
}) {
  const [draft, setDraft] = useState<CrateDraft>(() => ({
    id: String(crate["id"]), slug: String(crate["slug"]), name: String(crate["name"]),
    description: String(crate["description"] ?? ""), rarity: crate["rarity"] as CrateDraft["rarity"],
    active: Boolean(crate["active"]), inShop: Boolean(crate["in_shop"]),
    coinPrice: crate["coin_price"] == null ? null : Number(crate["coin_price"]),
    dropWeight: Number(crate["drop_weight"]), sortOrder: Number(crate["sort_order"]),
  }));
  return (
    <div className="rounded-xl border border-border p-4">
      <CrateFields draft={draft} onChange={setDraft} special={!!eventKindOf(crate)} />
      <Button className="mt-3" size="sm" onClick={() => onSave(draft)} disabled={saving}>Salvar {draft.name}</Button>
    </div>
  );
}

function CrateFields({ draft, onChange, special = false }: { special?: boolean; draft: CrateDraft; onChange: (draft: CrateDraft) => void }) {
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="space-y-1 text-xs"><span>Identificador</span><Input value={draft.slug} onChange={(event) => onChange({ ...draft, slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /></label>
      <label className="space-y-1 text-xs"><span>Nome</span><Input value={draft.name} onChange={(event) => onChange({ ...draft, name: event.target.value })} /></label>
      <label className="space-y-1 text-xs"><span>Raridade</span><Select value={draft.rarity} onChange={(event) => onChange({ ...draft, rarity: event.target.value as CrateDraft["rarity"] })}>{RARITIES.map((rarity) => <option key={rarity} value={rarity}>{rarityLabel[rarity]}</option>)}</Select></label>
      {!special && <label className="space-y-1 text-xs"><span>Peso do drop</span><Input type="number" min={0} max={100000} value={draft.dropWeight} onChange={(event) => onChange({ ...draft, dropWeight: Math.floor(Number(event.target.value)) })} /></label>}
      <label className="space-y-1 text-xs sm:col-span-2"><span>Descrição</span><Input value={draft.description} onChange={(event) => onChange({ ...draft, description: event.target.value })} /></label>
      {!special && <label className="space-y-1 text-xs"><span>Preço na loja (EC; vazio = não vender)</span><Input type="number" min={1} value={draft.coinPrice ?? ""} onChange={(event) => onChange({ ...draft, coinPrice: event.target.value ? Math.floor(Number(event.target.value)) : null, inShop: !!event.target.value })} /></label>}
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={draft.active} onChange={(event) => onChange({ ...draft, active: event.target.checked })} />Ativo no sistema</label>
      {!special && <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={draft.inShop} onChange={(event) => onChange({ ...draft, inShop: event.target.checked })} />À venda</label>}
      <label className="space-y-1 text-xs"><span>Ordem</span><Input type="number" value={draft.sortOrder} onChange={(event) => onChange({ ...draft, sortOrder: Math.floor(Number(event.target.value)) })} /></label>
    </div>
  );
}

function RewardEditor({ reward, crates, cosmetics, onSave, saving }: {
  reward: Record<string, unknown>;
  crates: Array<Record<string, unknown>>;
  cosmetics: Array<Record<string, unknown>>;
  onSave: (draft: RewardDraft) => void;
  saving: boolean;
}) {
  const [draft, setDraft] = useState<RewardDraft>(() => ({
    id: String(reward["id"]), crateTypeId: String(reward["crate_type_id"]),
    rewardType: reward["reward_type"] as RewardDraft["rewardType"],
    cosmeticId: reward["cosmetic_id"] ? String(reward["cosmetic_id"]) : null,
    coinAmount: reward["coin_amount"] == null ? null : Number(reward["coin_amount"]),
    weight: Number(reward["weight"]), active: Boolean(reward["active"]),
  }));
  return (
    <div className="rounded-xl border border-border p-3">
      <RewardFields draft={draft} onChange={setDraft} crates={crates} cosmetics={cosmetics} />
      <Button className="mt-3" size="sm" variant="secondary" onClick={() => onSave(draft)} disabled={saving}>Salvar recompensa</Button>
    </div>
  );
}

function RewardFields({ draft, onChange, crates, cosmetics }: {
  draft: RewardDraft; onChange: (draft: RewardDraft) => void;
  crates: Array<Record<string, unknown>>; cosmetics: Array<Record<string, unknown>>;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="space-y-1 text-xs"><span>Baú</span><Select value={draft.crateTypeId} onChange={(event) => onChange({ ...draft, crateTypeId: event.target.value })}>
        <option value="">Selecione</option>{crates.map((crate) => <option key={String(crate["id"])} value={String(crate["id"])}>{String(crate["name"])}</option>)}
      </Select></label>
      <label className="space-y-1 text-xs"><span>Tipo</span><Select value={draft.rewardType} onChange={(event) => onChange({ ...draft, rewardType: event.target.value as RewardDraft["rewardType"], cosmeticId: null, coinAmount: null })}>
        <option value="cosmetic">Cosmético</option><option value="coins">Eternal Coins</option>
      </Select></label>
      {draft.rewardType === "cosmetic" ? (
        <label className="space-y-1 text-xs"><span>Cosmético</span><Select value={draft.cosmeticId ?? ""} onChange={(event) => onChange({ ...draft, cosmeticId: event.target.value || null })}>
          <option value="">Selecione</option>{cosmetics.map((cosmetic) => <option key={String(cosmetic["id"])} value={String(cosmetic["id"])}>{String(cosmetic["name"])} · {rarityLabel[String(cosmetic["rarity"])] ?? String(cosmetic["rarity"])}</option>)}
        </Select></label>
      ) : (
        <label className="space-y-1 text-xs"><span>Quantidade de EC</span><Input type="number" min={1} max={100000} value={draft.coinAmount ?? ""} onChange={(event) => onChange({ ...draft, coinAmount: event.target.value ? Math.floor(Number(event.target.value)) : null })} /></label>
      )}
      <label className="space-y-1 text-xs"><span>Peso</span><Input type="number" min={1} max={100000} value={draft.weight} onChange={(event) => onChange({ ...draft, weight: Math.floor(Number(event.target.value)) })} /></label>
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={draft.active} onChange={(event) => onChange({ ...draft, active: event.target.checked })} />Recompensa ativa</label>
    </div>
  );
}
