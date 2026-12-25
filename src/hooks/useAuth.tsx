import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { authDeadline } from "@/lib/auth-request";
import type { Profile } from "@/lib/types";

/** Sessão atual do usuário, mantida em sincronia com o Cloud. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { session, user: session?.user ?? null, loading };
}

/** Perfil público do usuário logado. */
export function useProfile(user: User | null) {
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    staleTime: 20_000,
    retry: 1,
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await authDeadline(
        supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle(),
        10_000,
      );
      if (error) throw error;
      return data as Profile | null;
    },
  });
}
