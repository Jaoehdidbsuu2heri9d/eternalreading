import {recordNavigation} from "@/lib/navigation-samples";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  type ErrorComponentProps,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteLegalFooter } from "@/components/SiteLegalFooter";
import { GlobalEventTheme } from "@/components/GlobalEventTheme";
import { maintenanceMessage, maintenancePath } from "@/lib/maintenance";
import { runningBuild, watchUpdates } from "@/lib/silent-update";
import { PwaProvider } from "@/components/PwaProvider";
import { PerformanceProvider } from "@/components/PerformanceProvider";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Confira o endereço ou volte para o início.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    let start: number | undefined, frame = 0;
    const cancel = () => { start = undefined; cancelAnimationFrame(frame); };
    const before = router.subscribe("onBeforeNavigate", () => {
      cancel();
      if (!document.hidden) start = performance.now();
    });
    const after = router.subscribe("onResolved", event => {
      const since = start;
      start = undefined;
      if (!event.pathChanged || since === undefined || document.hidden) return;
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => recordNavigation(event.toLocation.pathname, performance.now() - since));
      });
    });
    document.addEventListener("visibilitychange", cancel);
    return () => { cancel(); before(); after(); document.removeEventListener("visibilitychange", cancel); };
  }, [router]);
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    void import("@/lib/reader-health").then(({ signal }) => signal("script")).catch(() => {});
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Não foi possível abrir a página
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Confira sua conexão. Se o app foi atualizado, recarregue a página.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar novamente
          </button>
          {router.state.location.pathname.startsWith("/perfil/") && (
            <button type="button" className="min-h-11 px-3 text-sm underline" onClick={() => {
              try { localStorage.setItem("eternal-profile-light", "1"); }
              catch { window.location.assign("/inicio"); return; }
              window.location.reload();
            }}>Abrir perfil leve</button>
          )}
          <button type="button" onClick={() => window.location.reload()} className="min-h-11 px-3 text-sm underline">
            Recarregar
          </button>
          <a
            href="/inicio"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#100e17" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Eternal" },
      { title: "Eternal — Leitura e comunidade de manhwas" },
      { name: "description", content: "Comunidade fechada para ler manhwas de scans parceiras." },
            { property: "og:title", content: "Eternal" },
      { property: "og:description", content: "Comunidade fechada para ler manhwas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/pwa/apple-touch-icon.png", sizes: "180x180" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD || paused) return;
    let last = 0;
    const controller = new AbortController();
    function check() {
      if (document.hidden || !navigator.onLine || Date.now() - last < 15000) return;
      last = Date.now();
      void fetch(maintenancePath, {
        method: "HEAD",
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal,
      })
        .then((res) => {
          if (res.status === 204 && res.headers.get("x-eternal-maintenance") === "on")
            setPaused(true);
        })
        .catch(() => {
          /* A network failure is not a maintenance signal. */
        });
    }
    check();
    const timer = window.setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [paused]);

  // Unmounting runs the reader's existing checkpoint cleanup without reloading the tab.
  if (paused)
    return (
      <main className="grid min-h-svh place-items-center bg-background p-6 text-foreground">
        <section role="status" className="max-w-md space-y-5">
          <strong className="tracking-widest text-primary">✦ ETERNAL READING</strong>
          <h1 className="text-3xl font-bold">Estamos em manutenção</h1>
          <p className="leading-relaxed text-muted-foreground">{maintenanceMessage}</p>
          <a
            href="/inicio"
            className="inline-block rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground"
          >
            Tentar novamente
          </a>
        </section>
      </main>
    );
  return <ActiveApp />;
}

function ActiveApp() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    if (!import.meta.env.PROD || window.top !== window.self) return;
    const updates = watchUpdates(runningBuild, () =>
      router.state.status !== "idle" || queryClient.isMutating() > 0
    );
    const before = router.subscribe("onBeforeNavigate", updates.cancel);
    const after = router.subscribe("onResolved", (event) => {
      if (event.pathChanged) updates.navigated();
    });
    return () => {
      before();
      after();
      updates.dispose();
    };
  }, [router, queryClient]);

  useEffect(() => {
    function wake() {
      try {
        if (
          !document.hidden &&
          navigator.onLine &&
          Object.keys(localStorage).some((k) => k.startsWith("eternal:upload:"))
        )
          void import("@/lib/chapter-background").then((m) => m.wakeUploads()).catch(() => {});
      } catch {
        /* storage disabled */
      }
    }
    const timer = setTimeout(wake, 1500);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    window.addEventListener("pageshow", wake);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      window.removeEventListener("pageshow", wake);
    };
  }, []);
  return <QueryClientProvider client={queryClient}><PerformanceProvider><GlobalEventTheme><PwaProvider><Outlet /><SiteLegalFooter /></PwaProvider></GlobalEventTheme></PerformanceProvider></QueryClientProvider>;
}
