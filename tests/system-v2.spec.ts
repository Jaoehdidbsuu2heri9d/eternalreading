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
      await db.exec("set role authenticated");
      await page.setViewportSize({ width, height: 900 });
      await installCosmeticShopFixture(page);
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
      await command("Herdeiro da Aurora", "Despertar · 1 pergaminho");
      await command("Herdeiro da Aurora", "Equipar");
      await expect(panel.locator("h2")).toHaveText("Herdeiro da Aurora");
      await click("Códice");
      await panel.getByRole("searchbox").fill("Dardo");
      await command("Dardo Arcano", "Aprender · 1 livro");
      await command("Dardo Arcano", "Equipar");
      await command("Dardo Arcano", "Evoluir · 1 frag.");
      await expect(card("Dardo Arcano")).toContainText("2/5");
      await click("Mochila");
      await command("Couraça", "Resgatar");
      await command("Couraça", "Equipar");
      await command("Couraça", "Evoluir · 1 pedra");
      await expect(card("Couraça")).toContainText("2/5");
      await page.goto("/tests/cosmetics-harness.html?page=rpg");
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
