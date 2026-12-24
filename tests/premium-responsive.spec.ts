import { expect, test } from "@playwright/test";

for (const width of [360, 390, 768, 1440]) {
  test(`premium plans and hall fit ${width}px without hiding content`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    for (const pageName of ["plans", "hall"]) {
      await page.goto(`/tests/premium-harness.html?page=${pageName}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      if (pageName === "hall") {
        await page.screenshot({ path: `test-results/premium-overview-${width}.png`, fullPage: true });
        await page.getByRole("tab", { name: "Coleção", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Escolha o que combina com você." })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }
      await page.screenshot({ path: `test-results/premium-${pageName}-${width}.png`, fullPage: true });
    }
  });
}

test("plans retain exact catalog quotes and hide new promises before readiness", async ({ page }) => {
  await page.goto("/tests/premium-harness.html?page=plans");
  await page.getByRole("button", { name: "Assinar Eternal", exact: true }).click();
  await expect(page.getByTestId("plan-choice")).toHaveText("eternal:800");
  await page.getByRole("button", { name: "Assinar Eternal Sunshine", exact: true }).click();
  await expect(page.getByTestId("plan-choice")).toHaveText("eternal_sunshine:1300");
  await expect(page.getByText("500 Eternal Coins por ciclo pago", { exact: true })).toBeVisible();
  await page.goto("/tests/premium-harness.html?page=plans&state=unavailable");
  await expect(page.getByText("500 Eternal Coins por ciclo pago", { exact: true })).toHaveCount(0);
  await expect(page.getByText("500 Eternal Coins ao ativar a assinatura", { exact: true })).toBeVisible();
});

test("a cosmetic is redeemed only after explicit confirmation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/premium-harness.html?tab=collection");
  await page.getByRole("button", { name: "Escolher cosmético", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId("claim-count")).toHaveText("0");
  await dialog.getByRole("button", { name: "Voltar à coleção" }).click();
  await expect(page.getByTestId("claim-count")).toHaveText("0");
  await page.getByRole("button", { name: "Escolher cosmético", exact: true }).first().click();
  await dialog.getByRole("button", { name: "Confirmar escolha" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId("claim-count")).toHaveText("1");
  await expect(page.getByText("Cosmético adicionado à sua coleção.", { exact: true })).toBeVisible();
});

test("expired and completed cycles cannot issue another reward", async ({ page }) => {
  await page.goto("/tests/premium-harness.html?state=expired");
  for (const button of await page.getByRole("button", { name: "Ciclo encerrado", exact: true }).all()) await expect(button).toBeDisabled();
  await page.getByRole("tab", { name: "Coleção", exact: true }).click();
  await expect(page.getByRole("button", { name: "Escolher cosmético", exact: true })).toHaveCount(0);
  await expect(page.getByTestId("claim-count")).toHaveText("0");
  await page.goto("/tests/premium-harness.html?state=claimed");
  await expect(page.getByRole("button", { name: "Coins recebidas" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Escolhas concluídas" })).toBeDisabled();
});

test("hub loading, failure and not-yet-installed states stay actionable", async ({ page }) => {
  await page.goto("/tests/premium-harness.html?state=loading");
  await expect(page.getByLabel("Carregando seu salão")).toBeVisible();
  await expect(page.getByRole("button", { name: /Resgatar/ })).toHaveCount(0);
  await page.goto("/tests/premium-harness.html?state=error");
  await expect(page.getByRole("heading", { name: "Seu salão não carregou" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tentar novamente" })).toBeEnabled();
  await page.goto("/tests/premium-harness.html?state=unavailable");
  await expect(page.getByRole("heading", { name: "O Salão está sendo preparado." })).toBeVisible();
  await expect(page.getByRole("tablist")).toHaveCount(0);
});

test("mobile tabs support keyboard navigation and reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/premium-harness.html");
  const salon = page.getByRole("tab", { name: "Seu salão", exact: true });
  await salon.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Coleção", exact: true })).toBeFocused();
  await expect(page.getByRole("tab", { name: "Coleção", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { name: "Um mundo com a sua cor" })).toBeVisible();
  await page.goto("/tests/premium-harness.html?page=plans");
  expect(await page.locator(".premium-arch").evaluate(element => getComputedStyle(element).animationName)).toBe("none");
});

test("personalization previews are separate from applying a theme or Fagulha skin", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/tests/premium-harness.html?tab=style");
  await page.getByRole("button", { name: "Visualizar tema Eternal Royal", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByTestId("preference-choice")).toHaveText("");
  await page.getByRole("button", { name: "Aplicar tema", exact: true }).click();
  await expect(page.getByTestId("preference-choice")).toHaveText("royal:original");
  await page.getByRole("button", { name: "Celestial Eternal", exact: true }).click();
  await expect(page.getByTestId("preference-choice")).toHaveText("royal:original");
  await page.getByRole("button", { name: "Aplicar visual", exact: true }).click();
  await expect(page.getByTestId("preference-choice")).toHaveText("royal:celestial");
  await page.getByLabel("Nome da combinação").fill("Guardião da noite");
  await page.getByRole("button", { name: "Salvar combinação atual" }).click();
  await expect(page.getByText("Guardião da noite", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.screenshot({ path: "test-results/premium-personalization-360.png", fullPage: true });
});

test("theme permissions and saved profile limits remain visible on small screens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/premium-harness.html?tab=style&state=full-presets");
  await page.getByRole("button", { name: "Visualizar tema Sunshine Gold", exact: true }).click();
  await expect(page.getByRole("button", { name: "Disponível no Sunshine" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByLabel("Nome da combinação").fill("Quarto visual");
  await expect(page.getByRole("button", { name: "Salvar combinação atual" })).toBeDisabled();
  await expect(page.getByText("Você usou os espaços do seu plano.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Remover combinação Visual 1", exact: true }).click();
  await page.getByRole("button", { name: "Manter combinação", exact: true }).click();
  await expect(page.getByText("Visual 1", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remover combinação Visual 1", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remover combinação", exact: true }).click();
  await expect(page.getByRole("button", { name: "Salvar combinação atual" })).toBeEnabled();
});

test("reading retrospective shows validated counts and switches months on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/tests/premium-harness.html?tab=readings");
  await expect(page.getByRole("heading", { name: "Os mundos que você visitou" })).toBeVisible();
  await expect(page.getByLabel("Dia 1: 2 capítulos", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Dia 3: 1 capítulo", { exact: true })).toBeVisible();
  const summaries = page.locator('[aria-label="Retrospectiva de leitura"] dl');
  await expect(summaries).toContainText("Capítulos3");
  await expect(summaries).toContainText("Dias de leitura2");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.screenshot({ path: "test-results/premium-readings-360.png", fullPage: true });
  const originalMonth = await page.getByLabel("Mês da retrospectiva").inputValue();
  await page.getByRole("button", { name: "Mês anterior", exact: true }).click();
  await expect(page.getByLabel("Mês da retrospectiva")).not.toHaveValue(originalMonth);
  await expect(page.getByLabel("Dia 2: 1 capítulo", { exact: true })).toBeVisible();
  await expect(summaries).toContainText("Capítulos1");
});

test("talent allocation respects budget, progress and reset", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/tests/premium-harness.html?page=hall");
  const add = page.getByRole("button", { name: /Aumentar / });
  for (let i = 0; i < 3; i++) await add.nth(i).click();
  await expect(add.first()).toBeDisabled();
  await expect(page.getByRole("button", { name: "Salvar e resgatar 3 Coins" })).toBeEnabled();
  await page.getByRole("button", { name: "Redistribuir" }).click();
  await expect(page.getByText("3 de 3 pontos livres")).toBeVisible();
});
