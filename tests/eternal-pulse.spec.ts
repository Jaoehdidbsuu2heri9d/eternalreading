import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";
for (const width of [360, 1280]) {
  test("Eternal Pulse " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await installCosmeticShopFixture(page);
    const post = {
      id: "p1",
      kind: "gift",
      title: "Presente do leitor",
      body: "Uma surpresa",
      starts: "2026-01-01",
      ends: "2099-01-01",
      coins: 10,
      goal: 0,
      progress: 0,
      reactions: 0,
      seen: true,
      claimed: null as string | null,
    };
    let published = "";
    await page.route("**/rest/v1/rpc/eternal_pulse", async (route) => {
      const { op, args } = route.request().postDataJSON();
      if (op === "claim") post.claimed = new Date().toISOString();
      if (op === "create") published = args.title;
      const json =
        op === "admin"
          ? { items: [], crates: [], cosmetics: [] }
          : op === "feed"
            ? [post]
            : op === "daily"
              ? { week: 4, reads: 1, updates: 2 }
              : op === "inbox"
                ? { muted: [], items: [], unread: 0 }
                : op === "claim"
                  ? { count: 1 }
                  : true;
      await route.fulfill({ json });
    });
    await page.goto("/tests/cosmetics-harness.html?page=pulse");
    await expect(page.getByText("Presente do leitor")).toBeVisible();
    await page.getByRole("button", { name: /^Correio/ }).click();
    await page.getByRole("button", { name: "Resgatar", exact: true }).click();
    await expect(page.getByText(/Resgatado em/)).toBeVisible();
    await page.getByRole("button", { name: "Preferências", exact: true }).click();
    await page.getByLabel("Horário silencioso", { exact: false }).check();
    await page.getByText("Salvar preferências").click();
    await expect(page.getByText(/Preferências salvas/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width + 1,
    );
    await page.goto("/tests/cosmetics-harness.html?page=editor");
    await page.getByLabel("Título", { exact: true }).fill("Uma novidade");
    await page.getByLabel("Mensagem", { exact: true }).fill("Uma mensagem");
    await page.getByLabel("Término local").fill("2099-02-01T16:30");
    await page.getByText("Publicar ou agendar").click();
    await expect(page.getByText("Campanha salva.")).toBeVisible();
    expect(published).toBe("Uma novidade");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width + 1,
    );
  });
}

test("Sino agrupa capítulos e abre o presente uma vez", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await installCosmeticShopFixture(page);
  let windows = 0;
  let inboxes = 0;
  let syncs = 0;
  await page.route("**/rest/v1/rpc/radar_sync_notifications", (route) => {
    syncs++;
    return route.fulfill({ json: 0 });
  });
  const items = ["a", "b"].map((id) => ({
    id,
    title: "Novo capítulo de Eternal",
    link: "/obra/eternal",
    category: "reading",
    created_at: new Date().toISOString(),
    read: false,
  }));
  await page.route("**/rest/v1/rpc/eternal_pulse", async (route) => {
    const { op } = route.request().postDataJSON();
    if (op === "popup") windows++;
    if (op === "inbox") inboxes++;
    const json =
      op === "inbox"
        ? { items, unread: 2, popup: windows ? null : "p1" }
        : op === "feed"
          ? [
              {
                id: "p1",
                title: "Seu presente",
                body: "Uma surpresa!",
                kind: "gift",
                coins: 10,
                ends: "2099-02-01",
              },
            ]
          : true;
    await route.fulfill({ json });
  });
  await page.goto("/tests/cosmetics-harness.html?page=notices");
  await expect(page.getByRole("dialog")).toContainText("Seu presente");
  await page.keyboard.press("Escape");
  await page.getByLabel(/Notificações.*2 novas/).click();
  await expect(page.getByText(/2 avisos/)).toBeVisible();
  expect(windows).toBe(1);
  await expect.poll(() => inboxes).toBeGreaterThanOrEqual(2);
  expect(syncs).toBe(1);
});
