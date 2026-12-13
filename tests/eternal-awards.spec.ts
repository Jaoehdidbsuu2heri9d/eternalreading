import { test, expect } from "@playwright/test";
import { installAwards, demoWork } from "./awards.fixtures";
const base = "/tests/cosmetics-harness.html?page=";
for (const width of [320, 360, 390, 768, 1440]) {
  test("obra e premiação cabem em " + width + "px", async ({ page }, info) => {
    await page.setViewportSize({ width, height: 980 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await installAwards(page);
    await page.goto(base + "work");
    await expect(page.getByRole("heading", { name: demoWork.title })).toBeVisible();
    await expect(page.getByRole("button", { name: "Indicar esta obra" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Começar a ler/ })).toHaveAttribute(
      "href",
      "/ler/regressor/1",
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath("work-" + width + ".png") });
    await page
      .getByRole("region", { name: "Indicação mensal" })
      .getByRole("link", { name: "The Eternal Awards" })
      .click();
    await expect(page.getByRole("heading", { name: "Placar do mês" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Ouro .*Regressor/ })).toHaveAttribute(
      "href",
      "/obra/regressor",
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath("awards-" + width + ".png"), fullPage: true });
    expect(errors).toEqual([]);
  });
}
for (const team of [false, true]) {
  test(
    team ? "admin troca a indicação com dois pontos" : "leitor confirma apenas uma indicação",
    async ({ page }) => {
      const state = await installAwards(page, { team, swap: team });
      await page.goto(base + "work");
      const action = page.getByRole("button", {
        name: team ? "Trocar indicação" : "Indicar esta obra",
      });
      await action.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toContainText(team ? "vale 2 pontos" : "vale 1 ponto");
      if (team) await expect(dialog).toContainText("A Torre das Histórias");
      await dialog.getByText("Cancelar").click();
      expect(state.calls).toEqual([]);
      await action.click();
      await dialog.getByRole("button", { name: /Confirmar/ }).click();
      await expect(page.getByText("Sua indicação", { exact: true })).toBeVisible();
      await expect(page.getByRole("region", { name: "Indicação mensal" })).toContainText(
        team ? "32 pontos" : "31 pontos",
      );
      expect(state.calls).toEqual([{ p_work: demoWork.id, p_edition: "2026-12-01" }]);
    },
  );
}
test("o fim do mês não redireciona votos para a edição seguinte", async ({ page }) => {
  const state = await installAwards(page, { stale: true });
  await page.goto(base + "work");
  await page.getByRole("button", { name: "Indicar esta obra" }).click();
  await page.getByRole("button", { name: "Confirmar indicação" }).click();
  await expect(page.getByRole("alert")).toContainText("O mês mudou");
  expect(state.voted).toBe(false);
});
test("obra continua navegável antes da instalação e filtra os não lidos", async ({ page }) => {
  await installAwards(page, { missing: true });
  await page.goto(base + "work");
  await expect(page.getByText("As indicações ainda não abriram.")).toBeVisible();
  await page.getByText("Ler sinopse completa").click();
  await expect(page.getByText("Recolher sinopse")).toBeVisible();
  const chapters = page.locator("#capitulos ul");
  const filters = page.locator("#capitulos");
  await filters.getByText("Não lidos").click();
  await filters.getByText(/Mais recentes/).click();
  await expect(chapters.getByRole("link").first()).toHaveAttribute("href", "/ler/regressor/2");
  await filters.getByRole("searchbox").fill("promessa");
  await expect(chapters.getByRole("link")).toHaveCount(1);
  await expect(chapters.getByRole("link")).toHaveAttribute("href", "/ler/regressor/3");
});
test("primeira edição vazia não exibe pódio fictício", async ({ page }) => {
  await installAwards(page, { empty: true });
  await page.goto(base + "awards");
  await expect(page.getByText("Nenhum voto nesta edição")).toBeVisible();
  await expect(page.getByRole("link", { name: "Faça a primeira indicação" })).toHaveAttribute(
    "href",
    "/explorar",
  );
});
test("destaque manual troca conteúdo e destino da Home", async ({ page }) => {
  await page.goto("/tests/ui-harness.html?page=home");
  await page.getByRole("button", { name: "Destacar Crônicas do Portal" }).click();
  await expect(page.getByRole("link", { name: "Ver obra", exact: true })).toHaveAttribute(
    "href",
    "/obra/suggested",
  );
});
