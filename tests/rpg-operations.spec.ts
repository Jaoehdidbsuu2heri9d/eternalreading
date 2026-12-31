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
      bossBonus: 0,
      raidPct: 0,
      baseStrike: 10,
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
    await page.route("**/rest/v1/profiles?*", (route) =>
      route.fulfill({
        json: {
          id: "20000000-0000-4000-8000-000000000001",
          username: "leitora_teste",
          display_name: "Leitora de teste",
          xp: 87286,
          level: 30,
        },
      }),
    );
    await page.route("**/rpc/eternal_system", (route) =>
      route.fulfill({ json: [{ code: "leitor-curioso", accepted: true, equipped: true }] }),
    );
    await page.route("**/rpc/class_progress", (route) =>
      route.fulfill({
        json: [
          {
            code: "leitor-curioso",
            mastery: 1,
            branch: "sage",
            used: 4,
            skill: 1,
            works: 2,
            books: 1,
            chapters: 12,
            pages: 6,
          },
        ],
      }),
    );
    await page.goto("/tests/cosmetics-harness.html?page=rpg");
    const status = page.getByRole("region", { name: "Status" });
    const menu = page.getByRole("navigation", { name: "Seções do RPG" });
    const open = (name: string) => menu.getByRole("link", { name, exact: true }).click();
    await expect(menu.getByRole("link")).toHaveCount(6);
    const world = page.getByRole("navigation", { name: "Mundo e mercado" });
    await expect(world.getByRole("link")).toHaveCount(4);
    await expect(world.getByRole("link", { name: "Mercado Negro" })).toBeVisible();
    expect(await world.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(page.locator(".sv2, .hunters, .skill-map, .rpg-scene")).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("resumo.png") });
    await expect(status).toContainText("Batedor do Véu");
    await expect(status).toContainText("Ascendente · Sábio");
    await expect(status).toContainText("Classe por escolher");
    await expect(status).toContainText("Leitora de teste");
    await expect(status.getByRole("progressbar", { name: "Experiência no nível" })).toHaveAttribute(
      "aria-valuenow",
      "54",
    );
    await status.getByText("Definir classe").click();
    await expect(page).toHaveURL(/#rpg-classes$/);
    await page.getByRole("button", { name: "Arquimago", exact: true }).click();
    await page.getByRole("button", { name: "Escolher classe" }).click();
    await expect(page.getByRole("button", { name: "Classe ativa" })).toBeVisible();
    await page.getByRole("link", { name: "Habilidades", exact: true }).click();
    await expect(menu.locator('[data-current="true"]')).toHaveText("Classes");
    await expect(world.locator('[data-current="true"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Aura/ })).toBeDisabled();
    await page.getByRole("button", { name: /^Brasão/ }).click();
    await expect(page.getByRole("dialog")).toContainText("Saldo após aprender");
    await page.getByText("Cancelar", { exact: true }).click();
    expect(hero.points).toBe(1);
    await expect(page.getByRole("button", { name: /Meteoro/ })).toBeDisabled();
    await page.locator(".skill-map").screenshot({ path: info.outputPath("tree.png") });
    await page.getByRole("button", { name: /^Brasão/ }).click();
    await page.getByText("Aprender por 1 ponto").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await open("Classes");
    await expect(page.locator(".rpg-crest")).toHaveAttribute("data-skills", "sigil");
    await open("Resumo");
    await expect(status).toContainText("Arquimago · Desperto");
    await open("Classes");
    await page.getByRole("button", { name: "Monarca", exact: true }).click();
    await open("Resumo");
    await expect(status).toContainText("Arquimago · Desperto");
    await status.screenshot({ path: info.outputPath("status.png") });
    await status.getByText("Habilidades").click();
    await expect(status).toContainText("Habilidades · 1/12");
    await status.getByText("Missões", { exact: true }).click();
    await expect(status).toContainText("Leia 3 capítulos");
    await status.getByText("Ver missões e recompensas").click();
    await expect(page.locator("#rpg-missions")).toBeFocused();
    await page.screenshot({ path: info.outputPath("rpg.png") });
    await open("Batalhas");
    await page.getByRole("link", { name: "Cerco", exact: true }).click();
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
    await page.route("**/eternal-version.json*", r => r.fulfill({ json: { version: 1798716655542 } }));
    await page.route("**/rpc/admin_live_updates", r => {
      expect(r.request().postDataJSON()).toEqual({ p_build: 1798716655542 });
      return r.fulfill({ json: { current: 11, older: 3, older_web: 1, older_app: 2, unknown: 4, sampled: new Date().toISOString() } });
    });
    await page.goto("/tests/cosmetics-harness.html?page=operations");
    await page.getByText(/Eternal Live Update/).click();
    await page.getByRole("button", { name: "Consultar versões" }).click();
    await expect(page.getByText("Versão antiga 3")).toBeVisible();
    await expect(page.getByText("Sem identificação 4")).toBeVisible();
    await expect(page.getByText(/no site · 1 .*no app · 2/)).toBeVisible();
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

test("Anomalia Eterna exibe a vida coletiva e permite resgatar vitórias anteriores", async ({
  page,
}, info) => {
  await installCosmeticShopFixture(page);
  await page.route("**/rpc/rpg_hub", (route) =>
    route.fulfill({
      json: {
        role: null,
        cycle: "2026-10-05",
        skills: [],
        titles: [],
        points: 0,
        today: 1,
        total: 4,
        week: 4,
        world: 10,
        variety: 1,
        attack: 0,
        defense: 0,
        strike: 0,
      },
    }),
  );
  const claims: number[] = [];
  await page.route("**/rpc/eternal_anomaly", (route) => {
    const id = route.request().postDataJSON().p_claim;
    if (id) claims.push(id);
    return route.fulfill({
      json: {
        id: 8,
        boss: "Varkhos, o Devorador de Páginas",
        state: "active",
        refresh: 900,
        endsAt: "2027-01-01T12:00:00Z",
        fighters: 123,
        hp: 500,
        maximum: 900,
        damage: 76,
        hits: 5,
        claimed: false,
        pending: claims.length ? [] : [{ id: 6, boss: "Nix", coins: 14 }],
      },
    });
  });
  await page.goto("/tests/cosmetics-harness.html?page=rpg");
  await page.getByText("Resgatar prêmio da invasão").click();
  const panel = page.getByRole("region", { name: "Anomalia Eterna" });
  await expect(panel).toContainText("500 / 900");
  await expect(panel).toContainText("Dano causado · 76");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    if (width === 320 || width === 1440)
      await panel.screenshot({ path: info.outputPath("anomaly-" + width + ".png") });
  }
  const claim = panel.getByRole("button", { name: /Resgatar 14 Eternal Coins/ });
  await claim.click();
  await expect(panel).toContainText("Recompensa creditada");
  await expect(claim).toHaveCount(0);
  expect(claims).toEqual([6]);
});
