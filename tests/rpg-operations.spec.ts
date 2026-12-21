import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";
for (const width of [360, 1280]) {
  test("RPG, invasão e indicadores em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 920 });
    await installCosmeticShopFixture(page);
    const hero = {
      role: null as string | null,
      cycle: "2026-10-05",
      skills: [] as string[],
      titles: [],
      points: 1,
      today: 4,
      total: 12,
      week: 7,
      world: 315,
      variety: 2,
      opponent: "moon",
      opponentName: "Lua",
      attack: 22,
      defense: 12,
      strike: 10,
      sent: 0,
    };
    await page.route("**/rpc/rpg_hub", (route) => {
      const { p_action, p_code } = route.request().postDataJSON();
      if (p_action === "class") hero.role = p_code;
      if (p_action === "skill") {
        hero.points--;
        hero.skills.push(p_code);
      }
      if (p_action === "raid") hero.sent = hero.strike;
      return route.fulfill({ json: hero });
    });
    await page.goto("/tests/cosmetics-harness.html?page=rpg");
    await page.getByRole("button", { name: "Arquimago", exact: true }).click();
    await page.getByRole("button", { name: "Escolher classe" }).click();
    await expect(page.getByRole("button", { name: /Aura/ })).toBeDisabled();
    await page.getByRole("button", { name: /Brasão/ }).click();
    await expect(page.locator(".rpg-crest")).toHaveAttribute("data-skills", "sigil");
    await page.screenshot({ path: info.outputPath("rpg.png") });
    await page.getByRole("button", { name: /Invadir/ }).click();
    await expect(page.getByText(/Investida enviada/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.route("**/rpc/admin_operations", (r) =>
      r.fulfill({
        json: {
          online: 6,
          scheduled: 2,
          errors: [],
          storage: { original: 1e6, stored: 8e5, files: 1 },
          dropoff: [],
        },
      }),
    );
    await page.route("**/api/public/media/_usage*", (r) =>
      r.fulfill({
        json: {
          bytes: 5e9,
          objects: 1000,
          next: r.request().url().includes("cursor") ? null : "second",
        },
      }),
    );
    await page.goto("/tests/cosmetics-harness.html?page=operations");
    await expect(page.getByText(/6 leitores ativos/)).toBeVisible();
    await page.getByText("Medir armazenamento").click();
    await expect(page.getByText(/2000 objetos/)).toContainText("10.000 GB");
    await expect(page.getByText(/economia de/)).toContainText("20.0%");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

test("lote ordena, avisa sobre páginas faltantes e espaça os horários", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.route("**/rest/v1/chapters?*", (r) => r.fulfill({ json: [] }));
  await page.goto("/tests/cosmetics-harness.html?page=schedule");
  await page.locator('input[type="file"]').evaluate((input) => {
    const files = new DataTransfer();
    for (const n of [2, 1])
      for (const i of [1, 3]) {
        const f = new File([new Uint8Array([255, 216, 255, n, i])], i + ".jpg");
        Object.defineProperty(f, "webkitRelativePath", { value: "obra/" + n + "/" + i + ".jpg" });
        files.items.add(f);
      }
    (input as HTMLInputElement).files = files.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await expect(page.getByText(/Salto de 1 para 3/)).toHaveCount(2);
  await page.getByText("Programar capítulos em sequência").click();
  await page.getByLabel("Primeira publicação").fill("2039-07-02T08:00");
  await page.getByLabel("Intervalo em minutos").fill("45");
  await page.getByText("Aplicar horários").click();
  await expect(page.getByLabel("Agendar capítulo 1")).toHaveValue("2039-07-02T08:00");
  await expect(page.getByLabel("Agendar capítulo 2")).toHaveValue("2039-07-02T08:45");
  await page.getByText("Limpar horários").click();
  await expect(page.getByLabel("Agendar capítulo 2")).toHaveValue("");
});
