import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";
for (const width of [360, 1280]) {
  test("Eternal Life " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 830 });
    await installCosmeticShopFixture(page);
    const item = {
      id: "one",
      title: "Lua",
      signature: "Estrela",
      hue: 200,
      accent: 40,
      motif: "moon",
      speed: 4,
      state: "market",
      price: 70,
      owned: false,
      mine: false,
    };
    const actions: string[] = [];
    await page.route("**/rest/v1/rpc/eternal_life", async (route) => {
      const { op } = route.request().postDataJSON();
      actions.push(op);
      const json =
        op === "studio"
          ? { balance: 500, items: [item], visiting: true, tickets: 1 }
          : op === "bonds"
            ? {
                friends: [{ name: "Lia", id: "one", peer: "two", couple: "2025-01-01" }],
                guests: [],
              }
            : op === "family"
              ? { house: null, invites: [] }
              : op === "passport"
                ? {
                    book: [1, 2].map((serial) => ({
                      serial,
                      title: "Volume " + serial,
                      slug: "obra",
                      chapters: 23,
                      finished: "2026-01-01",
                    })),
                  }
                : true;
      await route.fulfill({ json });
    });
    await page.goto("/tests/cosmetics-harness.html?page=night");
    const menu = page.getByRole("navigation", {
      name: width < 1280 ? "Navegação inferior" : "Navegação principal",
    });
    if (width < 1280) await menu.getByRole("button", { name: "Mais" }).click();
    await menu.getByRole("link", { name: "Eternal Life" }).click();
    await expect(page).toHaveURL(/\/vida$/);
    await expect(page.getByRole("heading", { name: "Eternal Life" })).toBeVisible();
    await expect(page.getByText("Pedir em casamento")).toBeVisible();
    const link = async (name: string) =>
      page.locator(".life nav").getByText(name, { exact: true }).click();
    await link("Dinastias");
    await expect(page.getByText("Fundar família")).toBeVisible();
    await link("Studio");
    await page.getByLabel("Nome do visual").fill("Eclipse");
    await page.getByText("Salvar visual").click();
    await expect.poll(() => actions.includes("save")).toBe(true);
    await link("Mercado");
    await expect(page.getByText("Trocar duplicata")).toBeVisible();
    await link("Passaporte");
    await page.getByText("Próximo →").click();
    await expect(page.getByText("Volume 2")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width + 1,
    );
    await page.goto("/tests/cosmetics-harness.html?page=night");
    const select = page.getByLabel("Eternal Nights");
    for (let i = 1; i <= 7; i++) {
      await select.selectOption(String(i));
      await expect(page.locator(".night-land svg")).toHaveCount(2);
    }
    await page.getByText("Ouvir ambiente").click();
    await page.getByText("Desligar som").click();
    await select.selectOption("0");
    await expect(page.locator(".night-land")).toHaveCount(0);
  });
}
test("Gravação, prévia, descarte e liberação do microfone", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.addInitScript(() => {
    const stream = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (options) => {
      const result = await stream(options);
      Object.assign(window, { testTrack: result.getAudioTracks()[0] });
      return result;
    };
  });
  await page.goto("/tests/cosmetics-harness.html?page=comments");
  const load = page.getByRole("button", { name: "Carregar comentários" });
  if (await load.isVisible()) await load.click();
  const record = page.getByText(/Gravar voz/).first();
  await record.click();
  await page.waitForTimeout(1100);
  await page
    .getByText(/Parar ·/)
    .first()
    .click();
  await expect(page.locator("audio").first()).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { testTrack: MediaStreamTrack }).testTrack.readyState,
      ),
    )
    .toBe("ended");
  await page.getByText("Descartar áudio").click();
  await expect(page.locator("audio")).toHaveCount(0);
});

test("Eternal Life mantém a página acessível enquanto aguarda a migração", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.route("**/rest/v1/rpc/eternal_life", (route) =>
    route.fulfill({ status: 404, json: { code: "PGRST202", message: "Function missing" } }),
  );
  await page.goto("/tests/cosmetics-harness.html?page=life");
  await expect(page.getByRole("heading", { name: "Eternal Life" })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("0089");
});
