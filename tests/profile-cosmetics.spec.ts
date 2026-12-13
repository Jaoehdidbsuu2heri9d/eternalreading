import { expect, test, type Page } from "@playwright/test";
import { cosmeticShopFixtures, installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

const ownProfile = {
  id: "20000000-0000-4000-8000-000000000001", username: "leitora_teste", display_name: "Leitora de teste",
  avatar_path: null, avatar_url: null, bio: "Colecionando histórias e novos mundos.", plan: "eternal_sunshine",
  level: 30, xp: 1500, created_at: "2026-01-01T00:00:00Z", gif_banner_path: null, gif_banner_equipped: false,
};
async function installProfile(page: Page, catalogError = false) {
  const state = await installCosmeticShopFixture(page, {
    ownedIds: [cosmeticShopFixtures[0]!.id, cosmeticShopFixtures[7]!.id],
    equippedIds: [cosmeticShopFixtures[0]!.id, cosmeticShopFixtures[7]!.id], catalogError,
  });
  await page.route("**/rpc/public_profile_by_username", route => route.fulfill({ contentType: "application/json", body: JSON.stringify([ownProfile]) }));
  await page.route("**/rpc/profile_public_stats", route => route.fulfill({ contentType: "application/json", body: JSON.stringify({ works_read: 3, chapters_read: 16, achievements_count: 2, current_streak: 1, best_streak: 4, week_chapters: 7, weekly_activity: [] }) }));
  return state;
}

for (const width of [320, 390, 768, 1440]) {
  test(`equipped artwork and profile controls remain readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 940 });
    const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
    await installProfile(page);
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    await expect(page.getByRole("heading", { name: "Leitora de teste", exact: true })).toBeVisible();
    await expect(page.locator("[data-profile-effect=aurora]")).toBeVisible();
    await expect(page.locator(".frame-artwork").first()).toBeVisible();
    expect(await page.locator("[data-profile-effect=aurora]").evaluate(element => getComputedStyle(element).pointerEvents)).toBe("none");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.getByRole("link", { name: "Personalizar", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Personalizar", exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("inventory previews the real frame, pauses motion, and equips only on request", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const state = await installProfile(page);
  await page.goto("/tests/cosmetics-harness.html?page=inventory");
  await page.getByRole("button", { name: "Prévia de Moldura Sakura", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Leitora de teste", { exact: true })).toBeVisible();
  await expect(dialog.locator(".frame-artwork[data-theme=sakura]")).toBeVisible();
  await dialog.getByRole("button", { name: "Pausar animação", exact: true }).click();
  await expect(dialog.locator(".frame-artwork")).toHaveAttribute("data-motion", "static");
  expect(state.equipment).toEqual([]); expect(state.purchases).toEqual([]);
  await dialog.getByRole("button", { name: "Desequipar", exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(state.equipment).toEqual([{ function: "unequip_cosmetic", itemId: cosmeticShopFixtures[7]!.id }]);
  expect(state.purchases).toEqual([]);
});

test("inventory reports a failed catalog and can retry without pretending it is empty", async ({ page }) => {
  const state = await installProfile(page, true);
  await page.goto("/tests/cosmetics-harness.html?page=inventory");
  await expect(page.getByRole("alert")).toContainText("Não foi possível carregar o inventário");
  state.catalogError = false;
  await page.getByRole("button", { name: "Tentar novamente", exact: true }).click();
  await expect(page.getByRole("button", { name: "Prévia de Jardim de Sakura", exact: true })).toBeVisible();
});
