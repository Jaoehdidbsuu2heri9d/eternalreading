import { createFileRoute } from "@tanstack/react-router";
import { useSession } from "@/hooks/useAuth";
import { PulseCenter } from "@/components/pulse/PulseCenter";
export const Route = createFileRoute("/_authenticated/pulse")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Eternal Pulse — Notícias e correio" }] }),
  component: PulsePage,
});
function PulsePage() {
  const { user } = useSession();
  return user ? <PulseCenter key={user.id} uid={user.id} /> : null;
}
