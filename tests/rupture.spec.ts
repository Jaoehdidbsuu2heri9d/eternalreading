import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

test("Ruptura · treino, evolução, missão secreta, fases e histórico em dispositivo móvel", async ({
  page,
}, info) => {
  await installCosmeticShopFixture(page);
  await page.setViewportSize({ width: 360, height: 850 });
  const common = {
    role: "mage",
    skills: ["spark"],
    titles: [],
    total: 480,
    points: 5,
    week: 0,
    today: 0,
    world: 0,
    variety: 1,
    attack: 0,
    defense: 0,
    strike: 0,
  };
  await page.route("**/rpc/rpg_hub", (r) =>
    r.fulfill({ json: { ...common, cycle: "2026-12-07" } }),
  );
  await page.route("**/rpc/hunters_hub", (r) =>
    r.fulfill({
      json: {
        ...common,
        cycle: 60,
        week: "2026-12-07",
        power: 4800,
        reads: 480,
        stars: 0,
        second: "",
        weapon: "",
        weapons: ["blade"],
        history: [],
        mastery: 0,
      },
    }),
  );
  await page.route("**/rpc/system_v2_hub", (r) =>
    r.fulfill({
      json: {
        role: "mage",
        revision: 3,
        reads: 480,
        points: 15,
        pending: [],
        fragments: 3,
        stones: 10,
        stats: [15, 15, 15, 15, 15, 15],
        allocation: [1, 2, 3, 4, 5, 6],
        mantle: "r1-0",
        unlocked: ["r1-0"],
        equipped: [],
        learned: {},
        gear: {},
        worn: {},
        catalog: [
          {
            code: "r1-0",
            kind: "class",
            label: "Arauto do Sol",
            rarity: 6,
            goal: 260,
            stat: 1,
            boost: 9,
          },
        ],
        hp: 250,
        mp: 99,
      },
    }),
  );
  let claimed = false;
  await page.route("**/rpc/rupture_hero", (r) => {
    const { p_action: action } = r.request().postDataJSON();
    if (action === "claim") claimed = true;
    return r.fulfill({
      json:
        action === "train"
          ? { skill: "Supernova", raw: 38, critical: true }
          : {
              power: 7590,
              resonance: { mantle: "Arauto do Sol", stage: 3, combo: 2, boost: 12 },
              missions: [
                {
                  code: "rift-victory",
                  label: "Fragmento de Vorath",
                  hint: "Vença uma anomalia",
                  progress: 1,
                  goal: 1,
                  owned: claimed,
                },
              ],
            },
    });
  });
  const boss = "Vorath, o Devorador de Mundos";
  await page.route("**/rpc/eternal_anomaly", (r) =>
    r.fulfill({
      json: {
        id: 32,
        boss,
        season: 1,
        tier: 4,
        state: "active",
        hp: 185,
        maximum: 1000,
        endsAt: "2030-01-01T12:00:00Z",
        refresh: 100,
        damage: 50,
        hits: 4,
        fighters: 73,
        pending: [],
      },
    }),
  );
  await page.route("**/rpc/rupture_board", (r) =>
    r.fulfill({
      json: {
        id: 32,
        players: [{ name: "Lua", damage: 120 }],
        guilds: [{ name: "Ordem de Jade", damage: 281 }],
        history: [{ id: 32, ends_at: "2030-01-01", boss, outcome: "Em combate", damage: 50 }],
      },
    }),
  );
  await page.goto("/tests/cosmetics-harness.html?page=rpg");
  await expect(page.locator(".rpg-next")).toContainText("Vorath");
  const menu = page.getByRole("navigation", { name: "Seções do RPG" });
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await menu.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(menu.locator('[aria-current="page"]')).toHaveText("Resumo");
  }
  await page.setViewportSize({ width: 360, height: 850 });
  await page.getByRole("link", { name: "Batalhas", exact: true }).click();
  const panel = page.getByRole("region", { name: "Anomalia Eterna" });
  await expect(panel).toContainText("Fase 3");
  await panel.getByRole("button", { name: "Guildas" }).click();
  await expect(panel).toContainText("Ordem de Jade");
  await panel.screenshot({ path: info.outputPath("ruptura.png") });
  await page.getByRole("link", { name: "Chefe mundial", exact: true }).click();
  await expect(page.locator("#rpg-boss")).toBeVisible();
  await page.goBack();
  await expect(panel).toBeVisible();
  await page.getByRole("link", { name: "Personagem", exact: true }).click();
  const sheet = page.locator(".sv2");
  await sheet.getByRole("button", { name: "Ficha", exact: true }).click();
  await sheet.getByRole("button", { name: "Treinar golpe" }).click();
  await expect(sheet).toContainText("Supernova");
  await sheet.getByText(/Missões secretas/).click();
  await sheet.getByRole("button", { name: "Resgatar", exact: true }).click();
  await expect(sheet).toContainText("Recebida");
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
});

test("Nêmesis · participantes podem rever a lança após o resgate", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route("**/rpc/rpg_hub", (r) =>
    r.fulfill({
      json: {
        role: null,
        skills: [],
        titles: [],
        cycle: "2027-01-01",
        total: 10,
        points: 0,
        week: 0,
        today: 0,
        world: 0,
        variety: 1,
        attack: 1,
        defense: 0,
        strike: 1,
      },
    }),
  );
  await page.route("**/rpc/eternal_anomaly", (r) =>
    r.fulfill({
      json: {
        id: 33,
        boss: "Nêmesis, o Devorador Divino",
        season: 1,
        supreme: true,
        state: "won",
        hp: 0,
        maximum: 30000000,
        fighters: 20,
        damage: 175,
        hits: 2,
        claimed: true,
        pending: [],
        spearVictory: 33,
        refresh: 120,
      },
    }),
  );
  await page.route("**/rpc/rupture_board", (r) =>
    r.fulfill({ json: { id: 33, players: [], guilds: [], history: [] } }),
  );
  await page.goto("/tests/cosmetics-harness.html?page=rpg");
  await page.getByRole("link", { name: "Batalhas", exact: true }).click();
  await page.getByText("Rever a queda de Nêmesis").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Nêmesis caiu");
  await expect(dialog.locator(".spear-blade")).toHaveCSS("animation-name", "none");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Rever a queda de Nêmesis")).toBeVisible();
});
