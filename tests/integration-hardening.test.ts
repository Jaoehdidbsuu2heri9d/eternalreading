import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const migration = readFileSync("drizzle/migrations/0045_harden_loot_events_and_profiles.sql", "utf8");
const eventAdmin = readFileSync("src/components/admin/AdminEventThemes.tsx", "utf8");
const api = readFileSync("src/lib/api.ts", "utf8");
const profile = readFileSync("src/routes/_authenticated/perfil.$username.tsx", "utf8");
const lootServer = readFileSync("src/lib/loot.functions.ts", "utf8");

test("recompensas ativas de baús em rascunho não ficam visíveis para membros", () => {
  expect(migration).toContain("WHERE t.id = loot_crate_rewards.crate_type_id AND t.active");
  expect(migration).toContain("CREATE INDEX IF NOT EXISTS loot_crate_rewards_crate_type_idx");
  expect(migration).toContain("CREATE INDEX IF NOT EXISTS loot_crate_rewards_cosmetic_idx");
});

test("somente o proprietário ativa um evento e a troca ocorre em uma única chamada transacional", () => {
  expect(migration).toContain("public.has_role(uid, 'owner')");
  expect(migration).toContain("WHERE status = 'active' AND id <> p_theme");
  expect(migration).toContain("SET status = 'active', updated_by = uid, updated_at = now()");
  expect(migration).toContain("REVOKE ALL ON FUNCTION public.owner_activate_site_event_theme(uuid) FROM PUBLIC, anon");
  expect(eventAdmin).toContain('supabase.rpc("owner_activate_site_event_theme", { p_theme: row.id })');
  expect(eventAdmin).not.toContain('update({ status: "archived", updated_by: auth.user.id })');
});

test("favoritos de outro perfil usam uma função limitada sem liberar a tabela privada", () => {
  expect(migration).toContain("CREATE OR REPLACE FUNCTION public.public_profile_favorites(p_user uuid)");
  expect(migration).toContain("m.published AND m.deleted_at IS NULL");
  expect(migration).toContain("LIMIT 200");
  expect(migration).toContain("REVOKE ALL ON FUNCTION public.public_profile_favorites(uuid) FROM PUBLIC, anon");
  expect(api).toContain('supabase.rpc("public_profile_favorites", { p_user: userId })');
  expect(profile).toContain('queryKey: ["public-favorites", p?.id]');
  expect(profile).toContain("favs.data?.total");
  expect(profile).toContain("favs.data?.items ?? []");
});

test("o inventário exclui qualquer abertura antes de paginar os baús do leitor", () => {
  const inventory = lootServer.slice(
    lootServer.indexOf('.from("user_loot_crates")'),
    lootServer.indexOf('.from("loot_openings")'),
  );
  expect(inventory).toContain("loot_openings()");
  expect(inventory).toContain('.eq("user_id", context.userId)');
  expect(inventory).toContain('.is("loot_openings", null)');
  expect(inventory).toContain(".range(start, start + INVENTORY_PAGE_SIZE - 1)");
  expect(inventory).not.toContain(".limit(300)");
  expect(lootServer).toContain("opening.user_loot_crates?.crate_type_id");
});

test("todas as chamadas RPC dos baús preservam o contexto do cliente autenticado", () => {
  expect(lootServer.match(/context\.supabase\.rpc\.bind\(context\.supabase\)/g)).toHaveLength(6);
  expect(lootServer).not.toContain("const rpc = context.supabase.rpc as unknown as");
});
