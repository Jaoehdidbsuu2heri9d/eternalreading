import { expect, test } from "@playwright/test";
import { cosmeticShopFixtures, installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

for (const width of [360, 1440]) {
  test(`collection previews and outfit changes at ${width}px`, async ({ page }) => {
    const frame = {
      ...cosmeticShopFixtures[7]!,
      media_url: "/collections/koi.png",
      collection_slug: "test-art",
      effect: null,
    };
    const effect = { ...cosmeticShopFixtures[1]!, collection_slug: "test-art" };
    const state = await installCosmeticShopFixture(page, {
      ownedIds: [frame.id, effect.id],
      equippedIds: [effect.id],
    });
    const saves: Array<{ p_expected: string[]; p_items: string[] }> = [];
    await page.route("**/rest/v1/cosmetics?*", (route) => route.fulfill({ json: [frame, effect] }));
    await page.route("**/rest/v1/cosmetic_collections?*", (route) =>
      route.fulfill({
        json: [
          {
            name: "Maré de teste",
            category: "original",
            slug: "test-art",
            accent: "#80d0ff",
            secondary: "#234565",
            active: true,
            sort: 0,
            description: "Coleção de teste.",
          },
        ],
      }),
    );
    await page.route("**/rpc/save_cosmetic_outfit", (route) => {
      const change = route.request().postDataJSON();
      saves.push(change);
      state.equipped = new Set(change.p_items);
      return route.fulfill({ status: 204 });
    });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/tests/cosmetics-harness.html");
    await page.getByRole("tab", { name: "Coleções" }).click();
    await page.getByLabel("Buscar coleção").fill("mare");
    await page.getByRole("link", { name: /Maré de teste/ }).click();
    await expect(page).toHaveURL(/\/loja\/colecoes\/test-art$/);
    await page.getByLabel("Categoria da peça").selectOption("frame");
    await expect(page.locator(".collection-piece")).toHaveCount(1);
    await page.getByRole("button", { name: "Experimentar conjunto" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator('img[src="/collections/koi.png"]')).toBeVisible();
    await expect(dialog.locator('[data-profile-effect="starfall"]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(saves).toEqual([]);
    expect(state.purchases).toEqual([]);
    await page.getByRole("button", { name: "Ver peças" }).click();
    await page.getByRole("link", { name: "Meus Cosméticos", exact: true }).first().click();
    await page.getByRole("button", { name: "Montar visual" }).click();
    await dialog.getByLabel("Molduras", { exact: true }).selectOption(frame.id);
    await dialog.getByLabel("Efeitos de perfil", { exact: true }).selectOption("");
    await expect(dialog.locator("[data-profile-effect]")).toHaveCount(0);
    await dialog.getByRole("button", { name: "Salvar visual" }).click();
    await expect(page.getByText("Visual salvo no seu perfil.")).toBeVisible();
    expect(saves).toEqual([{ p_expected: [effect.id], p_items: [frame.id] }]);
  });
}
