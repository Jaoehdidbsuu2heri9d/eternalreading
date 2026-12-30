import { DivineWorld } from "../src/components/divinity/World";
import { Route as MissionRoute } from "../src/routes/_authenticated/conquistas";
import { EditorialGuilds } from "../src/components/admin/PublicationDesk";
import { AdminWorks } from "../src/components/admin/AdminWorks";
import { AdminChapterQueue } from "../src/components/admin/AdminChapterQueue";
import { Life } from "../src/routes/_authenticated/vida";
import { Nights } from "../src/components/life/Nights";
function NightTest(){const [panel,setPanel]=React.useState<HTMLDivElement|null>(null);return <div className="domain-reader"><Nights panel={panel}/><main><div ref={setPanel}/></main></div>}
import { NotificationBell } from "../src/components/NotificationBell";
import { AdminAnomaly } from "../src/components/admin/AdminAnomaly";
import { AdminPulse } from "../src/components/admin/AdminPulse";
import { PulseCenter } from "../src/components/pulse/PulseCenter";
import { Route as FriendsRoute } from "../src/routes/_authenticated/amigos";
import Launch from "../src/components/Launch";
import {BulkChapterPublisher} from "../src/components/admin/BulkChapterPublisher";
import { Route as EraRoute } from "../src/routes/_authenticated/atividade";
import { Route as RpgRoute } from "../src/routes/_authenticated/rpg";
import { Operations } from "../src/components/admin/Operations";
import { Comments } from "../src/components/social/Comments";
import { Route as RankingRoute } from "../src/routes/_authenticated/ranking";
import React, { type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { PerformanceProvider } from "../src/components/PerformanceProvider";
import { DesktopSidebar } from "../src/components/DesktopSidebar";
import { MobileNav } from "../src/components/MobileNav";
import { Navbar } from "../src/components/Navbar";
import { supabase } from "../src/integrations/supabase/client";
import { Route as ShopRoute } from "../src/routes/_authenticated/loja";
import { Route as CollectionRoute } from "../src/routes/_authenticated/loja.colecoes.$slug";
import { Route as FramesRoute } from "../src/routes/_authenticated/loja_.molduras";
import { Route as CustomizeRoute } from "../src/routes/_authenticated/personalizar";
import { Route as ProfileRoute } from "../src/routes/_authenticated/perfil.$username";
import { Route as AwardRoute } from "../src/routes/_authenticated/awards";
import { Route as WorkRoute } from "../src/routes/_authenticated/obra.$slug";
import "../src/styles.css";

// Test-only session; Playwright intercepts every database request. Nothing here is
// imported by the application and no real credentials are read or written.
const user = { id: "20000000-0000-4000-8000-000000000001", aud: "authenticated", email: "preview@example.test", created_at: "2026-01-01T00:00:00Z", app_metadata: {}, user_metadata: {} };
supabase.auth.getSession = async () => ({ data: { session: { user, access_token: "test-only", refresh_token: "test-only", expires_in: 3600, token_type: "bearer" } }, error: null });
supabase.auth.onAuthStateChange = () => ({ data: { subscription: { id: "test-only", callback: () => {}, unsubscribe: () => {} } } });

const params = new URLSearchParams(window.location.search);
const Frames = FramesRoute.options.component as ComponentType;
const Customize = CustomizeRoute.options.component as ComponentType;
const Profile = ProfileRoute.options.component as ComponentType;
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity, refetchOnWindowFocus: false }, mutations: { retry: false } } });
const rootRoute = createRootRoute({ component: () => <PerformanceProvider><div className="eternal-app-shell flex min-h-screen w-full min-w-0"><DesktopSidebar username="tester" /><div className="min-w-0 flex-1"><Navbar profile={null} /><main className="min-h-screen min-w-0 pb-24 xl:pb-0">{params.has("invasion") && <DivineWorld uid={user.id}/>}<Outlet /></main></div><MobileNav username="tester" /></div></PerformanceProvider> });
const authenticated = createRoute({getParentRoute: () => rootRoute, id: "_authenticated", component: Outlet});
const shop = ShopRoute.update({getParentRoute: () => authenticated, id: "/loja", path: "/loja"});
const collection = CollectionRoute.update({getParentRoute: () => shop, id: "/colecoes/$slug", path: "/colecoes/$slug"});
const pages = [
  createRoute({getParentRoute:()=>rootRoute,path:"/vida",component:()=> <Life uid={user.id}/>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/night",component:NightTest}),
  createRoute({getParentRoute:()=>rootRoute,path:"/notices",component:()=> <NotificationBell userId={user.id}/>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/pulse",component:()=> <PulseCenter uid={user.id}/>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/anomaly-admin",component:()=> <div className="p-4"><AdminAnomaly/></div>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/pulse-admin",component:()=> <AdminPulse/>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/launch",component:()=> <Launch uid={user.id} home/>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/editorial",component:()=> <div className="p-3"><EditorialGuilds/></div>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/works",component:()=> <div className="p-3"><AdminWorks/></div>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/queue",component:()=> <div className="p-3"><AdminChapterQueue/></div>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/schedule",component:()=> <BulkChapterPublisher work={{id:"20000000-0000-4000-8000-000000000001",title:"Obra",scan_id:null}} onDone={()=>{}} onBusyChange={()=>{}}/>}),
  createRoute({getParentRoute:()=>rootRoute,path:"/atividade",component:EraRoute.options.component as ComponentType}),
  createRoute({getParentRoute:()=>rootRoute,path:"/rpg",component:RpgRoute.options.component as ComponentType}),
  createRoute({getParentRoute:()=>rootRoute,path:"/operations",component:()=> <Operations alerts={false}/>}),
  createRoute({ getParentRoute: () => rootRoute, path: "/ranking", component: RankingRoute.options.component as ComponentType }),
  createRoute({ getParentRoute: () => rootRoute, path: "/comments", component: () => <Comments mangaId="work" chapterId={null} me={user.id}/> }),
  createRoute({ getParentRoute: () => rootRoute, path: "/awards", component: AwardRoute.options.component as ComponentType }),
  createRoute({ getParentRoute: () => rootRoute, path: "/obra/$slug", component: WorkRoute.options.component as ComponentType }),
  createRoute({ getParentRoute: () => rootRoute, path: "/ler/$obra/$capitulo", component: () => <h1>Leitor</h1> }),
  authenticated.addChildren([shop.addChildren([collection]),FriendsRoute.update({getParentRoute:()=>authenticated,id:"/amigos",path:"/amigos"})]),
  createRoute({ getParentRoute: () => rootRoute, path: "/loja/molduras", component: Frames }),
  createRoute({ getParentRoute: () => rootRoute, path: "/personalizar", component: Customize }),
  createRoute({ getParentRoute: () => rootRoute, path: "/perfil/$username", component: Profile }),
  createRoute({ getParentRoute: () => rootRoute, path: "/conquistas", component: MissionRoute.options.component as ComponentType }),
  ...["planos", "imortais", "assinatura", "inicio", "explorar", "favoritos", "atualizacoes", "faccoes", "historico", "me-surpreenda", "me", "scans", "sequencia", "eventos", "hall-da-fama", "apoiar", "admin"].map(path => createRoute({ getParentRoute: () => rootRoute, path: `/${path}`, component: () => <h1>Página de teste</h1> })),
];
const paths: Record<string, string> = {
  life: "/vida",night:"/night",
  notices: "/notices",
  pulse: "/pulse",
  editor: "/pulse-admin",
  anomaly: "/anomaly-admin",
  connect: "/amigos",
  launch: "/launch",
  era: "/atividade",
  rpg: "/rpg",
  operations: "/operations",
  editorial: "/editorial", works: "/works", queue: "/queue",
  schedule: "/schedule",
  ranking: "/ranking",
  comments: "/comments",
  awards: "/awards",
  work: "/obra/regressor",
  frames: "/loja/molduras",
  profile: "/perfil/leitora_teste",
  inventory: "/personalizar",
};
window.history.replaceState({}, "", paths[params.get("page") ?? ""] ?? "/loja");
const router = createRouter({ routeTree: rootRoute.addChildren(pages), context: {} });
createRoot(document.getElementById("root")!).render(<QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider>);
