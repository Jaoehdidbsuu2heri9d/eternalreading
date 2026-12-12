import { useQuery } from "@tanstack/react-query";
import { eternalSupabase as supabase } from "@/lib/eternal-database";
import { signMediaUrls } from "@/lib/api";
import { radarSchema, radarMigrationMissing, type RadarSnapshot } from "@/lib/radar";

export const radarKey = (userId: string | undefined) => ["radar", userId] as const;

export async function fetchRadar(month: string, day: string | null, followed: boolean, unread: boolean, offset: number): Promise<RadarSnapshot> {
  const { data, error } = await supabase.rpc("radar_snapshot", {
    p_month: month, ...(day ? { p_day: day } : {}), p_followed: followed, p_unread: unread, p_offset: offset,
  });
  if (error) throw error;
  const result = radarSchema.parse(data);
  const covers = await signMediaUrls([...result.releases.map((row) => row.cover_url), ...result.trending.map((row) => row.cover_url)]);
  return {
    ...result,
    releases: result.releases.map((row, index) => ({ ...row, cover_url: covers[index] ?? row.cover_url })),
    trending: result.trending.map((row, index) => ({ ...row, cover_url: covers[result.releases.length + index] ?? row.cover_url })),
  };
}

export function useRadarWatch(userId: string, mangaId: string) {
  return useQuery({
    queryKey: ["radar-watch", userId, mangaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("radar_watch_preferences").select("enabled")
        .eq("user_id", userId).eq("manga_id", mangaId).maybeSingle();
      if (error) throw error;
      return data?.enabled ?? null;
    },
    retry: 1, staleTime: 60_000,
  });
}
export async function saveRadarWatch(userId: string, mangaId: string, enabled: boolean) {
  const { error } = await supabase.from("radar_watch_preferences").upsert({
    user_id: userId, manga_id: mangaId, enabled, updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,manga_id" });
  if (error) throw error;
}

// Existing inbox remains available before the migration or if radar sync fails.
let unavailable = false;
export async function syncRadarNotifications() {
  if (unavailable) return;
  const { error } = await supabase.rpc("radar_sync_notifications", {});
  if (error) {
    if (radarMigrationMissing(error)) unavailable = true;
    else console.warn("Não foi possível sincronizar avisos do Radar:", error.message);
  }
}
