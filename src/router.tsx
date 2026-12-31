import { getSharedRead } from "@/lib/cache/cache.functions";
import { bindReadClient } from "@/lib/cache/client";
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();
  bindReadClient(queryClient, getSharedRead);
  // Drop unused signed chapter lists and stale boards after navigation.
  queryClient.setQueryDefaults(["pages"], { gcTime: 90_000 });
  queryClient.setQueryDefaults(["rupture-board"], { gcTime: 60_000 });

  // Release page-specific batches once the reader leaves long lists.
  for (const prefix of ["era-reactions", "era-social", "era-covers", "epoch"]) {
    queryClient.setQueryDefaults([prefix], { gcTime: 60_000 });
  }

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPendingComponent: function PagePending() {
      return (
        <div
          role="status"
          className="flex min-h-[45dvh] items-center justify-center gap-3 bg-background text-foreground"
        >
          <span
            aria-hidden
            className="size-5 rounded-full border-2 border-primary border-t-transparent motion-safe:animate-spin"
          />
          Carregando página…
        </div>
      );
    },
    defaultPendingMs: 350,
    defaultPendingMinMs: 150,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
