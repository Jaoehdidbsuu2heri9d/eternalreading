import { test, expect } from "@playwright/test";
import { installAwards } from "./awards.fixtures";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

const harness = "/tests/cosmetics-harness.html?page=";
for (const width of [360, 1280]) {
  test("Criador · trono e Asas em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 860 });
    await installCosmeticShopFixture(page);
    await page.route("**/rpc/rpg_hub", (r) =>
      r.fulfill({
        json: {
          role: null,
          cycle: "2026-10-05",
          skills: [],
          titles: [],
          points: 1,
          today: 4,
          total: 120,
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
        },
      }),
    );
    let observed = 0;
    await page.route("**/rpc/public_profiles_by_ids", (r) =>
      r.fulfill({ json: [{ id: "test", avatar_url: "/favicon.png" }] }),
    );
    let answered = false;
    let master = true,
      seat = 0;
    const user = { id: "test", name: "Lua" };
    await page.route("**/rpc/creator_hub", (r) => {
      const { op, payload } = r.request().postDataJSON();
      if (op === "answer" && payload.answer === 1) answered = true;
      if (op === "observe") observed++;
      if (op === "appoint") seat = payload.amount;
      return r.fulfill({
        json: {
          master,
          prayers: answered ? [] : [{ ...user, event: 9, boss: "Orun", answer: null }],
          seats: seat ? [{ ...user, seat, mine: !master }] : null,
          target: op === "search" ? user : null,
        },
      });
    });
    page.on("dialog", (dialog) => dialog.accept());
    const open = async () => {
      await page.goto(harness + "rpg");
      await page.getByRole("link", { name: /Constelação do Criador/ }).click();
      await expect(page.locator(".cr-seats>div")).toHaveCount(12);
    };
    await open();
    await page.locator(".cr-circle header").screenshot({ path: info.outputPath("trono.png") });
    await page.getByRole("button", { name: /Espada do Criador/ }).click();
    await expect(page.getByText(/pediu sua ajuda/)).toHaveCount(0);
    await page.getByPlaceholder("@nome exato").fill("Lua");
    await page.getByRole("button", { name: "Buscar", exact: true }).click();
    await expect(page.locator(".cr-target img").first()).toHaveAttribute("src", "/favicon.png");
    await page.getByLabel("Mensagem do Criador").fill("O céu se abriu.");
    await page.getByText("Prévia do aviso").click();
    const preview = page.getByRole("dialog");
    await expect(preview).toContainText("O Deus Eterno está observando você");
    await expect(preview).toContainText("O céu se abriu.");
    await preview.getByText("Voltar à edição").click();
    await page.getByLabel("Mensagem do Criador").fill("L".repeat(240));
    await page.getByText("Prévia do aviso").click();
    await expect(preview.locator(".cr-transmission")).toBeFocused();
    expect(
      await preview.evaluate((el) => el.scrollTop === 0 && el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await page.keyboard.press("Escape");
    expect(observed).toBe(0);
    await page.getByText("Confirmar · Observar").click();
    await expect.poll(() => observed).toBe(1);
    await page.getByRole("button", { name: "Nomear Asa", exact: true }).click();
    await page.locator(".cr-circle select").selectOption("12");
    await page.getByText("Confirmar · Nomear Asa").click();
    await expect(page.locator(".cr-seats>div").last()).toContainText("Lua");
    expect(
      await page.locator(".cr-circle").evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    master = false;
    await open();
    await expect(page.locator(".cr-circle header")).toContainText("Asa XII");
    await expect(page.getByPlaceholder("@nome exato")).toHaveCount(0);
  });
  test("Criador · entrada e moldura em " + width, async ({ page }, info) => {
    await installAwards(page);
    await page.setViewportSize({ width, height: 860 });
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
    await page.route("**/rpc/divine_marks", (r) =>
      r.fulfill({ json: { [id]: { stage: 4, pet: 0, patron: 0, creator: true } } }),
    );
    await page.goto(harness + "profile");
    await expect(page.locator(".cr-portrait")).toBeVisible();
    const intro = page.getByRole("button", { name: "Pular entrada do Criador" });
    await expect(intro).toBeVisible({ timeout: 12000 });
    await page.waitForTimeout(1450);
    await page.screenshot({ path: info.outputPath("entrada.png") });
    await intro.click();
    await page.screenshot({ path: info.outputPath("perfil.png") });
    await expect(page.getByText(/Criador · EX/)).toBeVisible();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(harness + "profile");
    await expect(page.locator(".cr-portrait")).toBeVisible();
    await expect(page.locator(".cr-arrival")).toHaveCount(0);
  });
}
