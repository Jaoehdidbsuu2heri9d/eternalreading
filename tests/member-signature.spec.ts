import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture, cosmeticShopFixtures } from "./cosmetic-shop.fixtures";
const uid = "20000000-0000-4000-8000-000000000001";
const harness = "/tests/cosmetics-harness.html?page=";
const identity = {
  user_id: uid,
  plan: "eternal_sunshine",
  loyalty_name: null,
  loyalty_months: 0,
  member_frame: "auto",
  member_nick: "auto",
  member_emblem: "auto",
};
for (const width of [360, 390, 768, 1440]) {
  test("Insígnia de membro · " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 950 });
    await installCosmeticShopFixture(page);
    const member = { ...identity };
    const writes: unknown[] = [];
    await page.route("**/rpc/premium_public_identity", (r) => r.fulfill({ json: [member] }));
    await page.route("**/rpc/save_member_signature", (r) => {
      const data = r.request().postDataJSON();
      writes.push(data);
      Object.assign(member, {
        member_nick: data.p_nick,
        member_frame: data.p_frame,
        member_emblem: data.p_emblem,
      });
      return r.fulfill({ json: null });
    });
    await page.goto(harness + "inventory");
    const panel = page.locator(".member-studio");
    await panel.locator("summary").click();
    const click = async (name: string) => panel.getByRole("button", { name, exact: true }).click();
    await expect(panel.locator(".member-frame")).toHaveAttribute("data-design", "sunshine");
    for (const name of [
      "Coroa de Ametista",
      "Maré Lunar",
      "Pluma de Jade",
      "Asas do Alvorecer",
      "Dragão do Eclipse",
      "Flor de Estrela",
    ]) {
      await click(name);
      if (width === 390)
        await panel.locator(".member-sample").screenshot({ path: info.outputPath(name + ".png") });
    }
    await click("Combinar os três");
    await click("Nick");
    await click("Eclipse Flame");
    await click("Emblema");
    await click("Coroa");
    expect(writes).toHaveLength(0);
    await panel.screenshot({ path: info.outputPath("escolhas.png") });
    expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await click("Salvar insígnia");
    await expect(panel.getByRole("status")).toContainText("salva");
    expect(writes).toEqual([{ p_frame: "celestial", p_nick: "eclipse", p_emblem: "royal" }]);
    await page.goto(harness + "inventory");
    await panel.locator("summary").click();
    await expect(panel.locator(".member-frame")).toHaveAttribute("data-design", "celestial");
    await click("Restaurar padrão");
    await click("Salvar insígnia");
    await expect(panel.getByRole("status")).toContainText("salva");
    expect(writes.at(-1)).toEqual({ p_frame: "auto", p_nick: "auto", p_emblem: "auto" });
  });
}
test("Ranking usa um lote e preserva o nick de leitores sem plano", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1600 });
  await installCosmeticShopFixture(page);
  const ids = [uid, uid.slice(0, -1) + "2", uid.slice(0, -1) + "3", uid.slice(0, -1) + "4"];
  await page.route("**/rpc/reading_leaderboard", (r) =>
    r.fulfill({
      json: ids.map((user_id, i) => ({
        user_id,
        username: "leitor" + i,
        display_name: "Leitor " + i,
        level: 10,
        xp: 100,
        chapters_read: 90 - i,
      })),
    }),
  );
  const requests: string[][] = [];
  await page.route("**/rpc/premium_public_identity", (r) => {
    requests.push(r.request().postDataJSON().p_ids);
    return r.fulfill({
      json: ids.map((user_id, i) => ({
        ...identity,
        user_id,
        plan: i === 0 ? "eternal_sunshine" : i === 3 ? "eternal" : "free",
      })),
    });
  });
  await page.goto(harness + "ranking");
  const rows = page.locator(".ranking-entry");
  await expect(rows.locator(".member-ink")).toHaveCount(2);
  await expect(rows.locator(".member-frame")).toHaveCount(2);
  await expect(rows.locator(".member-frame").first()).toHaveAttribute("data-design", "sunshine");
  await expect(rows.locator(".member-frame").last()).toHaveAttribute("data-design", "royal");
  expect(requests).toEqual([ids]);
});
test("Eternal permite testar Sunshine, apenas grava opções incluídas", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/rpc/premium_public_identity", (r) =>
    r.fulfill({ json: [{ ...identity, plan: "eternal" }] }),
  );
  await page.goto(harness + "inventory");
  const panel = page.locator(".member-studio");
  await panel.locator("summary").click();
  await panel.getByText("Asas do Alvorecer").click();
  await expect(panel.getByRole("link", { name: "Ver Eternal Sunshine" })).toHaveAttribute(
    "href",
    "/planos",
  );
  await expect(panel.getByRole("button", { name: "Salvar insígnia" })).toHaveCount(0);
  await panel.getByText("Maré Lunar").click();
  await expect(panel.getByRole("button", { name: "Salvar insígnia" })).toBeEnabled();
  await expect(panel.locator(".member-orbit")).toHaveCSS("animation-name", "none");
});

test("Perfil exibe a combinação salva e mantém o identificador", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 840 });
  await installCosmeticShopFixture(page);
  await page.route("**/rpc/public_profile_by_username", (r) =>
    r.fulfill({
      json: [
        {
          id: uid,
          username: "leitora_teste",
          display_name: "Leitora de teste",
          level: 1,
          xp: 0,
          plan: "eternal_sunshine",
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
    }),
  );
  await page.route("**/rpc/premium_public_identity", (r) =>
    r.fulfill({
      json: [
        { ...identity, member_frame: "eclipse", member_nick: "aurora", member_emblem: "abyss" },
      ],
    }),
  );
  await page.goto(harness + "profile");
  await expect(page.locator(".member-frame[data-design=eclipse]").first()).toBeVisible();
  await expect(page.locator(".member-ink").first()).toHaveText("Leitora de teste");
  await expect(page.locator(".member-mark").first()).toBeVisible();
  await expect(page.getByText("@leitora_teste", { exact: true }).first()).toBeVisible();
});

test("Automático respeita o inventário e a prévia não desequipa itens", async ({ page }) => {
  const frame = cosmeticShopFixtures.find((item) => item.kind === "frame")!;
  const state = await installCosmeticShopFixture(page, {
    ownedIds: [frame.id],
    equippedIds: [frame.id],
  });
  await page.route("**/rpc/premium_public_identity", (r) => r.fulfill({ json: [identity] }));
  await page.goto(harness + "inventory");
  const panel = page.locator(".member-studio");
  await panel.locator("summary").click();
  await panel.getByText("Flor de Estrela").click();
  await expect(panel.locator(".member-frame")).toHaveAttribute("data-design", "celestial");
  await panel.getByText("Automático", { exact: true }).click();
  await expect(panel.locator(".member-frame")).toHaveCount(0);
  expect(state.equipment).toHaveLength(0);
});
