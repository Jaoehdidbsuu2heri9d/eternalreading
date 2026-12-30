import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

for (const width of [360, 1280])
  test("lançamento e resgate em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await installCosmeticShopFixture(page);
    const claimed: string[] = [];
    await page.route("**/rpc/eternal_launch", (r) => {
      const { action } = r.request().postDataJSON();
      if (action === "beta") claimed.push(action);
      return r.fulfill({
        json: { day: 1, number: 8, claimed, reads: 110, amount: action === "beta" ? 30 : null },
      });
    });
    await page.goto("/tests/cosmetics-harness.html?page=launch");
    await page.getByText("Entrar na celebração").click();
    await expect(page.getByText(/Fundador #0008 ·/)).toBeVisible();
    const box = page.getByRole("dialog");
    expect(await box.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await expect(page.getByRole("button", { name: /500 capítulos/ })).toBeDisabled();
    const chest = page.getByRole("button", { name: /despedida da beta/ });
    await chest.click();
    await expect(chest).toBeDisabled();
    await expect(page.getByText(/recebeu 30/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("[role=dialog]")).toHaveCount(0);
    await page.getByText("Ver recompensas", { exact: false }).click();
    await expect(chest).toBeDisabled();
    expect(claimed).toEqual(["beta"]);
  });
test("a contagem não permite resgates", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.route("**/rpc/eternal_launch", (r) => r.fulfill({ json: { day: 0, seconds: 600 } }));
  await page.goto("/tests/cosmetics-harness.html?page=launch");
  await page.getByText("Lançamento da Eternal").click();
  await expect(page.getByText(/quem se cadastrou/)).toBeVisible();
  await expect(page.locator(".dawn-prize")).toHaveCount(0);
});

test("Alvorecer adiado não mostra contagem nem abre a celebração", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.route("**/rpc/eternal_launch", (r) => r.fulfill({ json: { day: 8, paused: true } }));
  const loaded = page.waitForResponse("**/rpc/eternal_launch");
  await page.goto("/tests/cosmetics-harness.html?page=launch");
  await loaded;
  await expect(page.locator(".dawn-ribbon, .dawn-panel, .dawn-season")).toHaveCount(0);
});
