import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { sharedRows } from "./cache/client";
import type { Overview, WorkStats } from "./home-v3";
import { fetchRadar } from "./radar-api";
import type { RadarRelease } from "./radar";

const db = supabase as SupabaseClient;
type Common = {
  works: Record<string, Omit<WorkStats, "next" | "fresh">>;
  trending: NonNullable<Overview["trending"]>;
};
type Overlay = Pick<Overview, "friends" | "sharing" | "crates"> & {
  progress: Record<string, Pick<WorkStats, "next" | "fresh">>;
};
let legacyUntil = 0;
let v5Until = 0;
async function social(request: AbortSignal) {
  if (Date.now() >= v5Until) {
    const result = await db.rpc("home_social_v6").abortSignal(request);
    if (!missing(result.error?.code)) return result;
    v5Until = Date.now() + 120000;
  }
  return db.rpc("home_reader_v5").abortSignal(request);
}
function missing(code?: string) {
  return code === "PGRST202" || code === "42883";
}

export async function homeOverview(request: AbortSignal): Promise<Overview> {
  if (Date.now() >= legacyUntil) {
    // Independent requests. The shared endpoint never receives the social result.
    const [privateRead, shared] = await Promise.all([
      social(request),
      sharedRows<Common>({ kind: "home" }, request),
    ]);
    if (!privateRead.error && privateRead.data) {
      const { progress = {}, ...personal } = privateRead.data as Overlay;
      let common = shared?.[0];
      if (!common) {
        const fallback = await db.rpc("home_public_v5").abortSignal(request);
        if (fallback.error) throw fallback.error;
        common = fallback.data as Common;
      }
      const works: Overview["works"] = {};
      for (const [id, work] of Object.entries(common.works)) {
        works[id] = { ...work, ...(progress[id] ?? { next: null, fresh: 0 }) };
      }
      return { ...personal, works, trending: common.trending };
    }
    if (!missing(privateRead.error?.code))
      throw privateRead.error ?? new Error("Sessão indisponível");
    legacyUntil = Date.now() + 120000;
  }
  const { data, error } = await db.rpc("home_overview").abortSignal(request);
  if (error) throw error;
  return data as Overview;
}

type Release = Pick<
  RadarRelease,
  "id" | "manga_id" | "title" | "slug" | "cover_url" | "number" | "published_at"
>;
export async function homeRadar(month: string, request: AbortSignal, hasOverview: boolean) {
  if (hasOverview) {
    const response = await db.rpc("home_following_v5").abortSignal(request);
    if (!response.error) return { releases: response.data as Release[], trending: [] };
    if (!missing(response.error.code)) throw response.error;
  }
  const radar = await fetchRadar(month, null, true, false, 0, request);
  return {
    trending: radar.trending,
    releases: radar.releases.filter((r) => r.followed && !r.scheduled && !r.is_read).slice(0, 4),
  };
}
