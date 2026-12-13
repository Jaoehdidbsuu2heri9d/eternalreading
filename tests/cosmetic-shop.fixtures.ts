import type { Page } from "@playwright/test";
import type { CosmeticRow } from "../src/lib/cosmetics";

/** Only imported by browser tests; these are not production catalog records. */
export const cosmeticShopFixtures: CosmeticRow[] = [
  ["effect-aurora", "Aurora Boreal", "effect", "aurora", "#b2e5e4", 1400, "epic"],
  ["effect-starfall", "Chuva de Estrelas", "effect", "starfall", "#bcbaff", 1600, "epic"],
  ["effect-sakura", "Jardim de Sakura", "effect", "sakura", "#f3b1d5", 1500, "epic"],
  ["effect-embers", "Coroa de Brasas", "effect", "embers", "#f4b17a", 1900, "legendary"],
  ["effect-prism", "Prisma Celestial", "effect", "prism", "#b3d7fb", 2200, "legendary"],
  ["effect-eclipse", "Eclipse Eterno", "effect", "eclipse", "#dfbd84", 2800, "mythic"],
  ["oni-flame-frame", "Chamas do Renascimento", "frame", "flame", "#ff9b71", 1350, "legendary"],
  ["sakura-spring-frame", "Moldura Sakura", "frame", "particles", "#f4afd1", 1650, "epic"],
  ["celestial-dragon-frame", "Dragão Celestial", "frame", "orbit", "#a7ceef", 2200, "mythic"],
].map(([slug, name, kind, style, preview, price, rarity], index) => ({
  id: `10000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  slug: String(slug), name: String(name), kind: String(kind), preview: String(preview), rarity: String(rarity),
  coin_price: Number(price), animation: "drift", description: "Uma composição de luz, símbolos e movimento para acompanhar as suas histórias.",
  media_url: null, media_path: null, media_type: "image", effect: { style: String(style), intensity: .9, speed: .8 },
  required_level: 1, required_plan: "free", active: true, in_shop: true, availability: "shop", event_slug: null,
  starts_at: null, ends_at: null, stock: null, frame_category: kind === "frame" ? "fantasia" : null,
  released_at: "2026-12-13T03:00:00Z", featured: index === 0 || index === 6,
}));

export async function installCosmeticShopFixture(page: Page, options: {
  balance?: number;
  ownedIds?: string[];
  equippedIds?: string[];
  catalogError?: boolean;
  loading?: boolean;
  stalePrice?: boolean;
  purchaseError?: { code: string; message: string };
} = {}) {
  const state = {
    balance: options.balance ?? 5000, owned: new Set(options.ownedIds ?? []), equipped: new Set(options.equippedIds ?? []),
    purchases: [] as { function: string; itemId: string; expectedPrice: number | undefined }[],
    equipment: [] as { function: string; itemId: string }[], catalogReads: 0, catalogError: !!options.catalogError,
  };
  await page.addInitScript(() => window.localStorage.setItem("eternal-performance", "full"));
  // The thin Vite harness does not run TanStack's server-function transform.
  // The unchanged crates tab is outside this test; importing it must stay inert.
  await page.route("**/src/lib/loot.functions.ts*", route => route.fulfill({ contentType: "text/javascript", body: "export const getLootCenter = async () => ({ unavailable: true }); export const buyLootCrate = async () => { throw Error('Not exercised by this harness'); }; export const openLootCrate = buyLootCrate;" }));
  await page.route("**/rest/v1/**", async route => {
    const url = new URL(route.request().url());
    const table = url.pathname.split("/").at(-1)!;
    let body: unknown = [];
    const json = (data: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
    if (table === "cosmetics") {
      state.catalogReads++;
      if (options.loading) return;
      if (state.catalogError) return json({ message: "test catalog unavailable", code: "TEST" }, 400);
      const frames = url.searchParams.get("kind") === "eq.frame";
      body = cosmeticShopFixtures.filter(item => !frames || item.kind === "frame").map(item => ({ ...item, coin_price: options.stalePrice && state.catalogReads > 1 ? item.coin_price! + 50 : item.coin_price }));
    } else if (table === "profiles") {
      body = { id: "20000000-0000-4000-8000-000000000001", username: "leitora_teste", display_name: "Leitora de teste", avatar_path: null, avatar_url: null, bio: "Colecionando histórias e novos mundos.", plan: "eternal_sunshine", level: 30, xp: 1500, is_admin: false, created_at: "2026-01-01T00:00:00Z" };
    } else if (table === "coin_wallets") {
      body = { balance: state.balance, earned: 5000, spent: 5000 - state.balance };
    } else if (table === "user_cosmetics") {
      body = url.searchParams.get("select")?.includes("cosmetic:cosmetics")
        ? cosmeticShopFixtures.filter(item => state.equipped.has(item.id)).map(cosmetic => ({ cosmetic }))
        : [...state.owned].map(cosmetic_id => ({ cosmetic_id, equipped: state.equipped.has(cosmetic_id) }));
    } else if (table === "frame_categories") {
      body = [{ slug: "fantasia", name: "Fantasia" }];
    } else if (table === "frame_popularity") {
      body = cosmeticShopFixtures.filter(item => item.kind === "frame").map(item => ({ cosmetic_id: item.id, owners: 1 }));
    } else if (table === "buy_cosmetic_quoted" || table === "buy_cosmetic") {
      const payload = route.request().postDataJSON() as { p_cosmetic: string; p_expected_price?: number };
      state.purchases.push({ function: table, itemId: payload.p_cosmetic, expectedPrice: payload.p_expected_price });
      if (options.purchaseError) return json(options.purchaseError, 400);
      const item = cosmeticShopFixtures.find(item => item.id === payload.p_cosmetic)!;
      state.owned.add(item.id); state.balance -= item.coin_price!; body = state.balance;
    } else if (table === "equip_cosmetic" || table === "unequip_cosmetic") {
      const payload = route.request().postDataJSON() as { p_cosmetic: string };
      state.equipment.push({ function: table, itemId: payload.p_cosmetic });
      if (table === "equip_cosmetic") state.equipped.add(payload.p_cosmetic); else state.equipped.delete(payload.p_cosmetic);
      body = null;
    }
    return json(body);
  });
  return state;
}
