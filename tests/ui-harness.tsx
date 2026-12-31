import { AnomalyNotice } from "../src/components/EternalAnomaly";
import { ReadingRhythm } from "../src/components/ReadingRhythm";
import { ClassIdentities, ClassIdentity } from "../src/components/ClassIdentity";
import { AchievementUnlockToast } from "../src/components/AchievementUnlockToast";
import { EternalSystem } from "../src/components/EternalSystem";
import { useGuilds } from "../src/lib/guilds";
import { defaults as homeDefaults } from "../src/lib/home-v3";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRoute, createRoute, createRouter, Outlet, RouterProvider, useRouterState } from "@tanstack/react-router";
import { Navbar } from "../src/components/Navbar";
import { DesktopSidebar } from "../src/components/DesktopSidebar";
import { PerformanceProvider } from "../src/components/PerformanceProvider";
import { AdminControlCenter } from "../src/components/admin/AdminControlCenter";
import { AdminCache } from "../src/components/admin/AdminCache";
import { MobileNav } from "../src/components/MobileNav";
import { FactionHub, type FactionTab, type MembershipState } from "../src/components/FactionHub";
import { FactionHomeCard } from "../src/components/FactionHomeCard";
import { AwardsRibbon } from "../src/components/awards/AwardsEntry";
import { HomeScreen, type HomeScreenProps } from "../src/components/home/HomeScreen";
import { PixPaymentView, type PixViewState } from "../src/components/billing/PixPaymentView";
import type { Manga } from "../src/lib/types";
import type { LibraryWork } from "../src/lib/library";
import type { FactionWithStats, FactionMembership } from "../src/lib/faction-api";
import { Route as AchievementsRoute, type Achievement } from "../src/routes/_authenticated/conquistas";
import { Route as HallRoute, type Supporter, type SupporterLevel } from "../src/routes/_authenticated/hall-da-fama";
import "../src/styles.css";

const AchievementsPage = AchievementsRoute.options.component as React.ComponentType<{ previewData?: Achievement[] }>;
const HallDaFamaPage = HallRoute.options.component as React.ComponentType<{ previewData?: Supporter[]; previewLevels?: SupporterLevel[] }>;

const make = (id: string, name: string, progress: number, goal: number, rarity: string, secret = false): Achievement => ({
  id, name, description: secret ? "Algumas histórias só aparecem para quem procura." : "Conquista de teste para visualizar o layout.",
  unlock_text: "Nova conquista!", icon: "trophy", category: secret ? "secreta" : "leitura",
  rarity, xp_reward: secret ? 0 : 250, coin_reward: secret ? 0 : 100,
  title_reward: null, cosmetic_name: null, extra_reward: null, is_secret: secret, hint: secret ? "Observe os detalhes." : null,
  goal, progress, unlocked_at: progress >= goal && !secret ? new Date().toISOString() : null,
  featured: false, owners_pct: 12.5,
});
const preview: Achievement[] = [
  make("first", "Primeiro Capítulo", 1, 1, "comum"),
  make("curious", "Leitor Curioso", 8, 10, "incomum"),
  make("legend", "Lenda da Leitura", 400, 1000, "mitico"),
  make("secret", "Conquista Secreta", 0, 0, "secreto", true),
  make("marathon", "Maratonista", 20, 20, "epico"),
];

const hallLevels: SupporterLevel[] = [
  { id: "a", slug: "apoiador", name: "Apoiador", description: "Primeiros passos.", color: "#BFA382", icon: "heart", minimum_cents: 500, sort: 1, active: true },
  { id: "b", slug: "guardiao", name: "Guardião", description: "Apoio constante.", color: "#72B6D2", icon: "shield", minimum_cents: 5000, sort: 2, active: true },
  { id: "c", slug: "lendario", name: "Lendário", description: "Muito especial.", color: "#A997F5", icon: "star", minimum_cents: 20000, sort: 3, active: true },
  { id: "d", slug: "eterno", name: "Eterno", description: "Reconhecimento máximo.", color: "#E4B84C", icon: "crown", minimum_cents: 50000, sort: 4, active: true },
];
const hallPeople: Supporter[] = [
  {rank_position:1,user_id:"11111111-1111-4111-8111-111111111111",username:"amora",display_name:"Amora",avatar_url:null,avatar_path:null,level_slug:"eterno",level_name:"Eterno",level_color:"#E4B84C",level_icon:"crown",donation_count:3,recognition_source:"payment"},
  {rank_position:2,user_id:"22222222-2222-4222-8222-222222222222",username:"davi",display_name:"Davi",avatar_url:null,avatar_path:null,level_slug:"lendario",level_name:"Lendário",level_color:"#A997F5",level_icon:"star",donation_count:0,recognition_source:"manual"},
  {rank_position:3,user_id:"33333333-3333-4333-8333-333333333333",username:"luana",display_name:"Luana",avatar_url:null,avatar_path:null,level_slug:"guardiao",level_name:"Guardião",level_color:"#72B6D2",level_icon:"shield",donation_count:1,recognition_source:"payment"},
];

// Test-only fixtures. The actual application never receives these records.
const fixtureFactions: FactionWithStats[] = [
  ["ordem-da-chama", "Ordem da Chama", "Chama", "flame", "#f87171"],
  ["ordem-lunar", "Ordem Lunar", "Lunar", "moon", "#c4b5fd"],
  ["guardioes-do-portal", "Guardiões do Portal", "Portal", "portal", "#6ee7b7"],
  ["corvos-eternos", "Corvos Eternos", "Corvos", "raven", "#93c5fd"],
].map(([slug, name, short_name, emblem, accent_color], index) => ({
  slug: slug!, name: name!, short_name: short_name!, emblem: emblem!, accent_color: accent_color!,
  founder: "Fundador de teste", founder_title: "Fundador", motto: "Uma ordem de leitores.",
  description: "Descrição de teste.", lore: "Crônica completa de teste.", virtues: ["Leitura", "União"],
  gradient_class: "", sort_order: index + 1, active: true, memberCount: index + 1, points: 100 + index,
}));
const params = new URLSearchParams(window.location.search);
const initialMembership: FactionMembership | null = params.get("member") === "yes"
  ? { user_id: "fixture-reader", faction_slug: "ordem-lunar", joined_at: "2026-12-12T00:00:00Z", contribution_points: 120 }
  : null;
const fixtureClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
fixtureClient.setQueryData(["eternal-my-faction", "fixture-reader"], initialMembership);
fixtureClient.setQueryData(["eternal-factions-v2"], fixtureFactions);

function FactionPreview() {
  const guild = useGuilds("fixture-reader", params.has("designer"), () => {});
  const [membership, setMembership] = useState<FactionMembership | null>(initialMembership);
  const [tab, setTab] = useState<FactionTab>(initialMembership ? "base" : "orders");
  const [selected, setSelected] = useState<string | null>(null);
  const [joinCount, setJoinCount] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const state: MembershipState = params.get("membership") === "error" ? "error" : "ready";
  return <><output data-testid="join-count" className="sr-only">{joinCount}</output>
    <FactionHub {...(params.has("designer") ? { guild } : {})} factions={fixtureFactions} membership={membership} membershipState={state}
      loading={false} loadError={false} statsAvailable tab={tab} onTab={setTab} selectedSlug={selected}
      onSelect={slug => setSelected(previous => previous === slug ? null : slug)}
      roster={[]} rosterState="ready" retryRoster={() => {}} retry={() => {}}
      joining={false} joinError={null} resetJoinError={() => {}} joinedMessage={message}
      onJoin={async slug => {
        setJoinCount(count => count + 1);
        const next = { user_id: "fixture-reader", faction_slug: slug, joined_at: "2026-12-12T00:00:00Z", contribution_points: 0 };
        setMembership(next); fixtureClient.setQueryData(["eternal-my-faction", "fixture-reader"], next);
        setMessage("Bem-vindo à sua ordem!"); setTab("base");
      }}
      warContent={<section aria-label="Área de teste da guerra"><h2>{tab === "missions" ? "Quadro de missões" : tab === "season" ? "Placar da guerra" : "Recompensas de temporada"}</h2></section>} />
    </>;
}

// Home fixtures exercise the production presentation without authenticated data.
const homeManga = (id: string, title: string): Manga => ({
  id, slug: id, title, alt_title: null, synopsis: "Uma jornada em mundos desconhecidos, repleta de desafios e novas descobertas.", author: null, artist: null,
  cover_url: "/demo/cover-" + ((id.length % 6) + 1) + ".jpg", banner_url: null, type: "manhwa", status: "ongoing", featured: id === "featured", views: 42,
  updated_at: "2026-12-12T12:00:00Z", genres: [{id:"fantasy",slug:"fantasia",name:"Fantasia"}],
});
const homeFeature = homeManga("featured", "O Regressor e a Santa Cega");
const homeReading = homeManga("reading", "A Biblioteca de Todos os Mundos");
const homeSuggestion = homeManga("suggested", "Crônicas do Portal");
const homePlanned = homeManga("planned", "A Torre das Histórias");
const homeDiscovery = homeManga("discovery", "O Cavaleiro da Lua");
const homeRow: LibraryWork = { manga_id: homeReading.id, total_chapters: 10, completed_chapters: 3, favorite: true, last_read_at: "2026-12-12T12:00:00Z", last_progress: 45, last_chapter_number: 4, reading_status: "reading", rating: null };
function HomePreview() {
  const [layout,change]=useState(homeDefaults);
  const [favorites,save]=useState(new Set<string>());
  const empty = params.get("homeState") === "empty";
  const error = params.get("homeState") === "error";
  const loading = params.get("homeState") === "loading";
  const state = error ? "error" : loading ? "loading" : "ready";
  const retry = () => {};
  const collection = <T,>(items: T[]) => ({ items: empty || error || loading ? [] : items, state, retry } as const);
  const recommendationCount = Math.max(1, Math.min(4, Number(params.get("picks") ?? 1) || 1));
  const picks = [homeSuggestion, homeManga("suggested-two", "O Retorno do Guardião"), homeManga("suggested-three", "Cavaleiro do Reino Esquecido"), homeManga("suggested-four", "O Último Soberano da Torre Celestial")].slice(0, recommendationCount);
  const noSecondary = params.get("secondary") === "empty";
  const trendCount = Math.max(1, Math.min(3, Number(params.get("trends") ?? 1) || 1));
  const props: HomeScreenProps = {
    displayName: "Leitor de teste", hero: empty || error || loading ? undefined : homeFeature,
    heroLabel: "Destaque da equipe", heroReadable: empty || error || loading ? undefined : true, catalogState: state, retryCatalog: retry,
    resumes: collection([{ key: homeReading.id, manga: homeReading, row: homeRow, chapterNumber: 4, chapterProgress: 45, partial: true }]),
    latest: collection([{ id: "latest", manga: homeFeature, number: 12, publishedAt: "2026-12-12T12:00:00Z", direct: false }]),
    followed: collection([{ id: "followed", manga: homeReading, number: 5, publishedAt: "2026-12-12T12:00:00Z", direct: true }]),
    trends: collection([{ manga: homeSuggestion, metric: "12 leituras validadas em 7 dias" }, { manga: homeDiscovery, metric: "9 leituras validadas em 7 dias" }, { manga: homePlanned, metric: "5 leituras validadas em 7 dias" }].slice(0, trendCount)), trendTitle: "Em alta na semana",
    recommendations: collection(picks.map(manga => ({ manga, score: 5, reasons: ["Combina com Fantasia"], compatibility: null }))),
    planned: collection(noSecondary ? [] : [homePlanned]), discoveries: collection(noSecondary ? [] : [{ manga: homeDiscovery, score: 1, reasons: ["Uma história disponível"], compatibility: null }]),
    tasteGenres: empty || error || loading ? [] : ["Fantasia"],
    awards: <AwardsRibbon uid={undefined} />,
    journey: <FactionHomeCard userId="fixture-reader"/>,
  };
  if(params.has("v3")){
    props.tools={layout,change,last:homeReading,catalog:[homeFeature,homeReading,homeDiscovery,homeSuggestion],favorites,
      favorite:id=>save(favorites.has(id)?new Set():new Set([id])),busy:false,sharingBusy:false,share:()=>{},events:null,message:"",omit:[],
      overview:{friends:[],sharing:false,crates:0,works:{featured:{first:0,total:120,next:1,exclusive:false,art:null,trailer:null,score:null,gain:6,fresh:1,debut:"2026-01-01"}}}};
    if(params.has("rhythm") && props.tools.overview) {
      props.tools.overview.works["suggested"] = {...props.tools.overview.works["featured"]!, first:2};
      props.rhythm = <ReadingRhythm uid="fixture-reader" works={[homeFeature,homeSuggestion]} overview={props.tools.overview}/>;
    }
    if(layout.dismissed.length)props.resumes.items=[];
  }
  return <HomeScreen {...props}/>;
}

function FinalePreview() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return path.startsWith("/ler/") ? null : <AnomalyNotice uid="fixture-reader" hideAlert={path === "/rpg"} />;
}

function PixPreview() {
  const [state, setState] = useState<PixViewState>(params.get("pixState") === "error" ? "error" : params.get("pixState") === "expired" ? "expired" : "awaiting");
  return <div className="mx-auto my-4 w-full max-w-md min-w-0 rounded-xl border border-border bg-card p-4"><h1 className="mb-4 text-xl font-bold">Pagar com Pix</h1><PixPaymentView charge={{paymentId:"pay_fixture",amountCents:500,dueDate:"2026-12-13",expiresAt:"2099-12-31T23:59:59Z",encodedImage:"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+Xl1sAAAAASUVORK5CYII=",payload:"000201TEST_ONLY_NOT_A_PAYABLE_PIX_CODE"}} state={state} busy={false} error={state==="error"?"Falha de teste":null} onRefresh={()=>setState("awaiting")} onCheck={()=>setState("confirmed")} onClose={()=>setState("closed")}/></div>;
}
const rootRoute = createRootRoute({ component: () => (
  <PerformanceProvider><div className="eternal-app-shell flex min-h-screen w-full min-w-0 overflow-x-clip"><DesktopSidebar username="tester" /><div className="min-w-0 flex-1"><Navbar profile={null} /><main className="min-h-screen min-w-0 pb-24 xl:pb-0">{params.has("finale") && <FinalePreview />}<Outlet /></main></div><MobileNav username="tester" /></div></PerformanceProvider>
)});
const adminPreviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  validateSearch: (s: Record<string,unknown>) => ({
    area: typeof s.area === "string" ? s.area : undefined,
    view: typeof s.view === "string" ? s.view : undefined,
  }),
  component: () => {
    const { area, view } = adminPreviewRoute.useSearch();
    return (
      <AdminControlCenter area={area ?? "visao-geral"} view={view ?? "dashboard"}>
        {area === "sistema" && view === "desempenho-cache" && <AdminCache />}
        <p role="status">
          Painel administrativo de teste · {area ?? "visao-geral"} · {view ?? "dashboard"}
        </p>
      </AdminControlCenter>
    );
  },
});
const pages = [adminPreviewRoute,
  createRoute({ getParentRoute: () => rootRoute, path: "/rpg", component: () => <h1>Eternal RPG</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/conquistas", component: () => <AchievementsPage previewData={preview} /> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/hall-da-fama", component: () => <HallDaFamaPage previewData={hallPeople} previewLevels={hallLevels} /> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/apoiar", component: () => <h1>Minhas contribuições</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/awards", component: () => <h1>The Eternal Awards</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/inicio", component: HomePreview }),
  createRoute({ getParentRoute: () => rootRoute, path: "/assinatura", component: PixPreview }),
  createRoute({ getParentRoute: () => rootRoute, path: "/explorar", component: () => <h1>Explorar</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/favoritos", component: () => <h1>Favoritos</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/atualizacoes", component: () => <h1>Atualizações</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/ranking", component: () => <h1>Ranking</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/faccoes", component: FactionPreview }),
  createRoute({ getParentRoute: () => rootRoute, path: "/historico", component: () => <h1>Histórico</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/me-surpreenda", component: () => <h1>Me surpreenda</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/me", component: () => <h1>Meu perfil</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/obra/$slug", component: () => <h1>Obra</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/ler/$obra/$capitulo", component: () => <h1>Leitura</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/atividade", component: () => <h1>Atividade</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/scans", component: () => <h1>Scans</h1> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/perfil/$username", component: () => <h1>Perfil</h1> }),
];
const page = new URLSearchParams(window.location.search).get("page");
window.history.replaceState({}, "", page === "hall" ? "/hall-da-fama" : page === "admin" ? "/admin" : page === "factions" ? "/faccoes" : page === "home" ? "/inicio" : page === "pix" ? "/assinatura" : "/conquistas");
const router = createRouter({ routeTree: rootRoute.addChildren(pages), context: {} });
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={fixtureClient}>
    {page === "mastery" ? <ClassIdentities ids={["fixture-reader"]}><EternalSystem userId="fixture-reader" total={9}/><div className="relative m-6 size-28"><ClassIdentity id="fixture-reader" place="aura"/></div>{(["profile","ranking","comment"] as const).map(place=><div key={place}><ClassIdentity id="fixture-reader" place={place}/></div>)}</ClassIdentities> : page === "system" ? <><AchievementUnlockToast userId="fixture-reader" /><EternalSystem userId="fixture-reader" total={9} /></> : <RouterProvider router={router} />}
  </QueryClientProvider>,
);
