import { test, expect } from "@playwright/test";

for (const width of [320, 375, 390, 768, 1024, 1440]) {
  test("home editorial sem overflow em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/tests/ui-harness.html?page=home");
    await expect(page.getByRole("heading", { name: "Olá, Leitor de teste" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "O Regressor e a Santa Cega" })).toBeVisible();
    await expect(page.locator("[data-home-section=resume]").getByRole("heading", { name: "Continue lendo" })).toBeVisible();
    const order = await page.locator("[data-home-section]").evaluateAll(els => els.map(el => el.getAttribute("data-home-section")));
    expect(order).toEqual(["spotlight","resume","updates","trending","discover","journey"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await expect(page.getByRole("navigation", { name: "Atalhos da Home" }).getByRole("link", { name: "Guildas", exact: true })).toBeVisible();
    await page.screenshot({ path: "test-results/home-" + width + ".png", fullPage: true });
  });
}

test("alternar lançamentos e acessar coleções separadas sem perder links de leitura e catálogo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/ui-harness.html?page=home");
  const releases = page.locator("[data-home-section=updates]");
  const discovery = page.locator("[data-home-section=discover]");
  await expect(releases.getByText("Cap. 12", { exact: true })).toBeVisible();
  await releases.getByRole("button", { name: "Obras que sigo" }).click();
  await expect(releases.getByText("Cap. 5 · Não lido")).toBeVisible();
  await expect(releases.getByRole("link", { name: /A Biblioteca de Todos os Mundos/ })).toHaveAttribute("href", "/ler/reading/5");
  await releases.getByRole("button", { name: "Recentes" }).click();
  await expect(releases.getByText("Cap. 12", { exact: true })).toBeVisible();
  await expect(discovery.getByRole("heading", { name: "Recomendado para você" })).toBeVisible();
  await expect(discovery.getByRole("heading", { name: "Sua lista para depois" })).toBeVisible();
  await expect(discovery.getByRole("heading", { name: "Joias escondidas" })).toBeVisible();
  await expect(discovery.getByRole("link", { name: "Ver obra: Crônicas do Portal" })).toHaveAttribute("href", "/obra/suggested");
  await expect(discovery.getByRole("link", { name: /A Torre das Histórias/ })).toHaveAttribute("href", "/obra/planned");
  await expect(discovery.getByRole("link", { name: /O Cavaleiro da Lua/ })).toHaveAttribute("href", "/obra/discovery");
  await expect(discovery.getByRole("group", { name: "Coleções de descoberta" })).toHaveCount(0);
  await expect(page.locator("[data-home-section=resume]").getByRole("link", { name: /A Biblioteca de Todos os Mundos/ })).toHaveAttribute("href", "/ler/reading/4");
});

for (const state of ["empty", "error", "loading"]) {
  test("home tem estados explícitos: " + state, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto("/tests/ui-harness.html?page=home&homeState=" + state);
    await expect(page.getByRole("heading", { name: "Sua próxima leitura" })).toBeVisible();
    if (state === "empty") {
      await expect(page.getByText("Novas histórias em breve.")).toBeVisible();
      await expect(page.locator("[data-home-section=resume]")).toHaveCount(0);
    } else if (state === "error") {
      await expect(page.locator("[data-home-section=spotlight]").getByRole("button", { name: "Tentar novamente" })).toBeVisible();
    } else {
      await expect(page.locator("[data-home-section=spotlight]").getByRole("status", { name: "Carregando conteúdo" })).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
test("home permanece navegável em paisagem com movimento reduzido", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/ui-harness.html?page=home");
  await expect(page.getByRole("link", { name: "Ver obra", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

for (const width of [320, 390, 768, 1440]) {
  for (const count of [1, 2, 3, 4]) {
    test("descobertas se adaptam a " + count + " recomendações em " + width + "px", async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/tests/ui-harness.html?page=home&picks=" + count);
      const discovery = page.locator("[data-home-section=discover]");
      const grid = discovery.locator("[data-recommendation-count]");
      await expect(grid.locator(".eternal-home-recommendation")).toHaveCount(count);
      const columns = await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
      expect(columns).toBe(count === 1 ? 1 : width < 640 ? 2 : count);
      expect(await grid.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await expect(discovery.getByRole("link", { name: "Ver obra: Crônicas do Portal" })).toBeVisible();
      await expect(discovery.getByText("Combina com Fantasia").first()).toBeVisible();
      if (width === 390 || width === 1440) await discovery.screenshot({ path: "test-results/discovery-" + width + "-" + count + ".png" });
    });
  }
}
test("coleções vazias não deixam blocos fantasmas e biblioteca continua acessível", async ({ page }) => {
  await page.goto("/tests/ui-harness.html?page=home&secondary=empty&picks=1");
  await expect(page.locator("[data-discovery-shelf=planned]")).toHaveCount(0);
  await expect(page.locator("[data-discovery-shelf=hidden]")).toHaveCount(0);
  await expect(page.locator(".eternal-home-secondary-grid")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Atalhos da Home" }).getByRole("link", { name: "Biblioteca", exact: true })).toHaveAttribute("href", "/favoritos");
});
