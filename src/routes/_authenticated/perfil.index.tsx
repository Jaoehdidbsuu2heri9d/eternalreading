import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useProfile } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/perfil/")({
  staticData: { sitemap: false },
  component: MyProfile,
});

// A tap can arrive before the layout has resolved the signed-in reader's username.
function MyProfile() {
  const { user } = Route.useRouteContext();
  const profile = useProfile(user);
  const username = profile.data?.username;
  if (username) return <Navigate to="/perfil/$username" params={{ username }} replace />;
  if (profile.isFetching)
    return (
      <p className="p-6" role="status">
        Abrindo seu perfil…
      </p>
    );
  return (
    <section className="p-6" role="alert">
      <p>{profile.isPaused ? "Você está sem conexão." : "Não foi possível abrir seu perfil."}</p>
      <button
        className="mt-3 min-h-11 rounded-xl bg-primary px-4 text-primary-foreground"
        onClick={() => void profile.refetch()}
      >
        Tentar novamente
      </button>
    </section>
  );
}
