import { test, expect } from "@playwright/test";
for (const width of [320, 1280]) {
  test("Despertar e troca de classe em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 670 });
    const code = "lenda-da-leitura";
    let accepted = false,
      equipped = false;
    await page.route("**/rpc/eternal_system", (r) => {
      const { p_activate } = r.request().postDataJSON();
      if (p_activate !== undefined) {
        equipped = p_activate === code;
        accepted ||= equipped;
      }
      return r.fulfill({ json: [{ code, accepted, equipped }] });
    });
    await page.goto("/tests/ui-harness.html?page=system");
    await page.locator(".es-log summary").click();
    await expect(page.locator(".es-item:disabled")).toHaveCount(5);
    const item = page.locator(".es-item:enabled");
    await item.click();
    const modal = page.getByRole("dialog");
    await expect(modal).toContainText("Monarca das Mil Histórias");
    expect(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await page.getByText("Depois · Ver em Conquistas").click();
    expect(accepted).toBe(false);
    await item.click();
    await page.getByText("Aceitar despertar").click();
    await expect(modal).toContainText("Despertar concluído");
    await page.getByText("Continuar").click();
    await page.goto("/tests/ui-harness.html?page=system");
    await expect(page.locator("summary")).toContainText("Monarca das Mil Histórias");
    await page.locator("summary").click();
    await item.click();
    await page.getByText("Desequipar classe").click();
    await expect(item).toContainText("Equipar");
  });
}

test("a confirmação do capítulo abre o despertar uma vez", async ({ page }) => {
  const code = "primeiro-capitulo";
  await page.route("**/rpc/eternal_system", (r) =>
    r.fulfill({ json: [{ code, accepted: false, equipped: false }] }),
  );
  await page.goto("/tests/ui-harness.html?page=system");
  await expect(page.locator(".es-item:enabled")).toHaveCount(1);
  const notify = () =>
    page.evaluate((code) => {
      window.dispatchEvent(
        new CustomEvent("eternal:awakening", {
          detail: { userId: "fixture-reader", code },
        }),
      );
    }, code);
  await notify();
  await expect(page.getByRole("dialog")).toContainText("Portador da Centelha");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await notify();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
