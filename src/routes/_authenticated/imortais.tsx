import { createFileRoute } from "@tanstack/react-router";
import { ImmortalsHub } from "@/components/premium/ImmortalsHub";

export const Route = createFileRoute("/_authenticated/imortais")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Salão dos Imortais — Eternal Reading" },
    { name: "description", content: "Sua jornada como apoiador da Eternal. Acompanhe seu ciclo, escolha cosméticos e personalize sua experiência." },
    { name: "robots", content: "noindex" },
  ] }),
  component: ImmortalsHub,
});
