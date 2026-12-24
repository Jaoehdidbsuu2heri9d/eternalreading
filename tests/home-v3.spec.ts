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
  await page.mouse.move(0, 0);
  await expect
    .poll(() => track.evaluate((el) => el.scrollLeft), { timeout: 8000 })
    .toBeGreaterThan(80);
  await page.getByRole("button", { name: "Pausar Top 10" }).click();
  await track.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
  await page.waitForTimeout(4400);
  expect(
    await track.evaluate((el) => el.scrollWidth - el.clientWidth - el.scrollLeft),
  ).toBeLessThan(2);
  await page.getByRole("button", { name: "Retomar Top 10" }).click();
  await expect
    .poll(
      () =>
        track.evaluate((el) =>
          Math.abs(
            el.firstElementChild!.getBoundingClientRect().left - el.getBoundingClientRect().left,
          ),
        ),
      { timeout: 8000 },
    )
    .toBeLessThanOrEqual(2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Pausar Top 10" })).toHaveCount(0);
});
