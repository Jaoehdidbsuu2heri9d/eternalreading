import { test, expect } from "@playwright/test";
for (const width of [360, 768, 1440]) {
  test("Desempenho e Cache · " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    let reads = 0;
    await page.route("**/rpc/admin_performance_v5", (route) => {
      reads++;
      return route.fulfill({
        json: {
          at: "2027-01-01T01:00:00Z",
          faults: { stall: 3 },
          devices: [
            { kind: "stall", screen: "Perfil", platform: "Android", browser: "Chrome", n: 3 },
          ],
          costs: [{ name: "home_public_v5", ms: 23, calls: 15 }],
        },
      });
    });
    await page.goto("/tests/ui-harness.html?page=admin");
    if (width < 1280) await page.getByRole("button", { name: "Abrir menu administrativo" }).click();
    const menu = page.getByRole("navigation", { name: "Menu administrativo" });
    await menu.locator("summary").filter({ hasText: "Sistema" }).click();
    await menu.getByRole("button", { name: "Desempenho e Cache", exact: true }).click();
    await expect(page.getByText("Upstash Redis · Conectado")).toBeVisible();
    await expect(page.getByText("Redis · 4 de 5 (80%)")).toBeVisible();
    await expect(page.getByText("80%", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Testar conexão" }).click();
    await expect(page.getByText("PONG")).toBeVisible();
    expect(reads).toBe(0);
    await page.getByRole("button", { name: "Consultar desempenho" }).click();
    await expect(page.getByText("Travamentos · 3")).toBeVisible();
    await expect(page.getByText("home_public_v5 · 23 ms · 15 chamadas")).toBeVisible();
    await page.getByText("Detalhar por tela e dispositivo").click();
    await expect(page.getByText("Travamentos · Perfil · Android / Chrome · 3")).toBeVisible();
    expect(reads).toBe(1);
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
