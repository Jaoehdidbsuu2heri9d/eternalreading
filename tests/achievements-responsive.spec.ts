import { test, expect } from "@playwright/test";

const widths = [320, 375, 390, 430, 768, 1280, 1440];

for (const width of widths) {
  test(`conquistas sem overflow em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto("/tests/ui-harness.html");
    await expect(page.getByRole("heading", { name: "Conquistas" })).toBeVisible();
    await expect(page.locator("article")).toHaveCount(5);
    await expect(page.locator("article").getByRole("heading", { name: "Primeiro Capítulo", exact: true })).toBeVisible();
    await expect(page.locator("[role=progressbar]").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
    const mobile = page.getByRole("navigation", { name: "Navegação inferior" });
    if (width < 1280) {
      await expect(mobile).toBeVisible();
      await expect(mobile.getByRole("link", { name: "Guildas" })).toBeVisible();
      await mobile.getByRole("button", { name: "Mais" }).click();
      await expect(mobile.getByRole("link", { name: "Conquistas" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Ranking" })).toBeVisible();
    } else {
      await expect(mobile).toBeHidden();
      await expect(page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Conquistas" })).toBeVisible();
    }
    await page.screenshot({ path: `test-results/conquistas-${width}.png`, fullPage: true });
  });
}

test("filtros, busca e segredos funcionam no catálogo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/ui-harness.html");
  await page.getByPlaceholder("Buscar conquista...").fill("Leitor Curioso");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.getByText("Faltam 2 para desbloquear.")).toBeVisible();
  await page.getByPlaceholder("Buscar conquista...").fill("");
  await page.getByRole("combobox", { name: "Filtrar por raridade" }).selectOption("secreto");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.getByText("Algumas histórias só aparecem para quem procura.")).toBeVisible();
  await expect(page.locator("article").getByText("+250 XP")).toHaveCount(0);
});

test("relíquias exibem raridades, detalhes e segredos sem revelar recompensas", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/tests/ui-harness.html");
  await expect(page.locator('[data-achievement-card][data-rarity="mitico"]')).toHaveCount(1);
  await page.getByRole("combobox", { name: "Ordenar conquistas" }).selectOption("near");
  await expect(page.locator("article").first().getByRole("heading")).toHaveText("Leitor Curioso");
  await page.getByRole("button", { name: "Ver detalhes de Leitor Curioso", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByText("80%", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Voltar à coleção" }).click();
  await page.getByRole("combobox", { name: "Filtrar por raridade" }).selectOption("secreto");
  await page.getByRole("button", { name: "Ver detalhes de Conquista Secreta", exact: true }).click();
  await expect(page.getByRole("dialog").getByText("Identidade e prêmios ocultos")).toBeVisible();
  await expect(page.getByRole("dialog").getByText(/XP|Coins/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.getByRole("button", { name: "Voltar à coleção" }).click();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page.locator("article")).toHaveCount(5);
  await page.getByRole("button", { name: "Conquistadas", exact: true }).click();
  await expect(page.locator("article")).toHaveCount(2);
});
