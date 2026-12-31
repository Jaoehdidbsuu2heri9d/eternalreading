import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";
for (const width of [320, 768, 1366]) {
  test("Sistema Vivo · navegação e decisão em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 850 });
    await installCosmeticShopFixture(page);
    await page.route("**/rpc/rpg_hub", (r) =>
      r.fulfill({
        json: {
          role: null,
          cycle: "2026-10-05",
          skills: [],
          titles: [],
          points: 1,
          today: 4,
          total: 120,
          week: 7,
          world: 315,
          bossBonus: 0,
          raidPct: 0,
          baseStrike: 10,
          variety: 2,
          opponent: "moon",
          opponentName: "Lua",
          attack: 22,
          defense: 12,
          strike: 10,
          sent: 0,
        },
      }),
    );
    let voice: string | null = "Você achou que eu esqueceria sua recusa?";
    let order = "",
      listing = "";
    page.on("dialog", (d) => d.accept());
    await page.route("**/rpc/living_system", (r) => {
      const { op, arg } = r.request().postDataJSON();
      if (op === "sell") listing = arg;
      if (op === "reclass") order = JSON.parse(arg).next;
      if (op === "answer" && arg === "resistir") voice = null;
      return r.fulfill({
        json: {
          path: {
            steps: 32,
            reign_reads: 57,
            reign_days: 7,
            reign_chain: 1,
            sovereign: "Rei Demônio",
            reign_until: "2099-01-01T14:00:00Z",
            studies: { Mana: 18 },
            fate: "Oráculo das Cinzas",
            goal: 100,
            fulfilled: true,
            contracts: 1,
            mission: "Lebre de Vidro",
            deadline: "2027-02-12",
            progress: 3,
            slain: 2,
            foe: 3,
            health: 51,
            visitors: false,
            voice,
            encounters: 1,
            journal: ["A Lebre de Vidro acompanha sua jornada."],
          },
          total: 120,
          bonus: 5,
          balance: order ? 0 : 30000,
          role: order || "mage",
          realm: {
            lineage: "Dragão ancestral",
            name: "Lua",
            stage: 3,
            domain: "Castelo",
            alignment: "Herói",
            victories: 1,
          },
          day: "2027-02-10",
          eclipse: false,
          edict: "Aurora",
          crowns: [{ name: "Tempo", owner: "Lua", until: "2027-02-13", mine: true }],
          trade: true,
          items: [{ acquired: "2026-01-01", id: "1", label: "Fragmento do espelho" }],
          friends: [{ name: "Sol", id: "2", invited: true, open: true }],
        },
      });
    });
    await page.goto("/tests/cosmetics-harness.html?page=rpg");
    await page.getByRole("link", { name: /V4 · Sistema Vivo/ }).click();
    const zone = page.locator("#sistema-vivo");
    await expect(zone.getByText("Tentativa de possessão")).toBeVisible();
    await expect(zone.getByRole("heading", { name: "Rei Demônio" })).toBeVisible();
    await expect(zone.getByText("57/100 capítulos · 7/10 dias distintos")).toBeVisible();
    await zone.getByText("Como conquistar e manter o título").click();
    await expect(zone.getByText(/Arauto da Luz/)).toBeVisible();
    await zone.screenshot({ path: info.outputPath("jornada.png") });
    await zone.getByText("Resistir", { exact: true }).click();
    await expect(zone.getByText("Tentativa de possessão")).toHaveCount(0);
    for (const [tab, text] of [
      ["Domínio", "Castelo de Lua"],
      ["Rivais", "Rivalidade semanal"],
      ["Mundo", "Conselho dos Monarcas"],
      ["Mercado Negro · Relíquias", "Fragmento do espelho"],
      ["Jornada", "Sua profecia"],
    ] as const) {
      await zone.getByRole("button", { name: tab, exact: true }).click();
      await expect(zone.getByText(text).first()).toBeVisible();
      if (tab.startsWith("Mercado")) {
        await zone.getByLabel(/Preço em EC de Fragmento/).fill("250");
        await zone.getByRole("button", { name: "Vender por EC" }).click();
        await expect.poll(() => listing).toBe("1:250");
        await zone.getByLabel("Classe base").selectOption("paladin");
        await zone
          .getByRole("button", { name: /Trocar · 30/ })
          .first()
          .click();
        await expect(zone.getByText("Atual · Paladino")).toBeVisible();
        await expect(zone.getByRole("button", { name: /Trocar · 30/ }).first()).toBeDisabled();
        await zone
          .locator("article")
          .first()
          .screenshot({ path: info.outputPath("mercado.png") });
      }
      expect(await zone.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    }
    await page.goto("/tests/cosmetics-harness.html?page=rpg");
    await page
      .getByRole("link", { name: /Mercado Negro/ })
      .first()
      .click();
    await expect(
      page.locator("#mercado").getByRole("heading", { name: "Mercado Negro" }),
    ).toBeVisible();
  });
}
