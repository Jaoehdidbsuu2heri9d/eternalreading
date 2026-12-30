import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useSession } from "@/hooks/useAuth";
import { getPremiumAppearance } from "@/lib/premium.functions";

/** The global appearance layer only reads entitlement and preferences. */
export function usePremiumAppearanceQuery() {
  const { user } = useSession();
  const getAppearance = useServerFn(getPremiumAppearance);
  return useQuery({
    queryKey: ["premium-appearance", user?.id],
    queryFn: () => getAppearance(),
    enabled: !!user,
    staleTime: 30_000,
    refetchInterval: 180_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
