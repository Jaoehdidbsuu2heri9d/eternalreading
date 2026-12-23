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
