import { test, expect } from "@playwright/test";

for (const width of [320, 390, 768, 1440]) {
  test("guildas sem overflow e acesso direto em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto("/tests/ui-harness.html?page=factions");
    await expect(page.getByRole("heading", { name: "Guildas Eternal" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Escolha sua guilda" })).toBeVisible();
    await expect(page.locator("article")).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const nav = page.getByRole("navigation", { name: width < 1280 ? "Navegação inferior" : "Navegação principal" });
    await expect(nav.getByRole("link", { name: "Guildas", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Missões", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Quadro de missões" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Escolha sua guilda" })).toHaveCount(0);
    await page.getByRole("button", { name: "Guerra", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Placar da guerra" })).toBeVisible();
    await page.getByRole("button", { name: "Prêmios", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Recompensas de temporada" })).toBeVisible();
  });
}

test("convite na home, confirmação explícita e cancelamento sem filiação", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/ui-harness.html?page=home");
  await expect(page.getByRole("heading", { name: "Qual será o seu estandarte?" })).toBeVisible();
  await page.getByRole("link", { name: "Escolher guilda" }).click();
  await expect(page.getByRole("heading", { name: "Escolha sua guilda" })).toBeVisible();
  await page.getByRole("button", { name: "Entrar em Lunar", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByText("Você participa de uma guilda por vez.", { exact: false })).toBeVisible();
  await expect(page.getByTestId("join-count")).toHaveText("0");
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByTestId("join-count")).toHaveText("0");
  await page.getByRole("button", { name: "Entrar em Lunar", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar entrada", exact: true }).click();
  await expect(page.getByTestId("join-count")).toHaveText("1");
  await expect(page.getByRole("heading", { name: "Ordem Lunar", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Quartel", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Guildas", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Entrar em/ })).toHaveCount(0);
  await expect(page.getByText("Para trocar de guilda, abra Quartel e depois Gestão.")).toBeVisible();
});

test("membro existente vê seu quartel; falha de filiação não permite nova escolha", async ({ page }) => {
  await page.goto("/tests/ui-harness.html?page=factions&member=yes");
  await expect(page.getByRole("button", { name: "Quartel", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "Ordem Lunar", exact: true })).toBeVisible();
  await page.goto("/tests/ui-harness.html?page=factions&membership=error");
  await expect(page.getByText("Não foi possível verificar sua guilda.", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Entrar em/ })).toHaveCount(0);
});

test("a pesquisa de guildas filtra o diretório sem mudar a filiação", async ({page})=>{
  await page.setViewportSize({width:360,height:820});
  await page.goto("/tests/ui-harness.html?page=factions");
  const field=page.getByRole("textbox",{name:"Pesquisar guildas"});
  await field.fill("luNar");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.getByRole("heading",{name:"Ordem Lunar"})).toBeVisible();
  await field.fill("não-existe");
  await expect(page.getByText("Nenhuma guilda encontrada.")).toBeVisible();
  await field.clear();
  await expect(page.locator("article")).toHaveCount(4);
  await expect(page.getByTestId("join-count")).toHaveText("0");
});

for (const width of [320, 1280]) {
  test("ateliê de guildas em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await page.route("**/rpc/guild_center", r => r.fulfill({ json: { inbox: {} } }));
    await page.route("**/rpc/guild_design", r => r.fulfill({ json: "Guilda fundada!" }));
    await page.goto("/tests/ui-harness.html?page=factions&designer=1");
    await page.getByRole("button", { name: "Fundar guilda" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Nome", { exact: true }).fill("Solar");
    await dialog.getByLabel("Sigla", { exact: true }).fill("sol");
    await dialog.getByText("Imperial", { exact: true }).click();
    await dialog.getByRole("button", { name: "Sol", exact: true }).click();
    await expect(dialog.locator(".guild-mark")).toHaveText("SOL");
    await expect(dialog.locator(".guild-mark")).toHaveAttribute("data-finish", "foil");
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await dialog.getByLabel("Lema da guilda").fill("Rumo ao sol");
    await dialog.getByLabel("Apresentação").fill("Bem-vindos");
    const request = page.waitForRequest("**/rpc/guild_design");
    await dialog.getByText("Confirmar fundação").click();
    expect((await request).postDataJSON().p_data).toMatchObject({
      icon: "sun", finish: "foil", motto: "Rumo ao sol", color: "#FBBF24", pattern: "rays",
    });
    await expect(dialog).toBeHidden();
  });
}
