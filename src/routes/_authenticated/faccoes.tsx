import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FactionHub, type FactionTab } from "@/components/FactionHub";
import { FactionWarBoard } from "@/components/FactionWarBoard";
import { useMyFaction, useFactionDirectory, type FactionTopMember } from "@/lib/faction-api";
import { useSession } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/faccoes")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Facções — Eternal Reading" },
      {
        name: "description",
        content: "Conheça as quatro ordens da Eternal, escolha seu estandarte e construa a história da sua facção.",
      },
      { property: "og:title", content: "Facções — Eternal Reading" },
      { property: "og:description", content: "Quatro ordens. Um só universo." },
    ],
  }),
  component: FactionsPage,
});


function FactionsPage() {
  const { user } = useSession();
  return <FactionCenter key={user?.id ?? "loading"} userId={user?.id} />;
}
function FactionCenter({ userId }: { userId: string | undefined }) {
  const queryClient = useQueryClient();
  const [view, setView] = useState<FactionTab | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const factionsQuery = useFactionDirectory(!!userId);
  const myMembershipQuery = useMyFaction(userId);
  const overviewQuery = useQuery({
    queryKey: ["eternal-faction-overview"], enabled: !!userId,
    queryFn: async () => { const { data, error } = await supabase.rpc("faction_roster_overview"); if (error) throw error; return data ?? []; },
    staleTime: 30_000,
  });
  const myMembership = myMembershipQuery.data ?? null;
  const tab = view ?? (myMembership ? "base" : "orders");
  const activeSlug = tab === "base" ? myMembership?.faction_slug : tab === "orders" ? selectedSlug : null;
  const topMembersQuery = useQuery({
    queryKey: ["eternal-faction-top-members", activeSlug], enabled: !!userId && !!activeSlug,
    queryFn: async () => { const { data, error } = await supabase.rpc("faction_top_members", { p_faction_slug: activeSlug!, p_limit: 8 }); if (error) throw error; return (data ?? []) as FactionTopMember[]; },
    staleTime: 30_000,
  });
  const joinMutation = useMutation({
    mutationFn: async (slug: string) => {
      if (!userId || !myMembershipQuery.isSuccess || myMembershipQuery.isFetching || myMembershipQuery.data) throw new Error("Confirme sua filiação antes de escolher uma ordem.");
      const { data, error } = await supabase.rpc("choose_faction", { p_faction_slug: slug });
      if (error) throw error;
      if (!data) throw new Error("Sua facção já foi escolhida. Atualize sua filiação.");
      return slug;
    },
    onSuccess: async (slug) => {
      setSelectedSlug(slug);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["eternal-faction-overview"] }),
        queryClient.invalidateQueries({ queryKey: ["eternal-my-faction", userId] }),
        queryClient.invalidateQueries({ queryKey: ["eternal-faction-top-members"] }),
        queryClient.invalidateQueries({ queryKey: ["faction-mission-dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["faction-my-season-rank"] }),
        queryClient.invalidateQueries({ queryKey: ["faction-season-scores"] }),
        queryClient.invalidateQueries({ queryKey: ["faction-season-members-counts"] }),
        queryClient.invalidateQueries({ queryKey: ["profile-faction", userId] }),
        queryClient.invalidateQueries({ queryKey: ["dragon-faction-theme", userId] }),
      ]);
      setView("base");
    },
  });
  const factions = (factionsQuery.data ?? []).map(faction => {
    const stats = overviewQuery.data?.find(row => row.faction_slug === faction.slug);
    return { ...faction, memberCount: stats?.member_count ?? 0, points: stats?.total_points ?? 0 };
  });
  return <FactionHub factions={factions} membership={myMembership}
    membershipState={myMembershipQuery.isError ? "error" : myMembershipQuery.isSuccess && !myMembershipQuery.isFetching ? "ready" : "loading"}
    loading={factionsQuery.isPending} loadError={factionsQuery.isError && !factionsQuery.data} statsAvailable={overviewQuery.isSuccess}
    tab={tab} onTab={setView} selectedSlug={selectedSlug} onSelect={slug => setSelectedSlug(previous => previous === slug ? null : slug)}
    roster={topMembersQuery.data ?? []} rosterState={topMembersQuery.isError ? "error" : topMembersQuery.isSuccess ? "ready" : "loading"} retryRoster={() => void topMembersQuery.refetch()}
    retry={() => { if (userId) { void factionsQuery.refetch(); void overviewQuery.refetch(); void myMembershipQuery.refetch(); } }}
    joining={joinMutation.isPending} joinError={joinMutation.isError ? joinMutation.error instanceof Error ? joinMutation.error.message : "Não foi possível entrar. Tente novamente." : null}
    resetJoinError={() => joinMutation.reset()} onJoin={slug => joinMutation.mutateAsync(slug)}
    joinedMessage={joinMutation.isSuccess ? "Bem-vindo à " + (factions.find(f => f.slug === joinMutation.data)?.name ?? "sua nova ordem") + "!" : null}
    warContent={tab === "missions" || tab === "season" || tab === "rewards" ? <FactionWarBoard view={tab} membershipSlug={myMembership?.faction_slug ?? null} /> : null} />;
}
