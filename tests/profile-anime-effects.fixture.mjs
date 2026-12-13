import { readFile } from "node:fs/promises";
import { installCosmeticsShopFixture } from "./cosmetics-shop.fixture.mjs";

// Independent acceptance contract for the eight additions, never production data.
export const newProfileEffects = [
  { style: "storm", name: "Raio Shinobi", price: 2400, rarity: "legendary", category: "shinobi" },
  {
    style: "chakra",
    name: "Espiral de Chakra",
    price: 2600,
    rarity: "legendary",
    category: "shinobi",
  },
  { style: "kitsune", name: "Manto da Raposa", price: 3000, rarity: "mythic", category: "shinobi" },
  { style: "crimson", name: "Olho Carmesim", price: 2800, rarity: "mythic", category: "shinobi" },
  {
    style: "shadow-army",
    name: "Exército das Sombras",
    price: 3200,
    rarity: "mythic",
    category: "manhwa",
  },
  {
    style: "monarch",
    name: "Despertar do Monarca",
    price: 3600,
    rarity: "mythic",
    category: "manhwa",
  },
  {
    style: "dungeon",
    name: "Portal da Masmorra",
    price: 2600,
    rarity: "legendary",
    category: "manhwa",
  },
  { style: "dragon", name: "Alma do Dragão", price: 3400, rarity: "mythic", category: "manhwa" },
];

/** Current shop contract in a fresh isolated database, without network access. */
export async function installProfileEffectsFixture(db) {
  await installCosmeticsShopFixture(db);
  const categoriesSource = await readFile(
    new URL("../drizzle/migrations/0021_frames_v2.sql", import.meta.url),
    "utf8",
  );
  // Load the actual table definition and keep the existing FK semantics.
  await db.exec(
    categoriesSource.slice(0, categoriesSource.indexOf("GRANT SELECT ON public.frame_categories")),
  );
  await db.exec(`
    ALTER TABLE public.cosmetics ADD COLUMN frame_category text
      REFERENCES public.frame_categories(slug) ON UPDATE CASCADE ON DELETE SET NULL;
    INSERT INTO public.frame_categories(slug,name,sort) VALUES ('classica','Clássica',1);
  `);
  await db.exec(
    await readFile(
      new URL("../drizzle/migrations/0053_cosmetic_effects_shop.sql", import.meta.url),
      "utf8",
    ),
  );
}

export async function snapshotTables(db, tables) {
  const snapshot = {};
  for (const table of tables) {
    // Names originate only from the hard-coded test arrays below.
    snapshot[table] = (
      await db.query(
        `SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) AS rows FROM public.${table} t`,
      )
    ).rows[0].rows;
  }
  return snapshot;
}

export const immutableShopTables = [
  "coin_wallets",
  "coin_transactions",
  "user_cosmetics",
  "cosmetic_events",
  "subscriptions",
  "subscription_plans",
  "payments",
  "payment_events",
  "premium_catalog",
  "premium_loyalty",
];
