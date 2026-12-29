import { test, expect } from "@playwright/test";
import { installAwards, demoWork } from "./awards.fixtures";

for (const width of [360, 390, 768, 1440]) {
  test("Avaliação na obra em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await installAwards(page);
    const writes: number[] = [];
    let mine: number | null = null;
    await page.route("**/rpc/work_rating", (r) => {
      const { p_work, p_stars } = r.request().postDataJSON();
      expect(p_work).toBe(demoWork.id);
      if (p_stars !== undefined) {
        writes.push(p_stars);
        mine = p_stars || null;
      }
      return r.fulfill({
        json: {
          mine,
          eligible: true,
          votes: mine ? 3 : 2,
          average: mine ? Number(((9 + mine) / 3).toFixed(1)) : 4.5,
        },
      });
    });
    await page.goto("/tests/cosmetics-harness.html?page=work");
    const panel = page.getByRole("region", { name: "Avaliação dos leitores" });
    const click = (name: string) => panel.getByRole("button", { name, exact: true }).click();
    await click("Avaliar");
    await expect(panel.getByText(/continua privada/)).toBeVisible();
    expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await click("5 estrelas");
    await expect(panel).toContainText("4,7");
    await expect(panel).toContainText("3 avaliações");
    await page.screenshot({ path: info.outputPath("obra.png") });
    await click("Sua nota · 5/5");
    await click("1 estrela");
    await expect(panel).toContainText("3,3");
    await click("Sua nota · 1/5");
    await click("Remover meu voto");
    await expect(panel).toContainText("2 avaliações");
    await expect(panel).toContainText("4,5");
    expect(writes).toEqual([5, 1, 0]);
  });
}
test("Obra sem votos antes da primeira leitura", async ({ page }) => {
  await installAwards(page);
  await page.route("**/rpc/work_rating", (r) =>
    r.fulfill({ json: { mine: null, average: null, votes: 0, eligible: false } }),
  );
  await page.goto("/tests/cosmetics-harness.html?page=work");
  const panel = page.getByRole("region", { name: "Avaliação dos leitores" });
  await expect(panel).toContainText("Sem avaliações");
  await expect(panel).toContainText("Conclua um capítulo");
  await expect(panel.getByRole("button")).toHaveCount(0);
});
