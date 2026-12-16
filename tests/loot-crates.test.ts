import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { groupCrates, lootDayStart, lootPercent, readingDrops } from "../src/lib/loot-vault";

const migration = readFileSync("drizzle/migrations/0043_loot_crates.sql", "utf8");
const reader = readFileSync("src/routes/_authenticated/ler.$obra.$capitulo.tsx", "utf8");
const lootUi = readFileSync("src/components/loot/LootCratesShop.tsx", "utf8");
const lootServer = readFileSync("src/lib/loot.functions.ts", "utf8");
const adminUi = readFileSync("src/components/admin/AdminLootCrates.tsx", "utf8");
const adminPage = readFileSync("src/routes/_authenticated/admin.tsx", "utf8");
const adminNavigation = readFileSync("src/components/admin/adminNavigation.ts", "utf8");
const shopPage = readFileSync("src/routes/_authenticated/loja.tsx", "utf8");
const desktop = readFileSync("src/components/DesktopSidebar.tsx", "utf8");
const mobile = readFileSync("src/components/MobileNav.tsx", "utf8");
const styles = readFileSync("src/styles.css", "utf8");
const workflow = readFileSync(".github/workflows/achievements-ci.yml", "utf8");

test("baús são aditivos, começam desativados e possuem as cinco raridades solicitadas", () => {
  for (const table of [
    "loot_settings",
    "loot_crate_types",
    "loot_crate_rewards",
    "user_loot_crates",
    "loot_openings",
  ]) expect(migration).toContain(`CREATE TABLE public.${table}`);

  for (const rarity of ["common", "rare", "epic", "legendary", "mythic"]) {
    expect(migration).toContain(`'${rarity}'`);
  }
  expect(migration).toContain("enabled boolean NOT NULL DEFAULT false");
  expect(migration).toContain("drop_chance_percent numeric(5,2)");
  expect(migration).toContain("max_daily_drops integer");
  expect(migration).toContain("source_chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL");
  expect(migration).not.toMatch(/DROP TABLE|DROP COLUMN/i);
  expect(migration).not.toMatch(/asaas|mercado.?pago|public\.subscriptions/i);
});

test("drops dependem de leitura validada, são limitados por dia e não se repetem por capítulo", () => {
  expect(migration).toContain("s.started_at <= now() - interval '8 seconds'");
  expect(migration).toContain("DELETE FROM public.chapter_read_sessions s");
  expect(migration).toContain("CREATE UNIQUE INDEX user_loot_crates_one_read_drop");
  expect(migration).toContain("(source = 'reading' AND purchase_request_id IS NULL)");
  expect(migration).toContain("ON public.user_loot_crates(user_id, source_chapter_id)");
  expect(lootUi).toContain("purchaseRequests");
  expect(migration).toContain("CREATE OR REPLACE FUNCTION public.grant_chapter_loot_drop");
  expect(migration).toContain("pg_advisory_xact_lock");
  expect(migration).toContain("cfg.max_daily_drops");
  expect(migration).toContain("random() * 100 >= cfg.drop_chance_percent");
  expect(migration).toContain("IF chapter_added > 0 THEN");
  expect(migration).toContain("public.grant_chapter_loot_drop(uid, p_chapter)");
});

test("a integração conserva a função booleana anterior e recupera uma resposta perdida sem duplicar drops", () => {
  expect(migration).toContain("CREATE OR REPLACE FUNCTION public.record_chapter_read_result");
  expect(migration).toContain("CREATE OR REPLACE FUNCTION public.record_chapter_read(p_chapter uuid)");
  expect(migration).toContain("CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards");
  expect(migration).toContain("chapter_reads r");
  expect(migration).toContain("source_chapter_id = p_chapter");
  expect(reader).toContain("record_chapter_read_with_rewards");
  expect(reader).toContain("newRpcUnavailable");
  expect(reader).toContain('supabase.rpc("record_chapter_read"');
  expect(reader).toContain("Você encontrou um baú!");
});

test("compras, aberturas e recompensas são idempotentes e usam as carteiras e cosméticos existentes", () => {
  expect(migration).toContain("CREATE OR REPLACE FUNCTION public.buy_loot_crate");
  expect(migration).toContain("crate unavailable or without rewards");
  expect(migration).toContain("LEFT JOIN public.cosmetics co ON co.id = r.cosmetic_id");
  expect(migration).toContain("purchase_request_id uuid UNIQUE");
  expect(migration).toContain("'loot-purchase:' || p_request::text");
  expect(migration).toContain("CREATE OR REPLACE FUNCTION public.open_loot_crate");
  expect(migration).toContain("existing_opening public.loot_openings");
  expect(migration).toContain("IF FOUND THEN");
  expect(migration).toContain("public.coins_apply");
  expect(migration).toContain("INSERT INTO public.user_cosmetics(user_id, cosmetic_id, equipped, source)");
  expect(migration).toContain("'loot'");
  expect(migration).toContain("duplicate_converted");
  expect(migration).toContain("reward_metadata jsonb");
  expect(migration).toContain("'reward_metadata', v_metadata");
  expect(lootUi).toContain("<CosmeticPreview");
  expect(migration).not.toContain("CREATE TABLE public.coin_wallets");
  expect(migration).not.toContain("CREATE TABLE public.user_cosmetics");
});

test("RLS bloqueia escrita direta e RPCs administrativas verificam o papel existente", () => {
  for (const table of ["loot_settings", "loot_crate_types", "loot_crate_rewards", "user_loot_crates", "loot_openings"]) {
    expect(migration).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
  }
  expect(migration).toContain("REVOKE ALL ON public.loot_settings");
  expect(migration).toContain("public.has_role(auth.uid(), 'admin')");
  expect(migration).toContain("public.admin_save_loot_settings");
  expect(migration).toContain("public.admin_save_loot_crate");
  expect(migration).toContain("public.admin_save_loot_reward");
  expect(migration).toContain("public.admin_issue_loot_crate");
  expect(migration).toContain("OR EXISTS (");
  expect(migration).toContain("uc.user_id = auth.uid()");
  expect(migration).toContain("loot_crate_granted");
});

test("loja, inventário, administração e menus ficam integrados sem duplicar Coins ou cosméticos", () => {
  expect(shopPage).toContain('<LootCratesShop />');
  expect(shopPage).toContain('"crates"');
  expect(lootUi).toContain("Meus baús");
  expect(lootUi).toContain("Loja de baús");
  expect(lootUi).toContain("Descobertas");
  expect(lootUi).toContain("Ver recompensas e probabilidades");
  expect(lootUi).toContain("Pular animação");
  expect(lootUi).toContain("Sons não são reproduzidos");
  expect(lootServer).toContain("requireSupabaseAuth");
  expect(lootServer).toContain("supabaseAdmin");
  expect(lootServer).toContain('.is("loot_openings", null)');
  expect(lootServer).toContain('.eq("source", "reading")');
  expect(lootServer).toContain('.gte("created_at", today)');
  expect(adminNavigation).toContain('id:"baus",label:"Baús & Drops"');
  expect(adminPage).toContain("<AdminLootCrates />");
  expect(adminUi).toContain("Baús distribuídos");
  expect(desktop).toContain('label: "Loja & Baús"');
  expect(mobile).toContain('label: "Loja & Baús"');
  expect(styles).toContain("@keyframes loot-chest-mythic");
  expect(styles).toContain("prefers-reduced-motion");
});

test("a notificação do leitor abre o inventário diretamente", () => {
  expect(reader).toContain('search={{ aba: "baus" }}');
  expect(shopPage).toContain('aba === "baus" ? "crates"');
  expect(lootUi).toContain('["loot-center", userId, page]');
});

test("a contagem muda à meia-noite de Brasília e respeita limite, pausa e pool vazio", () => {
  expect(lootDayStart(new Date("2026-03-01T02:59:59Z"))).toBe("2026-02-28T00:00:00-03:00");
  expect(lootDayStart(new Date("2026-03-01T03:00:00Z"))).toBe("2026-03-01T00:00:00-03:00");
  expect(readingDrops(true, 3.5, 2, 1, 10)).toMatchObject({ chance: 3.5, progress: 50 });
  expect(readingDrops(true, 3, 2, 3, 10)).toMatchObject({
    chance: 0,
    reached: true,
    progress: 100,
  });
  expect(readingDrops(true, 3, 0, 1, 10).chance).toBe(0);
  expect(readingDrops(false, 3, 2, 1, 10).chance).toBe(0);
  expect(readingDrops(true, 3, 2, 1, 0).chance).toBe(0);
  expect(lootPercent(0.00001)).toBe("<0,001%");
  expect(lootPercent(99.99999)).toBe(">99,999%");
  expect(lootPercent(100)).toBe("100%");
});

test("baús iguais preservam a origem, a ordem e o identificador individual na abertura", () => {
  const items = [
    { id: "a", source: "reading", crate_type_id: "rare" },
    { id: "b", source: "shop", crate_type_id: "rare" },
    { id: "c", source: "reading", crate_type_id: "rare" },
    { id: "d", source: "reading", crate_type_id: "epic" },
  ];
  expect(groupCrates(items).map((stack) => stack.map((item) => item.id))).toEqual([
    ["a", "c"],
    ["b"],
    ["d"],
  ]);
  expect(groupCrates([])).toEqual([]);
});

test("CI executa o contrato de baús e valida a sintaxe PostgreSQL da migration 0043", () => {
  expect(workflow).toContain("tests/loot-crates.test.ts");
  expect(workflow).toContain('drizzle/migrations/0043_loot_crates.sql');
});
