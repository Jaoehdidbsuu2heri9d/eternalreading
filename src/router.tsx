import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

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
