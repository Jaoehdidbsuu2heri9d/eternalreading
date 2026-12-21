import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

for (const width of [360, 1280]) {
  test("Títulos fora do Top 100 em " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await installCosmeticShopFixture(page);
    const titles = [1, 30, 31].map((level_min) => ({
      id: String(level_min),
      level_min,
      rarity: "mitico",
      name: "Título " + level_min,
      description: "Leitura validada",
    }));
    await page.route("**/reader_titles*", (route) => route.fulfill({ json: titles }));
    await page.goto("/tests/cosmetics-harness.html?page=ranking");
    const gallery = page.locator("#titulos");
    await expect(gallery.getByText(/Falta 1 nível/)).toBeVisible();
    await page.getByRole("link", { name: "Títulos de leitor" }).click();
    await expect(gallery.locator('[aria-current="step"]')).toContainText("Título 30");
    await gallery.getByRole("button", { name: "Bloqueados" }).click();
    await expect(gallery.getByRole("listitem")).toHaveCount(1);
    await expect(gallery.getByRole("listitem")).toContainText("Título 31");
    await gallery.getByRole("button", { name: "Conquistados" }).click();
    await expect(gallery.getByRole("listitem")).toHaveCount(2);
    expect(await gallery.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    titles.pop();
    await page.goto("/tests/cosmetics-harness.html?page=ranking");
    await expect(gallery.getByText("Título máximo alcançado")).toBeVisible();
    await gallery.getByRole("button", { name: "Bloqueados" }).click();
    await expect(gallery.getByText("Todos os títulos foram conquistados.")).toBeVisible();
  });
}

test("Título no perfil com movimento reduzido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 840 });
  await installCosmeticShopFixture(page);
  await page.route("**/rpc/public_profile_by_username", (route) =>
    route.fulfill({
      json: [
        {
          id: "20000000-0000-4000-8000-000000000001",
          username: "leitora_teste",
          level: 1,
          xp: 0,
          plan: "free",
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
    }),
  );
  await page.route("**/reader_titles*", (route) =>
    route.fulfill({
      json: [
        { id: "1", name: "Recruta Desperto", rarity: "mitico", level_min: 1, description: "" },
      ],
    }),
  );
  await page.goto("/tests/cosmetics-harness.html?page=profile");
  const seal = page.locator(".reader-insignia .reader-seal");
  await expect(seal).toHaveText("Recruta Desperto");
  expect(await seal.evaluate((el) => getComputedStyle(el, "::before").animationName)).toBe("none");
});
