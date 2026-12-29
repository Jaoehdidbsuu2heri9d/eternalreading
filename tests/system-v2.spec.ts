import { test, expect } from "@playwright/test";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

for (const width of [360, 768, 1440]) {
  test("System V2 · ficha e progressão persistente em " + width, async ({ page }, info) => {
    test.setTimeout(45000);
    const db = new PGlite();
    try {
      const uid = "00000000-0000-4000-8000-000000000001";
      await db.exec(`create role anon;create role authenticated;create schema auth;create schema hunters;
create table auth.users(id uuid primary key);insert into auth.users values('${uid}');
create function auth.uid() returns uuid language sql as $$select '${uid}'::uuid$$;
create table chapter_reads(user_id uuid);insert into chapter_reads select '${uid}' from generate_series(1,60);
create table reader_awakenings(user_id uuid,mastery int);
create table hunters.loadouts(uid uuid,weapon text);
create table rpg_players(player uuid,role_name text);insert into rpg_players values('${uid}','mage');`);
      await db.exec(await readFile("drizzle/migrations/0091_eternal_system_v2.sql", "utf8"));
      await db.exec(
        "create function public.record_chapter_read_with_rewards(uuid) returns jsonb language sql as $$select '{}'::jsonb$$",
      );
      await db.exec(await readFile("drizzle/migrations/0092_reading_drops.sql", "utf8"));
      await db.exec("set role authenticated");
      await installCosmeticShopFixture(page);
      await page.route("**/rpc/accept_reading_drop", async (r) => {
        const { p_id } = r.request().postDataJSON();
        await db.query("select public.accept_reading_drop($1)", [p_id]);
        await r.fulfill({ json: true });
      });
      const accept = async (action = "Aceitar despertar") => {
        const modal = page.getByRole("dialog");
        await modal.getByText(action).click();
        await modal.getByText("Voltar ao RPG").click();
      };
      await page.setViewportSize({ width, height: 900 });
      const common = {
        role: "mage",
        skills: ["spark"],
        titles: [],
        total: 60,
        points: 5,
        week: 0,
        today: 0,
        world: 0,
        variety: 1,
        attack: 0,
        defense: 0,
        strike: 0,
      };
      await page.route("**/rpc/rpg_hub", (r) =>
        r.fulfill({ json: { ...common, cycle: "2026-12-07" } }),
      );
      await page.route("**/rpc/hunters_hub", (r) =>
        r.fulfill({
          json: {
            ...common,
            cycle: 60,
            week: "2026-12-07",
            power: 600,
            reads: 60,
            stars: 0,
            second: "",
            weapon: "",
            weapons: ["blade"],
            history: [],
            mastery: 0,
          },
        }),
      );
      await page.route("**/rpc/system_v2_hub", async (r) => {
        const { p_action, p_code, p_revision } = r.request().postDataJSON();
        const result = await db.query("select public.system_v2_hub($1,$2,$3) as data", [
          p_action,
          p_code,
          p_revision,
        ]);
        await r.fulfill({ json: result.rows[0]!.data });
      });
      await page.goto("/tests/cosmetics-harness.html?page=rpg");
      await page.getByRole("link", { name: "Personagem", exact: true }).click();
      const panel = page.locator(".sv2");
      const click = async (name: string) =>
        panel.getByRole("button", { name, exact: true }).click();
      const card = (text: string) => panel.locator("article").filter({ hasText: text });
      const command = async (text: string, name: string) =>
        card(text).getByRole("button", { name, exact: true }).click();
      await click("Ficha");
      await click("+1 Força");
      await expect(panel.getByText("22 pontos de atributo")).toBeVisible();
      await click("Despertar");
      await command("Herdeiro da Aurora", "Ver despertar");
      await accept();
      await command("Herdeiro da Aurora", "Equipar");
      await expect(panel.locator("h2")).toHaveText("Herdeiro da Aurora");
      await click("Códice");
      await panel.getByRole("searchbox").fill("Dardo");
      await command("Dardo Arcano", "Ver habilidade");
      await accept("Aceitar habilidade");
      await command("Dardo Arcano", "Equipar");
      await command("Dardo Arcano", "Evoluir · 1 frag.");
      await expect(card("Dardo Arcano")).toContainText("2/5");
      await click("Mochila");
      await command("Couraça", "Resgatar");
      await command("Couraça", "Equipar");
      await command("Couraça", "Evoluir · 1 pedra");
      await expect(card("Couraça")).toContainText("2/5");
      await page.goto("/tests/cosmetics-harness.html?page=rpg");
      await page.getByRole("link", { name: "Personagem", exact: true }).click();
      await click("Ficha");
      await expect(panel.getByRole("button", { name: "Dardo Arcano" })).toBeVisible();
      await expect(panel.getByRole("button", { name: /Couraça/ })).toBeVisible();
      await expect(panel.getByText("22 pontos de atributo")).toBeVisible();
      expect(await panel.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
      await panel.screenshot({ path: info.outputPath("ficha.png") });
      await click("Mochila");
      await click("Escolher arma · Arsenal Hunters ↓");
      await expect(page.locator("#hunters h3").first()).toContainText("Arsenal");
    } finally {
      await db.close();
    }
  });
}
for (const width of [320, 1280]) {
  test("Notificação do Sistema · capítulo 100 em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 640 });
    await page.route("**/rpc/eternal_system", (r) =>
      r.fulfill({ json: [{ code: "primeiro-capitulo", accepted: false, equipped: false }] }),
    );
    let count = 0;
    await page.route("**/rpc/accept_reading_drop", (r) => {
      count++;
      return r.fulfill({ json: true });
    });
    await page.goto("/tests/ui-harness.html?page=system");
    await expect(page.locator(".es-item:enabled")).toHaveCount(1);
    await page.evaluate(() => {
      const drop = {
        id: "a",
        goal: 100,
        items: [
          "Monarca do Abismo",
          "Extração Sombria",
          "Sorte Macabra",
          "Exército dos Caídos",
        ].map((name, i) => ({
          name,
          code: i === 0 ? "abyss" : "art-" + i,
          kind: i === 0 ? "class" : "active",
          rarity: 8,
        })),
      };
      for (const detail of [{ drop }, { drop }, { code: "primeiro-capitulo" }])
        window.dispatchEvent(
          new CustomEvent("eternal:awakening", { detail: { userId: "fixture-reader", ...detail } }),
        );
    });
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Monarca do Abismo");
    await expect(dialog.locator("li")).toHaveCount(3);
    expect(await dialog.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
    await page.waitForTimeout(900);
    await page.screenshot({ path: info.outputPath("abismo.png") });
    await dialog.getByText("Aceitar despertar").click();
    await dialog.getByText("Continuar lendo").click();
    await expect(dialog).toContainText("Portador da Centelha");
    expect(count).toBe(1);
  });
}

for (const width of [320, 1280]) {
  test("Sinais do Vazio · avisos e dádivas em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 645 : 800 });
    await page.route("**/rpc/eternal_system", (r) =>
      r.fulfill({ json: [{ code: "primeiro-capitulo", accepted: false, equipped: false }] }),
    );
    const accepted: string[] = [];
    await page.route("**/rpc/accept_reading_drop", (r) => {
      accepted.push(r.request().postDataJSON().p_id);
      return r.fulfill({ json: true });
    });
    await page.goto("/tests/ui-harness.html?page=system");
    await expect(page.locator(".es-item:enabled")).toHaveCount(1);
    await page.evaluate(() => {
      const skill = { code: "veil-sight", kind: "passive", name: "Visão Além do Véu", rarity: 11 };
      for (const detail of [
        { userId: "other", omen: "silence" },
        { omen: "watcher" },
        { omen: "watcher" },
        { omen: "intrusion" },
        { drop: { id: "gift", goal: 8, items: [skill] } },
        {
          drop: {
            id: "scribe",
            goal: 38,
            items: [
              { code: "veil-scribe", kind: "class", name: "Escriba das Fendas", rarity: 11 },
              { ...skill, code: "veil-ink", name: "Tinta do Infinito", kind: "active", rarity: 4 },
            ],
          },
        },
      ])
        window.dispatchEvent(
          new CustomEvent("eternal:awakening", { detail: { userId: "fixture-reader", ...detail } }),
        );
    });
    const omen = page.getByRole("status", { name: "Aviso do Sistema" });
    await expect(omen).toContainText("observando você");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.waitForTimeout(710);
    await page.screenshot({ path: info.outputPath("olho.png") });
    await omen.getByRole("button").click();
    await expect(omen).toContainText("Sistema foi invadido");
    await omen.getByRole("button").click();
    const d = page.getByRole("dialog");
    await expect(d).toContainText("Visão Além do Véu");
    await expect(d).toContainText("Nível de origem · ???");
    await expect(d.locator(".es-crystal")).toBeVisible();
    expect(await d.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await page.waitForTimeout(710);
    await page.screenshot({ path: info.outputPath("dom.png") });
    await d.getByText("Receber dádiva").click();
    await expect(d).toContainText("Habilidade adquirida");
    await d.getByText("Continuar lendo").click();
    await expect(d).toContainText("Escriba das Fendas");
    await expect(d.getByText("Aceitar classe")).toBeVisible();
    await d.getByText("Depois · Ver no RPG").click();
    await expect(d).toHaveCount(0);
    expect(accepted).toEqual(["gift"]);
  });
}
