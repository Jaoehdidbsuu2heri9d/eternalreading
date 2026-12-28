import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

for (const width of [360, 768, 1440]) {
  test("navegação de lançamento em " + width, async ({ page }) => {
    await installCosmeticShopFixture(page);
    await page.setViewportSize({ width, height: 650 });
    await page.goto("/tests/cosmetics-harness.html?page=night");
    const nav = page.getByRole("navigation", {
      name: width < 1280 ? "Navegação inferior" : "Navegação principal",
    });
    const brand = page.getByRole("link", { name: "Eternal Reading", exact: true });
    await expect(brand).toBeVisible();
    const search = page.getByRole("searchbox", { name: "Pesquisar obras" });
    if (width < 768) {
      const button = page.getByRole("button", { name: "Pesquisar obras" });
      await button.click();
      await expect(search).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(button).toBeFocused();
    } else await expect(search).toBeVisible();
    if (width < 1280) await nav.getByRole("button", { name: "Mais" }).click();
    await expect(nav.getByRole("link", { name: "Lançamentos" })).toHaveAttribute(
      "href",
      "/atualizacoes",
    );
    await expect(nav.getByRole("link", { name: "Histórico" })).toBeVisible();
    if (width < 1280) {
      await page.keyboard.press("Escape");
      await expect(nav.getByRole("button", { name: "Mais" })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    } else {
      await page.getByRole("button", { name: "Recolher navegação" }).click();
      await expect(brand.locator("img")).toBeVisible();
    }
    await page.getByRole("button", { name: "Abrir menu da conta" }).click();
    const menu = page.getByRole(width < 768 ? "dialog" : "menu");
    await expect(
      menu.getByRole(width < 768 ? "button" : "menuitem", {
        name: /^Configurações Foto, dados e desempenho/,
      }),
    ).toBeVisible();
    await expect(menu.getByText("Alterar foto")).toHaveCount(0);
    await expect(menu.getByText("Sair", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
}

test("uma caixa de avisos incompleta não derruba o restante da navegação", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.route("**/rpc/eternal_pulse", (r) => r.fulfill({ json: {} }));
  await page.route("**/rest/v1/notifications?*", (r) => r.fulfill({ json: [] }));
  await page.goto("/tests/cosmetics-harness.html?page=notices");
  await page.locator("main").getByRole("button", { name: "Notificações" }).click();
  await expect(page.getByText("Nada por aqui ainda.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("main").getByRole("button", { name: "Notificações" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
});
