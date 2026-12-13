import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useSession } from "@/hooks/useAuth";
import { getPremiumHub } from "@/lib/premium.functions";

/** One account-scoped cache shared by the hall and the appearance layer. */
export function usePremiumHub() {
  const { user } = useSession();
  const getHub = useServerFn(getPremiumHub);
  return useQuery({
    queryKey: ["premium-hub", user?.id],
    queryFn: () => getHub(),
    enabled: !!user,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
