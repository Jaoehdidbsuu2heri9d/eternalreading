import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const end = Date.parse("2027-01-08T00:00:00-03:00");
export const giftKey = (userId?: string) => ["clube-eterno-3", userId] as const;

export function useAnniversary(userId?: string) {
  const [expired, setExpired] = useState(() => Date.now() >= end);
  useEffect(() => {
    if (expired) return;
    let timer: number;
    const check = () => {
      const wait = end - Date.now();
      if (wait <= 0) setExpired(true);
      else timer = window.setTimeout(check, Math.min(wait, 2147483647));
    };
    check();
    return () => window.clearTimeout(timer);
  }, [expired]);
  const gate = useQuery({
    queryKey: giftKey(userId),
    enabled: !!userId && !expired,
    queryFn: async () => {
      const { data, error } = await (supabase as SupabaseClient).rpc("clube_eterno_3_available");
      if (error) throw error;
      return data === true;
    },
    retry: false,
    staleTime: 30000,
    refetchOnWindowFocus: "always",
  });
  return !!userId && !expired && !gate.isError && gate.data === true;
}
