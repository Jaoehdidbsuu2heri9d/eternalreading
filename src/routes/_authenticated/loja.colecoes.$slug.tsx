import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/loja/colecoes/$slug")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Coleção de cosméticos — Eternal" }] }),
});
