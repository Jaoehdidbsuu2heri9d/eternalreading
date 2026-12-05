import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const migration = readFileSync("drizzle/migrations/0037_tighten_community_select_rls.sql", "utf8");
const social = readFileSync("src/lib/social.ts", "utf8");
const feed = readFileSync("src/routes/_authenticated/feed.tsx", "utf8");
const profile = readFileSync("src/routes/_authenticated/perfil.$username.tsx", "utf8");
const factions = readFileSync("src/routes/_authenticated/faccoes.tsx", "utf8");
const warBoard = readFileSync("src/components/FactionWarBoard.tsx", "utf8");

test("todas as seis políticas SELECT removem USING (true) e exigem dono, admin ou vínculo visível", () => {
  expect(migration).not.toMatch(/USING\s*\(\s*true\s*\)/i);
  expect(migration).toContain('CREATE POLICY "user_achievements read"');
  expect(migration).toContain('CREATE POLICY "feed_reactions_read"');
  expect(migration).toContain('CREATE POLICY "faction_season_scores_read_authenticated"');
  expect(migration).toContain('CREATE POLICY "faction_season_members_read_authenticated"');
  expect(migration).toContain('CREATE POLICY "user_factions_roster_read"');
  expect(migration).toContain('CREATE POLICY "profiles_select_auth"');
});

test("as consultas comunitárias usam RPCs restritas aos campos públicos em vez de leitura aberta", () => {
  expect(social).toContain('supabase.rpc("public_profiles_by_ids"');
  expect(feed).toContain('supabase.rpc("public_profiles_by_ids"');
  expect(profile).toContain('supabase.rpc("public_profile_by_username"');
  expect(profile).toContain('supabase.rpc("profile_faction"');
  expect(factions).toContain('supabase.rpc("faction_roster_overview")');
  expect(factions).toContain('supabase.rpc("faction_top_members"');
  expect(warBoard).toContain('.rpc("faction_season_member_counts"');
});