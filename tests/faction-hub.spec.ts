import { test, expect } from "@playwright/test";

for (const width of [320, 390, 768, 1440]) {
  test("facções sem overflow e acesso direto em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto("/tests/ui-harness.html?page=factions");
    await expect(page.getByRole("heading", { name: "Facções Eternal" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Escolha sua facção" })).toBeVisible();
    await expect(page.locator("article")).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const nav = page.getByRole("navigation", { name: width < 1280 ? "Navegação inferior" : "Navegação principal" });
    await expect(nav.getByRole("link", { name: "Facções", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Missões", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Quadro de missões" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Escolha sua facção" })).toHaveCount(0);
    await page.getByRole("button", { name: "Guerra", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Placar da guerra" })).toBeVisible();
    await page.getByRole("button", { name: "Prêmios", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Recompensas de temporada" })).toBeVisible();
  });
}

test("convite na home, confirmação explícita e cancelamento sem filiação", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/ui-harness.html?page=home");
  await expect(page.getByRole("heading", { name: "Qual será o seu estandarte?" })).toBeVisible();
  await page.getByRole("link", { name: "Escolher facção" }).click();
  await expect(page.getByRole("heading", { name: "Escolha sua facção" })).toBeVisible();
  await page.getByRole("button", { name: "Entrar em Lunar", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByText("Não é possível trocar de facção nesta fase.", { exact: false })).toBeVisible();
  await expect(page.getByTestId("join-count")).toHaveText("0");
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByTestId("join-count")).toHaveText("0");
  await page.getByRole("button", { name: "Entrar em Lunar", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar entrada", exact: true }).click();
  await expect(page.getByTestId("join-count")).toHaveText("1");
  await expect(page.getByRole("heading", { name: "Ordem Lunar", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Quartel", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Ordens", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Entrar em/ })).toHaveCount(0);
  await expect(page.getByText("Sua escolha permanece vinculada à conta nesta fase.")).toBeVisible();
});

test("membro existente vê seu quartel; falha de filiação não permite nova escolha", async ({ page }) => {
  await page.goto("/tests/ui-harness.html?page=factions&member=yes");
  await expect(page.getByRole("button", { name: "Quartel", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "Ordem Lunar", exact: true })).toBeVisible();
  await page.goto("/tests/ui-harness.html?page=factions&membership=error");
  await expect(page.getByText("Não foi possível verificar sua facção.", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Entrar em/ })).toHaveCount(0);
});
