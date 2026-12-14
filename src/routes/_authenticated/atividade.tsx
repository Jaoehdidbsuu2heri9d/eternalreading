import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/atividade")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/inicio" });
  },
});
