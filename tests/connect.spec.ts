import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

for (const width of [360, 1280])
  test("Connect em Amigos a " + width + "px", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width, height: 800 });
    await installCosmeticShopFixture(page);
    const calls: number[] = [];
    await page.route("**/rpc/eternal_connect", (r) => {
      const { milestone } = r.request().postDataJSON();
      calls.push(milestone);
      return r.fulfill({
        json: {
          code: "EC-ABCDEF123456",
          enabled: true,
          invited: 4,
          active: 2,
          leaders: [{ username: "estrela", active_count: 7 }],
          rewards: [
            { name: "Guia das Estrelas", goal: 1, coins: 5, claimed: calls.includes(1) },
            { name: "Órbita Gêmea", goal: 3, coins: 15, claimed: false },
          ],
        },
      });
    });
    await page.goto("/tests/cosmetics-harness.html?page=connect");
    const toggle = page.getByRole("button", { name: /Eternal Connect/ });
    await expect(toggle).toBeVisible();
    expect(calls).toHaveLength(0);
    await toggle.click();
    await expect(page.getByRole("link", { name: "@estrela" })).toHaveAttribute(
      "href",
      "/perfil/estrela",
    );
    await page.getByRole("button", { name: "Copiar link" }).click();
    await expect(page.getByText("Link copiado!")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      "/convite?ref=EC-ABCDEF123456",
    );
    await page.getByRole("button", { name: "Resgatar Guia das Estrelas" }).click();
    await expect(page.getByText("Recebido", { exact: true })).toBeVisible();
    await expect(page.getByText("2 / 3", { exact: true })).toBeVisible();
    expect(calls).toEqual([0, 1]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
