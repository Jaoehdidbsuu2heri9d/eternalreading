import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { ProfileDetailsForm } from "@/components/ProfileDetailsForm";
import { PerformanceSettings } from "@/components/PerformanceSettings";
import { AvatarUploader } from "@/components/AvatarUploader";
import { PageHeader } from "@/components/PageHeader";
import { SecretDiscovery } from "@/components/SecretDiscovery";
import { useProfile, useSession } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Configurações — Eternal" },
      { name: "description", content: "Edite seu nome, biografia e foto de perfil na Eternal." },
      { property: "og:title", content: "Configurações — Eternal" },
      { property: "og:description", content: "Ajuste sua conta na Eternal." },
    ],
  }),
  component: SettingsPage,
});

/** Configurações do perfil do usuário. */
function SettingsPage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  // Preserva links antigos para a seção de foto.
  useEffect(() => {
    if (profile && window.location.hash === "#foto") {
      document.getElementById("foto")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [profile]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <PageHeader title="Configurações" subtitle={profile ? `@${profile.username}` : ""} />
      {profile && <AvatarUploader profile={profile} />}
      {profile && user && (
        <ProfileDetailsForm key={profile.id} profile={profile} userId={user.id} showAnimations />
      )}
      <PerformanceSettings />
      <p className="mt-4 break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">E-mail da conta: {user?.email} <SecretDiscovery kind="easter_egg" /></p>
    </div>
  );
}
