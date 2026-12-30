import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useScheduledEventTheme } from "@/hooks/useGlobalEventTheme";

const eventProgress = z.object({
  eventId: z.string().uuid(),
  crateId: z.string().uuid(),
  endsAt: z.string().nullable(),
  chapters: z.number().int().nonnegative(),
  lastChapter: z.string().uuid().nullable(),
  steps: z.array(z.number().int().positive()).min(1),
});

// The server decides which campaign earned progress. Keep the ordinary vault
// usable when the optional event migration has not yet been installed.
export function useEventChest(userId: string) {
  const { data: theme } = useScheduledEventTheme(false);
  const { data } = useQuery({
    queryKey: ["event-chest", userId, theme?.id],
    enabled: !!theme && !!userId,
    staleTime: 30_000,
    refetchInterval: (query) => {
      const end = query.state.data?.endsAt;
      const remaining = end ? Date.parse(end) - Date.now() : 0;
      return remaining > 0 ? Math.min(60_000, remaining + 250) : 60_000;
    },
    retry: 1,
    queryFn: async () => {
      const { data, error } = await (supabase as SupabaseClient).rpc("get_event_chest");
      if (error?.code === "PGRST202") return null;
      if (error) throw error;
      return eventProgress.nullable().parse(data);
    },
  });
  if (!data || !theme || data.eventId !== theme.id) return null;
  return { ...data, name: theme.name, kind: theme.event_type };
}
