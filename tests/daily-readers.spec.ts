import { expect, test } from "@playwright/test";

for (const [width, count] of [
  [320, 10],
  [390, 2],
  [1360, 3],
] as const) {
  test("Leitores do dia sem pausas ou espaço vazio em " + width, async ({ page }) => {
    let loads = 0;
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/rpc/daily_reading_leaders*", (r) => {
      loads++;
      return r.fulfill({
        json: Array.from({ length: count }, (_, i) => ({
          user_id: String(i),
          username: "leitor" + i,
          display_name: "Nome de leitor muito comprido " + i,
          chapters_read: 20 - i,
          avatar_url: "/favicon.png",
          frame: { slug: "supreme-umbra-frame", preview: "#936eff", animation: "pulse" },
        })),
      });
    });
    await page.goto("/tests/ui-harness.html?page=home&v3");
    const strip = page.getByRole("region", { name: "Leitores do dia" });
    await strip.scrollIntoViewIfNeeded();
    const track = strip.locator(".daily-track");
    await expect(track.getByRole("link")).toHaveCount(count);
    await expect(track.getByRole("link").first()).toHaveAttribute("href", "/perfil/leitor0");
    await expect(track.locator(".daily-reader b").first()).toHaveCSS("font-size", "18px");
    await expect(track.locator(".supreme-frame").first()).toBeVisible();
    await expect(track.locator('img[alt="Foto de leitor0"]').first()).toBeVisible();
    const sample = await track.evaluate((el, n) => {
      const a = el.getAnimations()[0]!;
      const ms = Number(a.effect!.getComputedTiming().duration);
      a.pause();
      const x = (idx: number, at: number) => {
        a.currentTime = at;
        return el.children[idx]!.getBoundingClientRect().left;
      };
      const coverage =
        x(el.children.length - 1, ms - 1) +
        el.children[0]!.clientWidth -
        el.parentElement!.getBoundingClientRect().right;
      const start = x(0, 0);
      return {
        coverage,
        wrap: x(n, ms - 1) - start,
        first: start - x(0, 500),
        second: x(0, 500) - x(0, 1000),
      };
    }, count);
    expect(sample.coverage).toBeGreaterThanOrEqual(-1);
    expect(Math.abs(sample.wrap)).toBeLessThan(1);
    expect(sample.first).toBeCloseTo(16, 0);
    expect(sample.second).toBeCloseTo(16, 0);
    expect(loads).toBe(1);
    await strip.getByRole("button", { name: /Pausar/ }).click();
    await expect(track).toHaveCSS("animation-name", "none");
    await strip.getByRole("button", { name: /Retomar/ }).click();
    await expect(track).toHaveCSS("animation-name", "daily-lap");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(track).toHaveCSS("animation-name", "none");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
}
test("Sem leituras validadas não inventa leitores nem reserva um painel", async ({ page }) => {
  await page.route("**/rpc/daily_reading_leaders*", (r) => r.fulfill({ json: [] }));
  await page.goto("/tests/ui-harness.html?page=home&v3");
  await expect(page.locator(".daily-readers")).toBeEmpty();
  await expect(page.locator(".daily-readers")).toHaveCSS("height", "0px");
});
