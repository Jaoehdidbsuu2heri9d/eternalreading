import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Gem, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Field, Input } from "@/components/common/EInput";
import { useSession } from "@/hooks/useAuth";
import { adminSavePremiumCatalog, adminSavePremiumSettings, getAdminPremiumDashboard } from "@/lib/premium.functions";
import type { AdminPremiumCatalogEntry, AdminPremiumDashboard, PaidPremiumPlan } from "@/lib/premium/types";

export function AdminPremium() {
  const { user } = useSession();
  const getDashboard = useServerFn(getAdminPremiumDashboard);
  const query = useQuery({ queryKey: ["admin-premium", user?.id], queryFn: () => getDashboard(), enabled: !!user, retry: 1 });
  if (query.isPending) return <p role="status" className="p-6 text-muted-foreground">Carregando benefícios…</p>;
  if (query.isError) return <section role="alert" className="rounded-2xl border border-destructive/30 p-6"><h2 className="font-semibold">Não foi possível carregar os benefícios</h2><Button variant="outline" className="mt-4" onClick={() => void query.refetch()}><RefreshCw className="mr-2 h-4 w-4" aria-hidden />Tentar novamente</Button></section>;
  if (!query.data.available) return <section className="rounded-2xl border border-border p-6"><h2 className="text-lg font-semibold">Benefícios em preparação</h2><p className="mt-2 text-sm text-muted-foreground">A atualização do banco precisa ser aplicada pelo fluxo de migrations do repositório antes de gerenciar esta coleção.</p></section>;
  return <PremiumAdminEditor key={user?.id} data={query.data} />;
}

const selectClass = "min-h-11 w-full rounded-xl border border-border bg-input px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function PremiumAdminEditor({ data }: { data: AdminPremiumDashboard }) {
  const qc = useQueryClient();
  const saveSettings = useServerFn(adminSavePremiumSettings);
  const saveCatalog = useServerFn(adminSavePremiumCatalog);
  const [settings, setSettings] = useState({ enabled: data.enabled,
    eternalCoins: data.allowances.eternal.coins, eternalChoices: data.allowances.eternal.choices,
    sunshineCoins: data.allowances.eternal_sunshine.coins, sunshineChoices: data.allowances.eternal_sunshine.choices });
  const [selected, setSelected] = useState("");
  const [requiredPlan, setRequiredPlan] = useState<PaidPremiumPlan>("eternal");
  const [message, setMessage] = useState<string | null>(null);
  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-premium"] }),
      qc.invalidateQueries({ queryKey: ["premium-hub"] }),
      qc.invalidateQueries({ queryKey: ["premium-availability"] }),
      qc.invalidateQueries({ queryKey: ["premium-appearance"] }),
    ]);
  };
  const settingsMutation = useMutation({ mutationFn: () => saveSettings({ data: settings }),
    onSuccess: async () => { setMessage("Benefícios atualizados para os pagamentos confirmados após esta alteração. Os pagamentos já confirmados mantêm suas recompensas."); await refresh(); } });
  const catalogMutation = useMutation({
    mutationFn: (entry: Pick<AdminPremiumCatalogEntry, "cosmeticId" | "requiredPlan" | "active" | "sort">) => saveCatalog({ data: entry }),
    onSuccess: async () => { setMessage("Coleção atualizada. Os itens já recebidos continuam no inventário dos leitores."); setSelected(""); await refresh(); },
  });
  const error = settingsMutation.error || catalogMutation.error;
  const pending = settingsMutation.isPending || catalogMutation.isPending;
  const available = data.cosmetics.filter(c => !data.catalog.some(entry => entry.cosmeticId === c.id));

  return <section className="space-y-6">
    <header className="flex items-start gap-3"><Gem className="mt-1 h-6 w-6 shrink-0 text-violet-300" aria-hidden /><div><h2 className="font-display text-2xl font-bold">Salão dos Imortais</h2><p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">Gerencie os benefícios mensais e a coleção de escolha dos assinantes. Cada alteração fica registrada na auditoria administrativa.</p></div></header>
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">{([
      ["Ciclos pagos registrados", data.stats.paidCycles], ["Resgates de Coins", data.stats.coinClaims], ["Cosméticos escolhidos", data.stats.cosmeticClaims],
    ] as const).map(([label, value]) => <div key={label} className="rounded-xl border border-border bg-card p-4"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{value.toLocaleString("pt-BR")}</dd></div>)}</dl>
    {message && <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-4 text-sm">{message}</p>}
    {error && <p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">{error.message || "Não foi possível salvar. Tente novamente."}</p>}
    <form onSubmit={event => { event.preventDefault(); setMessage(null); settingsMutation.mutate(); }} className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div><h3 className="text-lg font-semibold">Recompensas de cada ciclo</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Novos valores se aplicam aos pagamentos confirmados após a alteração. O valor da assinatura e as cobranças no Asaas são gerenciados separadamente.</p></div>
      <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={settings.enabled} onChange={e => setSettings(s => ({ ...s, enabled: e.target.checked }))} disabled={pending} className="h-4 w-4" />Salão habilitado para os membros</label>
      <div className="grid gap-5 md:grid-cols-2">{([
        { name: "Eternal", coins: "eternalCoins", choices: "eternalChoices" },
        { name: "Eternal Sunshine", coins: "sunshineCoins", choices: "sunshineChoices" },
      ] as const).map(plan => <fieldset key={plan.name} className="min-w-0 rounded-xl border border-border p-4" disabled={pending}><legend className="px-2 text-sm font-semibold">{plan.name}</legend><div className="grid gap-3 sm:grid-cols-2">
        <Field label="Coins por ciclo" htmlFor={plan.coins}><Input id={plan.coins} type="number" min={0} max={100000} step={1} required value={settings[plan.coins]} onChange={e => setSettings(s => ({ ...s, [plan.coins]: Number(e.target.value) }))} /></Field>
        <Field label="Escolhas por ciclo" htmlFor={plan.choices}><Input id={plan.choices} type="number" min={0} max={10} step={1} required value={settings[plan.choices]} onChange={e => setSettings(s => ({ ...s, [plan.choices]: Number(e.target.value) }))} /></Field>
      </div></fieldset>)}</div>
      <div className="flex flex-wrap items-center justify-between gap-4"><p className="flex max-w-xl items-start gap-2 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />O bônus de ativação já recebido é descontado do primeiro ciclo para evitar duplicidade.</p><Button type="submit" disabled={pending}>{settingsMutation.isPending ? "Salvando…" : "Salvar benefícios"}</Button></div>
    </form>
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6"><h3 className="text-lg font-semibold">Coleção de escolha</h3><p className="mt-1 text-sm text-muted-foreground">Itens garantidos, escolhidos pelo leitor. Os itens da coleção permanecem no inventário após a assinatura.</p>
      <form onSubmit={event => { event.preventDefault(); if (selected) catalogMutation.mutate({ cosmeticId: selected, requiredPlan, active: true, sort: data.catalog.length * 10 }); }} className="mt-5 flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-[2_1_220px] space-y-1 text-sm"><span>Cosmético</span><select aria-label="Cosmético da coleção" className={selectClass} value={selected} onChange={e => setSelected(e.target.value)} required disabled={pending}><option value="">Selecione um item elegível</option>{available.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
        <label className="min-w-0 flex-[1_1_160px] space-y-1 text-sm"><span>Plano mínimo</span><select className={selectClass} value={requiredPlan} onChange={e => setRequiredPlan(e.target.value as PaidPremiumPlan)} disabled={pending}><option value="eternal">Eternal</option><option value="eternal_sunshine">Eternal Sunshine</option></select></label>
        <Button type="submit" disabled={!selected || pending}>Adicionar à coleção</Button>
      </form>
      <ul className="mt-5 divide-y divide-border">{data.catalog.map(entry => <li key={entry.cosmeticId} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="break-words text-sm font-semibold">{entry.name}</p><p className="mt-1 text-xs text-muted-foreground">{entry.requiredPlan === "eternal" ? "Eternal e Sunshine" : "Sunshine"} · {entry.active ? "Disponível" : "Pausado"}</p></div><Button type="button" variant="outline" disabled={pending} onClick={() => catalogMutation.mutate({ cosmeticId: entry.cosmeticId, requiredPlan: entry.requiredPlan, active: !entry.active, sort: entry.sort })}>{entry.active ? "Pausar item" : "Ativar item"}</Button></li>)}</ul>
      {!data.catalog.length && <p className="mt-5 text-sm text-muted-foreground">Adicione cosméticos para começar a coleção.</p>}
    </section>
  </section>;
}
