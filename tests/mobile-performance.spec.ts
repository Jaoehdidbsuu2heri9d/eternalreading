import { test, expect } from "@playwright/test";
test("mobile reader limits offscreen image nodes and preserves measured page geometry", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "light"));
  await page.goto("/tests/mobile-performance-harness.html");
  await expect(page.locator("html")).toHaveAttribute("data-performance", "light");
  const first = page.locator('[data-reader-page="page-0"]');
  await expect(first).toHaveAttribute("data-reader-loaded", "true");
  const height = await first.evaluate((element) => element.getBoundingClientRect().height);
  await expect(page.locator('[data-reader-page]')).toHaveCount(40);
  await expect.poll(() => page.locator('[data-reader-page] img').count()).toBeLessThan(15);
  await page.locator('[data-reader-page="page-25"]').evaluate((element) => element.scrollIntoView());
  await expect(first.locator("img")).toHaveCount(0);
  await expect(first).toHaveAttribute("data-reader-loaded", "true");
  expect(await first.evaluate((element) => element.getBoundingClientRect().height)).toBeCloseTo(height, 0);
  await expect.poll(() => page.locator('[data-reader-page] img').count()).toBeLessThan(15);
  await first.evaluate((element) => element.scrollIntoView());
  await expect(first.locator("img")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
test("manual performance choice persists without changing the account", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/tests/mobile-performance-harness.html");
  await page.getByRole("button", { name: /^Leve/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-performance", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-performance", "light");
  await expect(page.getByRole("button", { name: /^Leve/ })).toHaveAttribute("aria-pressed", "true");
});

test("perda do contexto gráfico reduz efeitos sem apagar a preferência", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "full"));
  await page.goto("/tests/mobile-performance-harness.html");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-performance", "full");
  await page.evaluate(() => {
    const canvas = document.body.appendChild(document.createElement("canvas"));
    canvas.dispatchEvent(new Event("webglcontextlost"));
    canvas.remove();
  });
  await expect(root).toHaveAttribute("data-performance", "light");
  expect(await page.evaluate(() => localStorage.getItem("eternal-performance-preference"))).toBe("full");
  await expect(page.locator('[data-reader-page="page-0"]')).toBeVisible();
  await page.getByRole("button", { name: /^Completo/ }).click();
  await expect(root).toHaveAttribute("data-performance", "full");
});
