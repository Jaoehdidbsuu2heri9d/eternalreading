import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { PerformanceProvider } from "../src/components/PerformanceProvider";
import { DesktopSidebar } from "../src/components/DesktopSidebar";
import { MobileNav } from "../src/components/MobileNav";
import { Navbar } from "../src/components/Navbar";
import { PlansExperience, type PremiumPlan } from "../src/components/premium/PlansExperience";
import { TalentBoard } from "../src/components/premium/ImmortalTalents";
import { ImmortalsHubView, type ImmortalsTab } from "../src/components/premium/ImmortalsHubView";
import { PremiumPersonalizationView, type PreferenceInput } from "../src/components/premium/PremiumPersonalizationView";
import { PremiumReadingStatsView } from "../src/components/premium/PremiumReadingStatsView";
import { currentReadingMonth, shiftReadingMonth, summarizeReading } from "../src/lib/premium/reading-stats";
import type { PremiumCosmetic, PremiumHub } from "../src/lib/premium/types";
import "../src/styles.css";

// These records exercise UI states only. No fixture is imported by application code.
const params = new URLSearchParams(window.location.search);
const requestedState = params.get("state");
const allowances = { eternal: { coins: 500, choices: 1, presets: 3, talents: 3 }, eternal_sunshine: { coins: 1000, choices: 3, presets: 10, talents: 6 } };
const plans: PremiumPlan[] = [
  { id: "free", name: "Membro", tagline: "Acesso completo à leitura.", price_label: "Grátis", price_cents: 0, perks: ["Leitura sem anúncios", "Favoritos e histórico", "Conquistas e XP"] },
  { id: "eternal", name: "Eternal", tagline: "Apoie a comunidade.", price_label: "R$ 8,00/mês", price_cents: 800, perks: ["Perfil personalizado", "Cosméticos exclusivos", "Molduras exclusivas", "Bordas animadas", "Banners personalizados (GIF e vídeo)", "Fundos personalizados", "500 Eternal Coins ao ativar a assinatura", "Distintivo Eternal"] },
  { id: "eternal_sunshine", name: "Eternal Sunshine", tagline: "A experiência máxima.", price_label: "R$ 13,00/mês", price_cents: 1300, perks: ["Tudo do Eternal", "Cosméticos exclusivos Sunshine", "Molduras animadas especiais", "Bordas animadas especiais", "Fundos animados", "Banners animados", "1.000 Eternal Coins ao ativar a assinatura", "Distintivo Eternal Sunshine", "Cosméticos de raridade superior"] },
];
const collection: PremiumCosmetic[] = [
  ["coroa-aurora", "Coroa da Aurora", "frame", "#c6b6ff", "eternal", "epic"],
  ["voto-solar", "Voto Solar", "border", "#e9c988", "eternal_sunshine", "legendary"],
  ["jardim-celeste", "Jardim Celeste", "background", "linear-gradient(135deg,#273c54,#262132,#846b8c)", "eternal", "rare"],
  ["pacto-eclipse", "Pacto do Eclipse", "banner", "linear-gradient(135deg,#302530,#864a3c,#24202e)", "eternal_sunshine", "legendary"],
  ["monarca", "Monarca da Biblioteca Eterna", "title", "Monarca Eterno", "eternal", "epic"],
  ["aurora", "Aurora Eterna", "border", "#c6b6ff", "eternal", "epic"],
].map(([slug, name, kind, preview, requiredPlan, rarity], index) => ({
  id: `00000000-0000-4000-8000-00000000000${index + 1}`, slug: slug!, name: name!, kind: kind!, preview: preview!, rarity: rarity!,
  description: "Um detalhe para acompanhar sua jornada pela Eternal.", animation: "none", media_url: null,
  required_level: 1, required_plan: "free", active: true, coin_price: null, availability: "exclusive", event_slug: null,
  starts_at: null, ends_at: null, effect: kind === "border" ? { style: "orbit", intensity: 1 } : null,
  requiredPlan: requiredPlan as "eternal" | "eternal_sunshine", owned: index === 5,
}));
const initialHub: PremiumHub = {
  available: requestedState !== "unavailable", allowances, plan: requestedState === "free" ? "free" : requestedState === "full-presets" ? "eternal" : "eternal_sunshine",
  validUntil: requestedState === "free" ? null : "2099-01-13T03:00:00Z",
  subscription: { id: "10000000-0000-4000-8000-000000000001", provider: requestedState === "manual" ? "manual" : "asaas", status: "active", currentPeriodEnd: "2099-01-13T03:00:00Z", renewalCanceled: false },
  cycle: ["free", "manual"].includes(requestedState ?? "") ? null : { id: "20000000-0000-4000-8000-000000000001", plan: "eternal_sunshine", startsAt: "2026-12-13T03:00:00Z", endsAt: "2099-01-13T03:00:00Z", coins: 1000, coinsClaimed: requestedState === "claimed", coinsAlreadyGranted: 0, coinsToClaim: requestedState === "claimed" ? 0 : 1000, choices: 3, choicesUsed: requestedState === "claimed" ? 3 : 1, available: requestedState !== "expired" },
  balance: 1400, collection, history: [
    { id: "history-1", kind: "coins", name: "Eternal Coins do ciclo", amount: 1000, createdAt: "2026-12-13T16:00:00Z" },
    { id: "history-2", kind: "cosmetic", name: "Aurora Eterna", amount: null, createdAt: "2026-12-13T16:05:00Z" },
  ],
  loyalty: { paidMonths: 3, milestones: [1, 3, 6, 12].map((months, index) => ({ months, title: ["Desperto", "Ascendente", "Soberano", "Monarca Eterno"][index]!, earned: months <= 3, cosmeticId: `milestone-${months}` })) },
  preferences: { themeId: null, skinId: null }, presets: requestedState === "full-presets" ? [1,2,3].map(index => ({ id: `preset-${index}`, name: `Visual ${index}`, cosmeticIds: [collection[0]!.id], createdAt: "2026-12-13T16:00:00Z", updatedAt: "2026-12-13T16:00:00Z" })) : [],
};
function PlansPreview() {
  const [selection, setSelection] = useState("");
  return <><output data-testid="plan-choice" className="sr-only">{selection}</output><PlansExperience plans={plans} currentPlan="free" loading={requestedState === "loading"} error={requestedState === "error" ? "Os planos não carregaram" : null} premiumReady={requestedState !== "unavailable"} allowances={requestedState === "unavailable" ? null : allowances} onRetry={() => {}} onChoose={plan => setSelection(`${plan.id}:${plan.priceCents}`)} /></>;
}
function HallPreview() {
  const [draft,edit]=useState<number[]|null>(null);
  const [hub, setHub] = useState(initialHub);
  const [tab, setTab] = useState<ImmortalsTab>(params.get("tab") === "collection" ? "collection" : params.get("tab") === "style" ? "style" : params.get("tab") === "readings" ? "readings" : "salon");
  const [month, setMonth] = useState(currentReadingMonth);
  const [count, setCount] = useState(0);
  const [preference, setPreference] = useState("");
  const [notice, setNotice] = useState<{ kind: "success"; text: string } | null>(null);
  const savePreferences = (data: PreferenceInput) => { setPreference(`${data.themeId ?? "original"}:${data.skinId ?? "original"}`); setHub(value => ({ ...value, preferences: data })); };
  const report = summarizeReading(month, [
    { chapter_id: "chapter-1", manga_id: "work-1", read_on: `${currentReadingMonth()}-01` },
    { chapter_id: "chapter-1", manga_id: "work-1", read_on: `${currentReadingMonth()}-01` },
    { chapter_id: "chapter-2", manga_id: "work-1", read_on: `${currentReadingMonth()}-01` },
    { chapter_id: "chapter-3", manga_id: "work-2", read_on: `${currentReadingMonth()}-03` },
    { chapter_id: "chapter-4", manga_id: "work-1", read_on: `${shiftReadingMonth(currentReadingMonth(), -1)}-02` },
  ], [
    { id: "work-1", title: "A Biblioteca de Todos os Mundos", slug: "biblioteca", genres: ["Fantasia", "Aventura"] },
    { id: "work-2", title: "O Guardião da Aurora Eterna", slug: "guardiao", genres: ["Fantasia"] },
  ]);
  return <><output className="sr-only" data-testid="claim-count">{count}</output><output className="sr-only" data-testid="preference-choice">{preference}</output><ImmortalsHubView talents={hub.cycle?.available && <TalentBoard board={{budget:3, ranks:[0,0,0], progress:[1,1,1], paid:0, delta:0, day:"2026-12-15"}} draft={draft} edit={edit} busy={false} message="" submit={()=>{}}/>} hub={hub} loading={requestedState === "loading"} loadError={requestedState === "error"} retry={() => {}} tab={tab} onTab={setTab} notice={notice} dismissNotice={() => setNotice(null)} busy={false}
    onClaimCoins={() => { setCount(value => value + 1); setHub(value => ({ ...value, balance: value.balance + (value.cycle?.coinsToClaim ?? 0), cycle: value.cycle ? { ...value.cycle, coinsClaimed: true, coinsToClaim: 0 } : null })); }}
    onClaimCosmetic={async (_cycleId, cosmeticId) => { setCount(value => value + 1); setHub(value => ({ ...value, cycle: value.cycle ? { ...value.cycle, choicesUsed: value.cycle.choicesUsed + 1 } : null, collection: value.collection.map(item => item.id === cosmeticId ? { ...item, owned: true } : item) })); setNotice({ kind: "success", text: "Cosmético adicionado à sua coleção." }); return true; }}
    personalization={<PremiumPersonalizationView hub={hub} busy={false} onSavePreferences={savePreferences}
      onSavePreset={name => setHub(value => ({ ...value, presets: [...value.presets, { id: `saved-${value.presets.length}`, name, cosmeticIds: [collection[0]!.id], createdAt: "2026-12-13T16:00:00Z", updatedAt: "2026-12-13T16:00:00Z" }] }))}
      onApplyPreset={() => {}} onDeletePreset={id => setHub(value => ({ ...value, presets: value.presets.filter(preset => preset.id !== id) }))} />}
    readings={<PremiumReadingStatsView report={report} month={month} onMonth={setMonth} loading={false} error={false} retry={() => {}} />} /></>;
}
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const rootRoute = createRootRoute({ component: () => <PerformanceProvider><div className="eternal-app-shell flex min-h-screen w-full min-w-0"><DesktopSidebar username="tester" /><div className="min-w-0 flex-1"><Navbar profile={null} /><main className="min-h-screen min-w-0 pb-24 xl:pb-0"><Outlet /></main></div><MobileNav username="tester" /></div></PerformanceProvider> });
const pages = [
  createRoute({ getParentRoute: () => rootRoute, path: "/planos", component: PlansPreview }),
  createRoute({ getParentRoute: () => rootRoute, path: "/imortais", component: HallPreview }),
  createRoute({ getParentRoute: () => rootRoute, path: "/obra/$slug", component: () => <h1>Obra de teste</h1> }),
  ...["assinatura", "personalizar", "loja", "inicio", "explorar", "conquistas", "favoritos", "atualizacoes", "ranking", "faccoes", "historico", "me-surpreenda", "me", "atividade", "scans", "sequencia", "eventos", "hall-da-fama", "apoiar", "admin"].map(path => createRoute({ getParentRoute: () => rootRoute, path: `/${path}`, component: () => <h1>Página de teste</h1> })),
];
window.history.replaceState({}, "", params.get("page") === "plans" ? "/planos" : "/imortais");
const router = createRouter({ routeTree: rootRoute.addChildren(pages), context: {} });
createRoot(document.getElementById("root")!).render(<QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider>);
