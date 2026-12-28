import { test, expect } from "@playwright/test";
for (const width of [320, 768, 1360]) {
  test("Início personalizável " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 880 });
    await page.goto("/tests/ui-harness.html?page=home&v3");
    const lead = page.locator(".v3-hero");
    await expect(lead.getByText("Ler do início")).toHaveAttribute("href", "/ler/featured/0");
    await lead.getByRole("button", { name: /Favoritar/ }).click();
    await expect(lead.getByRole("button", { name: /Remover dos favoritos/ })).toBeVisible();
    await page.locator(".v3-shelves").scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Explodindo agora" }).click();
    await page.getByRole("button", { name: /Sinopse de/ }).click();
    await expect(page.getByRole("dialog")).toContainText("Uma jornada");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /Ocultar A Biblioteca/ }).click();
    await expect(page.locator("[data-home-section=resume]")).toHaveCount(0);
    await page.getByRole("button", { name: "Personalizar" }).click();
    await page.getByLabel("Visual compacto").check();
    await page.getByRole("button", { name: /Restaurar leituras/ }).click();
    await page.getByRole("button", { name: "Subir Destaque" }).click();
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-home-section]").first()).toHaveAttribute(
      "data-home-section",
      "spotlight",
    );
    await expect(page.locator("[data-home-section=resume]")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(
      await lead.evaluate(
        (el) =>
          el.querySelector("h2")!.getBoundingClientRect().top >= el.getBoundingClientRect().top,
      ),
    ).toBe(true);
    await page.screenshot({ path: info.outputPath("layout.png") });
  });
}

test("Top 10 avança, pausa e volta ao início", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 850 });
  await page.goto("/tests/ui-harness.html?page=home&v3");
  await page.locator(".v3-shelves").scrollIntoViewIfNeeded();
  const track = page.locator(".v3-shelves .v3-scroll").last();
  await expect(track).toHaveCSS("animation-play-state", "running");
  await expect(track).toHaveAttribute("data-rolling", "true");
  const offsets = await track.evaluate((el) => {
    const anim = el.getAnimations()[0]!;
    anim.pause();
    const duration = Number(anim.effect!.getTiming().duration);
    anim.currentTime = 0;
    const start = el.firstElementChild!.getBoundingClientRect().left;
    return [0, 500, 1000, duration - 1, duration].map(ms => {
      anim.currentTime = ms;
      const child = ms === duration - 1 ? el.querySelector('[aria-hidden="true"].v3-book')! : el.firstElementChild!;
      return child.getBoundingClientRect().left - start;
    });
  });
  [0, -16, -32, 0, 0].forEach((x, i) => expect(Math.abs(offsets[i]! - x)).toBeLessThan(1));
  await page.getByRole("button", { name: "Pausar Top 10" }).click();
  await track.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
  expect(await track.evaluate((el) => el.scrollWidth - el.clientWidth - el.scrollLeft)).toBeLessThan(2);
  await page.getByRole("button", { name: "Retomar Top 10" }).click();
  await expect(track).toHaveAttribute("data-rolling", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Pausar Top 10" })).toHaveCount(0);
});

for (const width of [320, 1360]) {
  test("Ritmo de leitura " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    let requests = 0;
    await page.route("**/rest/v1/chapter_reads?*", (route) => {
      requests++;
      const query = new URL(route.request().url()).searchParams;
      expect(query.get("user_id")).toBe("eq.fixture-reader");
      expect(query.get("read_on")).toMatch(/^eq\.\d{4}-\d\d-\d\d$/);
      return route.fulfill({ status: 200, headers: { "content-range": "0-1/2", "access-control-expose-headers": "content-range" } });
    });
    await page.goto("/tests/ui-harness.html?page=home&v3&rhythm");
    const panel = page.getByRole("region", { name: "Seu ritmo de leitura" });
    const goal = panel.getByLabel("Meta diária de leitura");
    await expect(goal).toHaveValue("0");
    await expect(panel.getByText(/Ler cap\./)).toHaveAttribute("href", "/ler/featured/0");
    await panel.getByText("Outra história").click();
    await expect(panel.getByText(/Ler cap\./)).toHaveAttribute("href", "/ler/suggested/2");
    expect(requests).toBe(0);
    await goal.selectOption("3");
    await expect(panel).toContainText("Falta um capítulo");
    await page.goto("/tests/ui-harness.html?page=home&v3&rhythm");
    await expect(goal).toHaveValue("3");
    await goal.selectOption("1");
    await expect(panel).toContainText("Meta alcançada");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    await goal.selectOption("0");
    await expect(panel.getByRole("status")).toHaveCount(0);
  });
}
