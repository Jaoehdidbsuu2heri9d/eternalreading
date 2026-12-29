import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";
for (const width of [360, 768, 1440]) {
  test("Hunters · progressão e disputas em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await installCosmeticShopFixture(page);
    const week = "2026-12-07";
    const h = {
      week,
      role: "mage",
      reads: 250,
      cycle: 250,
      stars: 0,
      second: "",
      weapon: "",
      weapons: ["blade", "book"],
      power: 2700,
      history: [],
      mastery: 1,
    };
    await page.route("**/rpc/rpg_hub", (r) =>
      r.fulfill({
        json: {
          ...h,
          cycle: week,
          total: 250,
          skills: [],
          titles: [],
          points: 1,
          today: 0,
          week: 1,
          world: 2,
          variety: 1,
          attack: 0,
          defense: 0,
          strike: 0,
        },
      }),
    );
    await page.route("**/rpc/hunters_hub", (r) => {
      const { p_action, p_code } = r.request().postDataJSON();
      if (p_action === "weapon") h.weapon = p_code;
      if (p_action === "awaken") h.second = p_code;
      if (p_action === "rebirth") {
        h.stars++;
        h.cycle = 0;
      }
      const json =
        p_action === "war"
          ? {
              wars: [{ name: "Corvos", week, points: 490, pos: 1, damage: 501 }],
              crowns: [{ title: "king", username: "lua", week, score: 73 }],
            }
          : p_action === "ranking"
            ? [{ username: "lua", power: 5500 }]
            : h;
      return r.fulfill({ json });
    });
    await page.goto("/tests/cosmetics-harness.html?page=rpg");
    await page.getByRole("link", { name: "Hunters", exact: true }).click();
    const panel = page.locator("#hunters");
    const click = async (name: string) => panel.getByRole("button", { name, exact: true }).click();
    await click("Despertar Ceifador");
    await click("Confirmar escolha permanente");
    await expect(panel.getByText("Despertada", { exact: true })).toBeVisible();
    await click("Arsenal");
    await panel
      .locator("article")
      .filter({ hasText: "Grimório Astral" })
      .getByRole("button")
      .click();
    await expect(panel.getByRole("button", { name: "Remover" })).toBeVisible();
    await panel.screenshot({ path: info.outputPath("arsenal.png") });
    await click("Remover");
    await expect(panel.getByRole("button", { name: "Remover" })).toHaveCount(0);
    await click("Guerra");
    await expect(panel.getByText(/Chefe derrotado/)).toBeVisible();
    await click("Legado");
    await click("Renascer como Estrela Nascente");
    await click("Confirmar reinício do ciclo");
    await expect(panel.getByText(/1\/5/)).toBeVisible();
    await click("Tronos");
    await expect(panel.getByText("lua · 73")).toBeVisible();
    await click("Poder");
    await expect(panel.getByText("#1 lua")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

test("Arma e trono no perfil e nos comentários respeitam movimento reduzido", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await installCosmeticShopFixture(page);
  const id = "20000000-0000-4000-8000-000000000001";
  await page.route("**/rpc/public_profile_by_username", (r) =>
    r.fulfill({
      json: [
        {
          id,
          username: "leitora_teste",
          display_name: "Lua",
          plan: "free",
          level: 2,
          xp: 100,
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
    }),
  );
  await page.route("**/rpc/hunter_marks", (r) =>
    r.fulfill({
      json: {
        [id]: {
          weapon: "katana",
          stage: 3,
          stars: 2,
          champion: true,
          second: "reaper",
          titles: ["king"],
        },
      },
    }),
  );
  await page.goto("/tests/cosmetics-harness.html?page=profile");
  await expect(page.locator(".hunter-portrait svg")).toBeVisible();
  await expect(page.locator(".hunter-crown").first()).toContainText("Rei da Eternal");
  await expect(page.locator(".hunter-portrait")).toHaveAttribute("data-moving", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".hunter-portrait")).toHaveAttribute("data-moving", "false");
  await page.route("**/rest/v1/comments?*", (r) =>
    r.fulfill({
      json: r.request().url().includes("parent_id=is.null")
        ? [
            {
              id: "c",
              user_id: id,
              body: "Lua cheia",
              created_at: "2026-01-05T12:00:00Z",
              likes: [],
            },
          ]
        : [],
    }),
  );
  await page.goto("/tests/cosmetics-harness.html?page=comments");
  await expect(page.locator(".hunter-mini").first()).toHaveAttribute("title", "Lua Carmesim");
  await expect(page.locator(".hunter-mark").first()).toHaveAttribute("data-moving", "false");
});
