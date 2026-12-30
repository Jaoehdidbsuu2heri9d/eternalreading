import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { brazilDay, previousDay, monthCells, monthOf, shiftMonth, radarSchema } from "../src/lib/radar";

test("calendar uses Sao Paulo date boundaries and actual month length", () => {
  expect(brazilDay(new Date("2026-12-13T02:59:59Z"))).toBe("2026-12-12");
  expect(brazilDay(new Date("2026-12-13T03:00:00Z"))).toBe("2026-12-13");
  expect(previousDay("2028-03-01")).toBe("2028-02-29");
  expect(previousDay("2027-01-01")).toBe("2026-12-31");
  expect(monthOf("2026-12-12")).toBe("2026-12-01");
  expect(shiftMonth("2026-12-01", 1)).toBe("2027-01-01");
  expect(monthCells("2028-02-01").filter(Boolean)).toHaveLength(29);
  expect(monthCells("2026-02-01").filter(Boolean)).toHaveLength(28);
  expect(monthCells("2026-12-01").length % 7).toBe(0);
  expect(radarSchema.parse({ days: [], releases: [], total: 0, trending: [] }).total).toBe(0);
});
test("release metadata excludes drafts, deleted content and chapters without pages", () => {
  const sql = readFileSync("drizzle/migrations/0049_eternal_radar.sql", "utf8");
  expect(sql).toContain("c.status = 'published' AND c.deleted_at IS NULL");
  expect(sql).toContain("m.published AND m.deleted_at IS NULL");
  expect(sql).toContain("EXISTS (SELECT 1 FROM public.chapter_pages pg WHERE pg.chapter_id = c.id)");
  expect(sql).not.toContain("image_url");
  expect(sql).toContain("r.read_at >= now() - interval '7 days'");
  expect(sql).toContain("uid uuid := auth.uid()");
  expect(sql).toContain("r.user_id = uid");
  expect(sql).toContain("SECURITY INVOKER");
  expect(sql).toContain("SECURITY DEFINER SET search_path = ''");
  expect(sql).toContain("ALTER TABLE public.radar_watch_preferences ENABLE ROW LEVEL SECURITY");
});
test("notifications only go to the current user and cannot duplicate or award XP", () => {
  const sql = readFileSync("drizzle/migrations/0049_eternal_radar.sql", "utf8");
  expect(sql).toContain("c.published_at <= now()");
  expect(sql).toContain("greatest(w.since, now() - interval '30 days')");
  expect(sql).toContain("ON CONFLICT (user_id, chapter_id) DO NOTHING");
  expect(sql).toContain("PRIMARY KEY (user_id, chapter_id)");
  expect(sql).toContain("pg_try_advisory_xact_lock");
  expect(sql).toContain("REVOKE ALL ON TABLE radar_private.deliveries FROM PUBLIC, anon, authenticated");
  expect(sql).toContain("SELECT uid,");
  expect(sql).not.toMatch(/(?:UPDATE|INSERT INTO|DELETE FROM) public\.(?:chapter_reads|profiles|favorites|reading_history|xp_history|user_loot_crates)\b/i);
});
test("preserves old updates, existing inbox and scheduled content access", () => {
  const page = readFileSync("src/routes/_authenticated/atualizacoes.tsx", "utf8");
  const bell = readFileSync("src/components/NotificationBell.tsx", "utf8");
  const work = readFileSync("src/routes/_authenticated/obra.$slug.tsx", "utf8");
  expect(page).toContain("fetchLatestUpdates(40)");
  expect(page).toContain("release.scheduled ? { to:");
  expect(page).toContain('"/obra/$slug" as const');
  expect(bell).toContain("await qc.fetchQuery(");
  expect(bell).toContain('queryKey: ["radar-sync", userId]');
  expect(bell).toContain("queryFn: syncRadarNotifications");
  expect(bell.replace(/\s+/g, "")).toContain('.from("notifications").select("*").eq("user_id",userId!)');
  expect(work).toContain("<RadarWatchButton");
});

test("migration types survive automatic Lovable type regeneration", () => {
  const extension = readFileSync("src/lib/eternal-database.ts", "utf8");
  const library = readFileSync("src/lib/library-api.ts", "utf8");
  const radar = readFileSync("src/lib/radar-api.ts", "utf8");
  for (const name of ["library_entries", "library_collections", "library_collection_items", "library_snapshot", "radar_watch_preferences", "radar_snapshot", "radar_sync_notifications"]) expect(extension).toContain(name + ": {");
  expect(library).toContain("eternalSupabase as supabase");
  expect(radar).toContain("eternalSupabase as supabase");
  expect(extension).not.toContain("createClient(");
});
