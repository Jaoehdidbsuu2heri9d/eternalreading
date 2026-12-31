import { tagBuild } from "./silent-update";
import { useQuery } from "@tanstack/react-query";
import { eternalSupabase as supabase } from "@/lib/eternal-database";
import { signMediaUrls } from "@/lib/api";
import { radarSchema, radarMigrationMissing, type RadarSnapshot } from "@/lib/radar";

export const radarKey = (userId: string | undefined) => ["radar", userId] as const;

export async function fetchRadar(month: string, day: string | null, followed: boolean, unread: boolean, offset: number, signal?: AbortSignal): Promise<RadarSnapshot> {
  const query = supabase.rpc("radar_snapshot", {
    p_month: month, ...(day ? { p_day: day } : {}), p_followed: followed, p_unread: unread, p_offset: offset,
  });
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error) throw error;
  const result = radarSchema.parse(data);
  const covers = await signMediaUrls([...result.releases.map((row) => row.cover_url), ...result.trending.map((row) => row.cover_url)]);
  return {
    ...result,
    releases: result.releases.map((row, index) => ({ ...row, cover_url: covers[index] ?? row.cover_url })),
    trending: result.trending.map((row, index) => ({ ...row, cover_url: covers[result.releases.length + index] ?? row.cover_url })),
  };
}

// All bells on the shelf observe one query per account. Missing overrides follow favorite status.
export function useRadarWatch(userId: string, mangaId: string) {
  return useQuery({
    queryKey: ["radar-watch", userId],
    queryFn: async () => {
      const flags: Record<string, boolean> = {};
      const size = 500;
      for (let start = 0; ; start += size) {
        const { data, error } = await supabase.from("radar_watch_preferences").select("manga_id, enabled")
          .eq("user_id", userId).order("manga_id").range(start, start + size - 1);
        if (error) throw error;
        for (const row of data ?? []) flags[row.manga_id] = row.enabled;
        if (!data || data.length < size) return flags;
      }
    },
    select: (flags) => flags[mangaId] ?? null,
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
export async function syncRadarNotifications() {
  const request = supabase.rpc("radar_sync_notifications", {});
  tagBuild(request);
  const { error } = await request;
  if (error && !radarMigrationMissing(error)) throw error;
  return !error;
}
