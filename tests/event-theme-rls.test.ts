import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const migration = readFileSync("drizzle/migrations/0039_restrict_event_theme_public_reads.sql", "utf8");

test("public event themes require a published status", () => {
  expect(migration).toContain("status IN ('active', 'scheduled')");
  expect(migration).not.toMatch(/USING\s*\(\s*true\s*\)/i);
});

test("public event themes exclude future starts and expired ends", () => {
  expect(migration).toContain("starts_at IS NULL OR starts_at <= now()");
  expect(migration).toContain("ends_at IS NULL OR ends_at > now()");
});

test("the owner retains access to the whole event library", () => {
  expect(migration).toContain("CREATE POLICY site_event_themes_owner_read");
  expect(migration).toContain("FOR SELECT TO authenticated");
  expect(migration).toContain("public.has_role((SELECT auth.uid()), 'owner'::public.app_role)");
  expect(migration).not.toMatch(/'admin'::public\.app_role/);
});

async function publicThemes(filter: string) {
  const url = process.env['VITE_SUPABASE_URL'];
  const key = process.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error("Public database test configuration is missing");
  const response = await fetch(`${url}/rest/v1/site_event_themes?select=status,starts_at,ends_at${filter}`, {
    headers: { apikey: key },
  });
  expect(response.status).toBe(200);
  return await response.json() as { status: string; starts_at: string | null; ends_at: string | null }[];
}

test("live anonymous reads cannot retrieve drafts or archived events", async () => {
  expect(await publicThemes("&status=in.(draft,archived)")).toEqual([]);
});

test("live anonymous reads exclude events that have not started", async () => {
  expect(await publicThemes(`&starts_at=gt.${encodeURIComponent(new Date().toISOString())}`)).toEqual([]);
});

test("live anonymous reads exclude events that have ended", async () => {
  expect(await publicThemes(`&ends_at=lte.${encodeURIComponent(new Date().toISOString())}`)).toEqual([]);
});