import { test, expect } from "@playwright/test";
for (const width of [360, 768, 1440]) {
  test("Desempenho e Cache · " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto("/tests/ui-harness.html?page=admin");
    if (width < 1280) await page.getByRole("button", { name: "Abrir menu administrativo" }).click();
    const menu = page.getByRole("navigation", { name: "Menu administrativo" });
    await menu.locator("summary").filter({ hasText: "Sistema" }).click();
    await menu.getByRole("button", { name: "Desempenho e Cache", exact: true }).click();
    await expect(page.getByText("Upstash Redis · Conectado")).toBeVisible();
    await expect(page.getByText("80%", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Testar conexão" }).click();
    await expect(page.getByText("PONG")).toBeVisible();
    await page.getByLabel("Grupo de cache").selectOption("chapters");
    await page.getByRole("button", { name: "Invalidar grupo" }).click();
    await expect(page.getByText("chapters", { exact: true })).toBeVisible();
    expect(
      await page
        .locator("section[aria-busy]")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
  });
}
