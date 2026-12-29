import { test, expect } from "@playwright/test";
import { installAwards, demoWork } from "./awards.fixtures";

for (const width of [360, 390, 768, 1440]) {
  test("Pacto na obra, presente e diário em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 860 });
    await installAwards(page);
    const received: number[] = [];
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/rpc/system_pacts", (r) => {
      const { p_work, p_patron, p_slot } = r.request().postDataJSON();
      if (p_work) expect(p_work).toBe(demoWork.id);
      if (p_slot) {
        expect(p_patron).toBe(2);
        received.push(p_slot);
      }
      const pact = {
        id: 2,
        mantle: "Arauto da Lua Partida",
        complete: received.includes(4),
        arts: ["Instinto Lunar", "Adaga do Crescente", "Véu de Prata", "Dança das Sete Luas"].map(
          (label, i) => ({
            slot: i + 1,
            label,
            kind: ["passive", "active", "passive", "ultimate"][i],
            current: [30, 9, 6, 30][i],
            goal: [3, 8, 3, 30][i],
            level: i < 3 || received.includes(4) ? 1 : 0,
            rarity: 4 + i,
          }),
        ),
      };
      return r.fulfill({
        json: p_work ? [pact] : [{ ...pact, id: 0, mantle: "Arquivista dos Feitos" }, pact],
      });
    });
    await page.goto("/tests/cosmetics-harness.html?page=work");
    const card = page.getByRole("region", { name: "Pacto da obra" });
    await expect(card).toContainText("Sélith");
    await card.screenshot({ path: info.outputPath("pacto.png") });
    await card.getByRole("button", { name: "Receber Dança das Sete Luas" }).click();
    await expect(card.getByRole("status")).toContainText("Classe liberada · Arauto da Lua Partida");
    await card.getByRole("link", { name: /Ver todos os pactos/ }).click();
    const journal = page.getByRole("region", { name: "Pactos divinos" });
    await expect(journal).toContainText("Aion");
    await expect(journal).toContainText("Sélith");
    expect(await journal.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
    await page.getByRole("link", { name: "Missões", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Missões permanentes" })).toBeVisible();
    expect(received).toEqual([4]);
    expect(errors).toEqual([]);
  });
}
