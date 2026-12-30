import { test, expect } from "@playwright/test";
import { installAwards, demoWork } from "./awards.fixtures";

const harness = "/tests/cosmetics-harness.html?page=";
for (const width of [360, 390, 768, 1440]) {
  test("Jornada divina · " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await installAwards(page);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/rpc/rpg_hub", (r) =>
      r.fulfill({
        json: {
          role: null,
          cycle: "2026-10-05",
          skills: [],
          titles: [],
          points: 1,
          today: 2,
          total: 180,
          week: 2,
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
        },
      }),
    );
    const calls: string[] = [];
    const soul = {
      total: 680,
      stage: 4,
      visions: ["choose:1", "pledge:1", "mission:1"],
      throne_offer: null as number | null,
      patron: 0,
      declined: [],
      pledged: 0,
      mastered: false,
      choices: [] as number[],
      affinity: 0,
      taint: 35,
      forbidden: false,
      cleanse: null,
      shards: 15,
      pets: [2, 4],
      companion: 4,
      bond: [0, 10, 0, 35, 0],
      offers: [true, true, true, true, false],
      bonus: 8,
      territories: [{ name: "Fantasia", winner: "Leitores", score: 110, mine: 110, held: true }],
      guild: "sky",
      authority: { 2: { mine: false, name: "Artemis" } },
      history: [{ label: "Relíquia · Sol", moment: "2026-12-30T12:00:00Z" }],
      legacy: { first: null, bosses: ["Serafim"], arts: ["Canção"], relics: null },
      portals: [{ ...demoWork, tier: 1 }],
      invasion: { live: true, boss: 3, hp: 85, mine: 4, claimed: false },
      reset: "2027-01-04",
    };
    await page.route("**/rpc/divine_system", (r) => {
      const { op, n, work } = r.request().postDataJSON();
      calls.push(op);
      if (work) {
        expect(work).toBe(demoWork.id);
        return r.fulfill({
          json: { tier: 1, progress: 3, goal: 3, mine: 3, claimed: op === "portal", reward: 1 },
        });
      }
      if (op === "choose") {
        expect(n).toBe(12);
        soul.choices.push(n % 10);
        soul.taint = 55;
      }
      if (op === "pledge") soul.patron = n;
      if (op === "mission") {
        expect(n).toBe(1);
        soul.mastered = true;
        soul.throne_offer = 3;
      }
      if (op === "authority") {
        expect(n).toBe(3);
        soul.throne_offer = null;
      }
      if (op === "equip") soul.companion = n;
      return r.fulfill({ json: soul });
    });
    await page.goto(harness + "rpg");
    await page.getByRole("link", { name: /Era das Divindades/ }).click();
    const panel = page.locator(".dv-system");
    const click = async (name: string) => panel.getByRole("button", { name, exact: true }).click();
    const fits = async () =>
      expect(await panel.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
    await expect(panel).toContainText("Transcendente");
    await expect(panel.getByText(/Ascender para/)).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Aceitar contrato" })).toHaveCount(1);
    await expect(panel.getByText("Monarca do Abismo")).toHaveCount(0);
    await fits();
    await page.screenshot({ path: info.outputPath("destino.png") });
    await panel.getByRole("button", { name: /Absorver a pena/ }).click();
    await expect(panel.getByRole("group", { name: "Confirmar escolha" })).toContainText(
      "Absorver a pena",
    );
    await click("Confirmar escolha");
    await expect(panel).toHaveAttribute("data-dark", "true");
    await panel.getByRole("button", { name: "Aceitar contrato" }).first().click();
    await click("Confirmar escolha");
    await expect(panel).toContainText("Pacto ativo");
    await expect(panel.getByText(/cidade dos espelhos/)).toHaveCount(0);
    await click("Poder");
    await expect(panel.getByText("Aceitar autoridade")).toHaveCount(0);
    await panel.getByRole("button", { name: /Destino/ }).click();
    await click("Resgatar relíquia");
    await panel.getByRole("button", { name: /Poder/ }).click();
    await expect(panel.getByText("Aceitar autoridade")).toHaveCount(1);
    await click("Aceitar autoridade");
    await click("Confirmar escolha");
    await expect(panel.getByText("Aceitar autoridade")).toHaveCount(0);
    await expect(panel).toContainText("@Artemis");
    await fits();
    await click("Familiares");
    await expect(panel.getByText(/Invocar por|Lobo lunar/)).toHaveCount(0);
    await panel.getByRole("button", { name: "Acompanhar" }).click();
    await expect(panel.getByRole("img", { name: /Fênix/ }).first()).toBeVisible();
    await fits();
    await click("Grimório");
    await expect(panel).toContainText("Relíquia · Sol");
    await expect(panel).toContainText("1. Absorver a pena");
    await fits();
    await click("Mundo");
    await expect(panel).toContainText("Sol Negro");
    await fits();
    await panel.getByRole("link", { name: /Regressor/ }).click();
    const gate = page.getByRole("region", { name: "Portal dimensional" });
    await gate.getByRole("button", { name: "Resgatar tesouro" }).click();
    await expect(gate).toContainText("Tesouro recebido");
    expect(calls).toContain("portal");
    expect(errors).toEqual([]);
  });
}

test("Aura, familiar e trono no perfil e autoridade pública no ranking", async ({ page }) => {
  await installAwards(page);
  await page.setViewportSize({ width: 390, height: 860 });
  const id = "20000000-0000-4000-8000-000000000001";
  const row = {
    id,
    user_id: id,
    username: "leitora_teste",
    display_name: "Leitora de teste",
    level: 12,
    xp: 800,
    plan: "free",
    created_at: "2026-01-01T00:00:00Z",
    chapters_read: 120,
  };
  await page.route("**/rpc/public_profile_by_username", (r) => r.fulfill({ json: [row] }));
  await page.route("**/rpc/reading_leaderboard", (r) => r.fulfill({ json: [row] }));
  await page.route("**/rpc/divine_marks", (r) =>
    r.fulfill({ json: { [id]: { stage: 4, seat: 2, pet: 4, level: 5, patron: 2, dark: true } } }),
  );
  await page.goto(harness + "profile");
  await expect(page.locator(".dv-aura .dv-pet")).toBeVisible();
  await expect(page.locator(".dv-mark")).toContainText("Corrompido");
  await page.goto(harness + "ranking");
  await expect(page.locator(".ranking-entry .dv-mark")).toContainText("Autoridade · Morte");
});

test("A invasão chega à obra e abre a aba Mundo", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-30T23:15:00Z"));
  await installAwards(page);
  await page.route("**/rpc/divine_system", (r) => {
    const op = r.request().postDataJSON().op;
    return r.fulfill({
      json:
        op === "world"
          ? { live: true, boss: 2, hp: 61, mine: 0, claimed: false }
          : { tier: 5, progress: 0, mine: 0, claimed: false, goal: 3, reward: 5 },
    });
  });
  await page.goto(harness + "work&invasion");
  await expect(page.locator(".dv-alert")).toContainText("Serafim Oco");
  await expect(page.locator(".dv-portal")).toContainText("O invasor observa esta obra");
  await expect(page.locator(".dv-alert")).toHaveAttribute("href", "/rpg#invasao");
});
