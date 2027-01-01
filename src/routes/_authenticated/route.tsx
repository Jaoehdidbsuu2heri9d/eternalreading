const DivineWorld = lazy(() => import("@/components/divinity/World").then(m => ({default:m.DivineWorld})));
const AnomalyNotice = lazy(() => import("@/components/EternalAnomaly").then(m => ({default:m.AnomalyNotice})));
const Invitation = lazy(() => import("@/components/anniversary/Invitation").then(m => ({default:m.Invitation})));
import { lazy, Suspense } from "react";
import { googleState } from "@/lib/google-login";
import { authDeadline } from "@/lib/auth-request";
import { signal, useFaultSignals } from "@/lib/reader-health";
import { CatchBoundary, createFileRoute, Outlet, redirect, useRouterState } from "@tanstack/react-router";

import { useDomain } from "@/lib/media";
import { Footer } from "@/components/Footer";
import { ReaderSession } from "@/components/ReaderSession";
import { AchievementUnlockToast } from "@/components/AchievementUnlockToast";
import { MobileNav } from "@/components/MobileNav";
import { Navbar } from "@/components/Navbar";
import { DesktopSidebar } from "@/components/DesktopSidebar";
import { PremiumAppearanceProvider } from "@/components/premium/PremiumAppearanceProvider";
import { useProfile, useSession } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

/**
 * Área da comunidade: exige conta.
 * ssr: false porque a sessão fica no navegador.
 */
export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  beforeLoad: async ({ context }) => {
    const result = await authDeadline(supabase.auth.getUser()).catch(() => null);
    if (!result || (result.error && result.error.name !== "AuthSessionMissingError" &&
        ![400, 401, 403].includes(result.error.status ?? 0))) {
      throw redirect({ to: "/login", search: { acesso: "conexao" }, replace: true });
    }
    const { data, error } = result;
    if (error || !data.user) throw redirect({ to: "/login", search: { acesso: "sessao" }, replace: true });
    if (data.user.app_metadata["provider"] === "google") {
      const state = await googleState().catch(() => null);
      if (state === "invite") throw redirect({to:"/convite",search:{google:true},replace:true});
      if (state === "member") return { user: data.user };
      const created = state === "redeemed" && await authDeadline(supabase.rpc("ensure_profile", {})).catch(()=>null);
      if (!created || created.error) throw redirect({to:"/login",search:{acesso:"conexao"},replace:true});
      return {user:data.user};
    }
    // Garante que toda conta tenha perfil (contas antigas ou cadastros interrompidos).
    await context.queryClient.fetchQuery({
      queryKey: ["ensure-profile", data.user.id],
      staleTime: 300_000,
      retry: false,
      networkMode: "always",
      queryFn: async () => {
        const result = await authDeadline(supabase.rpc("ensure_profile", {}), 5000);
        if (result.error) throw result.error;
        return true;
      },
    }).catch(() => undefined);
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

const Launch = lazy(() => import("@/components/Launch"));
const Notice = lazy(() => import("@/components/cosmetics/AnniversaryNotice").then(m => ({ default: m.AnniversaryNotice })));

function AuthenticatedLayout() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useFaultSignals(pathname);
  // O leitor usa tela cheia, sem navegação em volta.
  const isReader = pathname.startsWith("/ler/");

  const domain = useDomain(isReader ? undefined : user?.id);
  return <PremiumAppearanceProvider>
    {user && !isReader && <Suspense fallback={null}><Notice key={user.id} userId={user.id} /></Suspense>}
    {isReader ? <ReaderSession key={user?.id} uid={user?.id ?? ""} profile={profile}><Outlet /></ReaderSession> : (

    <div data-domain={domain} className="eternal-app-shell flex min-h-screen min-h-[100dvh] w-full min-w-0 overflow-x-clip">
      <DesktopSidebar {...(profile ? { username: profile.username } : {})} />
      <div className="flex min-h-screen min-h-[100dvh] min-w-0 flex-1 flex-col">
        <Navbar profile={profile ?? null} />
        <main className="w-full min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] xl:pb-0">
          {user && (
            <CatchBoundary getResetKey={() => pathname} onCatch={() => signal("script")} errorComponent={() => null}>
              <Suspense fallback={null}><Launch key={user.id} uid={user.id} home={pathname === "/inicio"} /></Suspense>
            </CatchBoundary>
          )}
          {user && <Suspense fallback={null}><Invitation key={user.id} uid={user.id} path={pathname} /></Suspense>}
          {user && <Suspense fallback={null}><AnomalyNotice key={user.id} uid={user.id} hideAlert={pathname === "/rpg"} /></Suspense>}
          {user && <Suspense fallback={null}><DivineWorld key={user.id} uid={user.id} /></Suspense>}
          <Outlet />
        </main>
        <Footer />
      </div>
      <MobileNav {...(profile ? { username: profile.username } : {})} />
      <AchievementUnlockToast userId={user?.id} profile={profile} />
    </div>)}
  </PremiumAppearanceProvider>;
}
