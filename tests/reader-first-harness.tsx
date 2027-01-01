import { watchUpdates } from "../src/lib/silent-update";
import { createRoot } from "react-dom/client";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PerformanceProvider } from "../src/components/PerformanceProvider";
import { AnomalyNotice } from "../src/components/EternalAnomaly";
import { ReaderSession } from "../src/components/ReaderSession";
import { supabase } from "../src/integrations/supabase/client";
import { Route as Reader } from "../src/routes/_authenticated/ler.$obra.$capitulo";
import { Route as Home } from "../src/routes/_authenticated/inicio";
import { Route as Library } from "../src/routes/_authenticated/favoritos";
import { Route as History } from "../src/routes/_authenticated/historico";
import { Route as Releases } from "../src/routes/_authenticated/atualizacoes";
import "../src/styles.css";

// Test-only session; Playwright intercepts every database request. Nothing here is
// imported by the application and no real credentials are read or written.
const user = {
  id: "20000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  email: "preview@example.test",
  created_at: "2026-01-01T00:00:00Z",
  app_metadata: {},
  user_metadata: {},
};
supabase.auth.getSession = async () => ({
  data: {
    session: {
      user,
      access_token: "test-only",
      refresh_token: "test-only",
      expires_in: 3600,
      token_type: "bearer",
    },
  },
  error: null,
});
supabase.auth.onAuthStateChange = () => ({
  data: { subscription: { id: "test-only", callback: () => {}, unsubscribe: () => {} } },
});

const params = new URLSearchParams(window.location.search);
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
const root = createRootRoute({
  component: () => (
    <PerformanceProvider>
      <Outlet />
    </PerformanceProvider>
  ),
});
const authenticated = createRoute({
  getParentRoute: () => root,
  id: "_authenticated",
  component: () =>
    location.pathname.startsWith("/ler/") ? (
      <ReaderSession uid={user.id} profile={null}>
        <Outlet />
      </ReaderSession>
    ) : (
      <>
        <Outlet />
        <AnomalyNotice uid={user.id} />
      </>
    ),
});
const routes = [
  Home.update({ getParentRoute: () => authenticated, id: "/inicio", path: "/inicio" }),
  Reader.update({
    getParentRoute: () => authenticated,
    id: "/ler/$obra/$capitulo",
    path: "/ler/$obra/$capitulo",
  }),
  History.update({ getParentRoute: () => authenticated, id: "/historico", path: "/historico" }),
  Library.update({ getParentRoute: () => authenticated, id: "/favoritos", path: "/favoritos" }),
  Releases.update({
    getParentRoute: () => authenticated,
    id: "/atualizacoes",
    path: "/atualizacoes",
  }),
  createRoute({
    getParentRoute: () => authenticated,
    path: "/obra/$slug",
    component: () => <h1>Obra</h1>,
  }),
];
window.history.replaceState({}, "", params.get("path") || "/ler/ceu/1");
const router = createRouter({
  routeTree: root.addChildren([authenticated.addChildren(routes)]),
  context: {},
});
if (params.has("live")) {
  const updates = watchUpdates(100, () => router.state.status !== "idle" || client.isMutating() > 0);
  router.subscribe("onBeforeNavigate", updates.cancel);
  router.subscribe("onResolved", (event) => {
    if (event.pathChanged) updates.navigated();
  });
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <RouterProvider router={router} />
  </QueryClientProvider>,
);
