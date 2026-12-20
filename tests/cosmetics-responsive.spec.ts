import { expect, test } from "@playwright/test";
import { cosmeticShopFixtures, installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

for (const width of [320, 360, 390, 768, 1440]) {
  test(`shop, frames and profile studio fit ${width}px`, async ({ page }, testInfo) => {
    const state = await installCosmeticShopFixture(page);
    await page.setViewportSize({ width, height: 950 });
    for (const route of ["shop", "frames"]) {
      await page.goto(`/tests/cosmetics-harness.html?page=${route}`);
      await expect(page.getByRole("heading", { name: route === "shop" ? "Loja de Cosméticos" : "Molduras", exact: true })).toBeVisible();
      const trigger = page.getByRole("button", { name: route === "shop" ? "Prévia de Aurora Boreal" : "Ver Chamas do Renascimento", exact: true });
      await expect(trigger).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`cosmetics-${route}-${width}.png`), fullPage: true });
      await trigger.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByText("Leitora de teste", { exact: true })).toBeVisible();
      expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
      await dialog.getByRole("button", { name: "Pausar", exact: true }).click();
      await expect(dialog.getByRole("button", { name: "Reproduzir", exact: true })).toHaveAttribute("aria-pressed", "true");
      await dialog.getByRole("button", { name: "Demonstração", exact: true }).click();
      await expect(dialog.getByText("Seu perfil", { exact: true })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Fechar prévia", exact: true })).toBeVisible();
      const closeBounds = await dialog.getByRole("button", { name: "Fechar prévia", exact: true }).boundingBox();
      expect(closeBounds?.width).toBeGreaterThanOrEqual(44);
      expect(closeBounds?.height).toBeGreaterThanOrEqual(44);
      expect(state.purchases).toHaveLength(0);
      expect(state.equipment).toHaveLength(0);
      await page.screenshot({ path: testInfo.outputPath(`cosmetics-studio-${route}-${width}.png`) });
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  });
}

for (const route of ["shop", "frames"]) {
  test(`${route}: buying requires explicit confirmation and uses the shown current price`, async ({ page }) => {
    const state = await installCosmeticShopFixture(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/tests/cosmetics-harness.html?page=${route}`);
    const price = route === "shop" ? 1400 : 1350;
    const label = price.toLocaleString("pt-BR");
    await page.getByRole("button", { name: `Comprar · ${label} EC`, exact: true }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Confirmar compra" })).toBeVisible();
    expect(state.purchases).toHaveLength(0);
    await dialog.getByRole("button", { name: "Voltar à prévia" }).click();
    expect(state.purchases).toHaveLength(0);
    await dialog.getByRole("button", { name: `Comprar · ${label} EC`, exact: true }).click();
    const confirm = dialog.getByRole("button", { name: `Confirmar · ${label} EC`, exact: true });
    await confirm.evaluate(button => { (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click(); });
    await expect(dialog.getByRole("button", { name: "Equipar", exact: true })).toBeVisible();
    expect(state.purchases).toEqual([{ function: "buy_cosmetic_quoted", itemId: cosmeticShopFixtures[route === "shop" ? 0 : 6]!.id, expectedPrice: price }]);
    expect(state.balance).toBe(5000 - price);
    expect(state.equipment).toHaveLength(0);
    await dialog.getByRole("button", { name: "Equipar", exact: true }).click();
    await expect(dialog.getByRole("button", { name: "Desequipar", exact: true })).toBeVisible();
    expect(state.equipment).toHaveLength(1);
  });
}

test("stale catalog quotes are rejected before a purchase request and must be reopened", async ({ page }) => {
  const state = await installCosmeticShopFixture(page, { stalePrice: true });
  await page.goto("/tests/cosmetics-harness.html");
  await page.getByRole("button", { name: "Comprar · 1.400 EC", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Confirmar · 1.400 EC", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("Reabra o item");
  expect(state.purchases).toHaveLength(0);
  await expect(dialog.getByRole("button", { name: "Comprar · 1.450 EC", exact: true })).toBeVisible();
});

test("server permission or price failures do not fall back or silently repeat a purchase", async ({ page }) => {
  for (const error of [{ code: "42501", message: "permission denied" }, { code: "P0001", message: "price changed" }]) {
    const state = await installCosmeticShopFixture(page, { purchaseError: error });
    await page.goto("/tests/cosmetics-harness.html");
    await page.getByRole("button", { name: "Comprar · 1.400 EC", exact: true }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Confirmar · 1.400 EC", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText("Reabra o item");
    expect(state.purchases).toHaveLength(1);
    expect(state.purchases[0]?.function).toBe("buy_cosmetic_quoted");
    expect(state.balance).toBe(5000);
    await page.unroute("**/rest/v1/**");
  }
});

test("price filters use the same bands in both stores and effects have a clear category", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.goto("/tests/cosmetics-harness.html");
  await page.getByRole("button", { name: "Efeitos de perfil", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Chamas do Renascimento", exact: true })).toHaveCount(0);
  await page.getByLabel("Filtrar por faixa de preço").selectOption("mid");
  await expect(page.getByRole("heading", { name: "Aurora Boreal", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Jardim de Sakura", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Chuva de Estrelas", exact: true })).toHaveCount(0);
  await page.goto("/tests/cosmetics-harness.html?page=frames");
  await page.getByLabel("Preço", { exact: true }).selectOption("high");
  await expect(page.getByRole("heading", { name: "Chamas do Renascimento", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Moldura Sakura", exact: true })).toBeVisible();
});

test("catalog error can retry and insufficient balance keeps preview available", async ({ page }) => {
  const state = await installCosmeticShopFixture(page, { catalogError: true, balance: 10 });
  await page.goto("/tests/cosmetics-harness.html");
  await expect(page.getByRole("alert")).toContainText("Não foi possível carregar a loja");
  state.catalogError = false;
  await page.getByRole("button", { name: "Tentar novamente", exact: true }).click();
  await page.getByRole("button", { name: "Prévia de Aurora Boreal", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Saldo insuficiente", exact: true })).toBeDisabled();
  await expect(dialog.getByRole("button", { name: "Pausar", exact: true })).toBeEnabled();
  expect(state.purchases).toHaveLength(0);
});

test("loading cannot purchase and shop tabs can be reached with the keyboard", async ({ page }) => {
  const state = await installCosmeticShopFixture(page, { loading: true });
  await page.goto("/tests/cosmetics-harness.html");
  await expect(page.getByLabel("Carregando cosméticos", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Comprar ·/ })).toHaveCount(0);
  const shop = page.getByRole("tab", { name: "Loja", exact: true });
  await shop.focus();
  await page.keyboard.press("End");
  const history = page.getByRole("tab", { name: "Histórico de Coins", exact: true });
  await expect(history).toBeFocused();
  await expect(history).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Nenhuma movimentação ainda");
  await page.keyboard.press("Home");
  await expect(shop).toBeFocused();
  expect(state.purchases).toHaveLength(0);
});

test("reduced-motion preview retains profile art and stops animated layers", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installCosmeticShopFixture(page);
  await page.goto("/tests/cosmetics-harness.html");
  await page.getByRole("button", { name: "Prévia de Aurora Boreal", exact: true }).click();
  const art = page.getByRole("dialog").locator('[data-profile-effect="aurora"]');
  await expect(art).toHaveAttribute("data-effect-static", "true");
  await expect(art).toBeVisible();
  expect(await art.evaluate(element => Array.from(element.querySelectorAll("*")).every(layer => getComputedStyle(layer).animationName === "none"))).toBe(true);
});

test("mobile shop shows products early and resets combined filters", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/cosmetics-harness.html");
  const first = page.locator(".eternal-shop-card").first();
  await expect(first).toBeVisible();
  expect((await first.boundingBox())!.y).toBeLessThan(750);
  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  const price = page.getByLabel("Filtrar por faixa de preço");
  await price.selectOption("mid");
  const search = page.getByLabel("Pesquisar item");
  await search.fill("  aurora  ");
  await expect(page.getByRole("heading", { name: "Aurora Boreal", exact: true })).toBeVisible();
  await search.fill("sem resultado");
  await page.getByRole("button", { name: "Ver todos os itens" }).click();
  await expect(price).toHaveValue("all");
  await expect(search).toHaveValue("");
  await page.getByTitle("Ver histórico de Coins").click();
  await expect(page.getByText("Recebidas", { exact: true })).toBeVisible();
  await expect(page.getByText("Gastas", { exact: true })).toBeVisible();
});
