import { ImmortalTalents } from "./ImmortalTalents";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useSession } from "@/hooks/useAuth";
import { usePremiumHub } from "@/hooks/usePremiumHub";
import { claimPremiumCoins, claimPremiumCosmetic } from "@/lib/premium.functions";
import { PremiumPersonalization } from "./PremiumPersonalization";
import { PremiumReadingStats } from "./PremiumReadingStats";
import { ImmortalsHubView, type ImmortalsTab, type HubNotice } from "./ImmortalsHubView";

export function ImmortalsHub() {
  const { user } = useSession();
  const hub = usePremiumHub();
  const queryClient = useQueryClient();
  const getCoins = useServerFn(claimPremiumCoins);
  const getCosmetic = useServerFn(claimPremiumCosmetic);
  const [tab, setTab] = useState<ImmortalsTab>("salon");
  const [notice, setNotice] = useState<HubNotice | null>(null);
  const refreshRewards = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["premium-hub", user?.id] }),
      queryClient.invalidateQueries({ queryKey: ["wallet", user?.id] }),
      queryClient.invalidateQueries({ queryKey: ["coin-history", user?.id] }),
      queryClient.invalidateQueries({ queryKey: ["cosmetics", user?.id] }),
    ]);
  };
  const coins = useMutation({
    mutationFn: (cycleId: string) => getCoins({ data: { cycleId } }),
    onSuccess: async () => { await refreshRewards(); setNotice({ kind: "success", text: "Resgate confirmado. Sua carteira está atualizada." }); },
    onError: (error: Error) => setNotice({ kind: "error", text: error.message || "Não foi possível resgatar as Coins. Tente novamente." }),
  });
  const cosmetic = useMutation({
    mutationFn: ({ cycleId, cosmeticId }: { cycleId: string; cosmeticId: string }) => getCosmetic({ data: { cycleId, cosmeticId } }),
    onSuccess: async () => { await refreshRewards(); setNotice({ kind: "success", text: "Cosmético adicionado à sua coleção. Você já pode equipá-lo em Personalizar." }); },
    onError: (error: Error) => setNotice({ kind: "error", text: error.message || "Não foi possível resgatar o cosmético. Tente novamente." }),
  });
  return <ImmortalsHubView hub={hub.data ?? null} loading={hub.isPending} loadError={hub.isError} retry={() => void hub.refetch()}
    tab={tab} onTab={setTab} notice={notice} dismissNotice={() => setNotice(null)} busy={coins.isPending || cosmetic.isPending}
    onClaimCoins={cycleId => { setNotice(null); coins.mutate(cycleId); }}
    onClaimCosmetic={async (cycleId, cosmeticId) => { setNotice(null); try { await cosmetic.mutateAsync({ cycleId, cosmeticId }); return true; } catch { return false; } }}
    talents={user && hub.data?.cycle?.available && hub.data.allowances[hub.data.cycle.plan].talents ?
      <ImmortalTalents key={hub.data.cycle.id} userId={user.id} cycleId={hub.data.cycle.id} refresh={refreshRewards} /> : null}
    personalization={<PremiumPersonalization />}
    readings={<PremiumReadingStats userId={user?.id} enabled={hub.data?.available === true && hub.data.plan !== "free"} />} />;
}
