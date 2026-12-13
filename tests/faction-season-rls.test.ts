import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";

const migration = readFileSync("drizzle/migrations/0050_restrict_faction_season_reads.sql", "utf8");

test("season reads expose published seasons, not drafts", () => {
  expect(migration).toContain("status IN ('active', 'completed')");
  expect(migration).not.toMatch(/USING\s*\(\s*true\s*\)/i);
  expect(migration).not.toContain("'draft'");
});

test("administrators and owner retain draft access with protected role checks", () => {
  expect(migration).toContain("TO authenticated");
  for (const role of ["admin", "owner"]) {
    expect(migration).toContain(`(SELECT public.has_role((SELECT auth.uid()), '${role}'::public.app_role))`);
  }
});

test("the change only replaces the selected read policy without modifying data", () => {
  expect(migration).toMatch(/^ALTER POLICY faction_seasons_read_authenticated ON public\.faction_seasons/);
  expect(migration.match(/;/g)).toHaveLength(1);
  expect(migration).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|GRANT|REVOKE)\b/i);
});

// Opt-in live checks use a short-lived sandbox session, never a stored token.
// The caller creates and removes the fixture using its returned ID.
const mode = process.env["FACTION_RLS_LIVE_ROLE"];
const live = mode ? test : test.skip;

async function seasons(anonymous: boolean, filter = "") {
  const url = process.env["VITE_SUPABASE_URL"];
  const key = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Missing live test configuration");
  const headers: Record<string, string> = { apikey: key };
  if (!anonymous) {
    const session = JSON.parse(readFileSync(`${homedir()}/.cache/lovable-auth/session.json`, "utf8")) as { access_token: string };
    headers["Authorization"] = `Bearer ${session.access_token}`;
  }
  const response = await fetch(`${url}/rest/v1/faction_seasons?select=id,status${filter}`, { headers });
  expect(response.status).toBe(200);
  return await response.json() as { id: string; status: string }[];
}

live("live signed-in readers retain active and completed seasons", async () => {
  for (const status of ["active", "completed"]) {
    const rows = await seasons(false, `&status=eq.${status}`);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every(row => row.status === status)).toBe(true);
  }
});

live("live draft access is denied to readers and retained for owner", async () => {
  expect(["reader", "owner"]).toContain(mode);
  const fixture = process.env["FACTION_RLS_FIXTURE_ID"];
  if (!fixture) throw new Error("Missing temporary draft ID");
  const rows = await seasons(false, `&id=eq.${encodeURIComponent(fixture)}`);
  expect(rows).toEqual(mode === "owner" ? [{ id: fixture, status: "draft" }] : []);
  if (mode === "reader") expect(await seasons(false, "&status=eq.draft")).toEqual([]);
});

live("live signed-out callers cannot read seasons", async () => {
  expect(await seasons(true)).toEqual([]);
});