import { expect, test, type Page } from "@playwright/test";
import { cosmeticShopFixtures, installCosmeticShopFixture } from "./cosmetic-shop.fixtures";
import { installAwards, demoWork } from "./awards.fixtures";

const base = "/tests/cosmetics-harness.html?page=";
const frame = {
  ...cosmeticShopFixtures[7]!,
  name: "Dragão da aurora",
  slug: "ascensao-dragon",
  preview: "#52e6c1",
  effect: null,
  collection_slug: "baile-do-eclipse",
  coin_price: 0,
};
const bird = {
  ...frame,
  id: cosmeticShopFixtures[8]!.id,
  slug: "ascensao-phoenix",
  name: "Fênix do solstício",
  preview: "#ff9860",
};
const carp = {
  ...frame,
  id: cosmeticShopFixtures[6]!.id,
  slug: "celeste-carpa",
  name: "Carpa de porcelana",
  preview: "#84cfff",
  edition_size: 500,
  stock: 498,
};
const effect = { ...cosmeticShopFixtures[0]!, collection_slug: "baile-do-eclipse" };
async function setup(page: Page) {
  const stock = [frame, bird, carp, effect];
  const state = await installCosmeticShopFixture(page, {
    ownedIds: stock.map((i) => i.id),
    equippedIds: [frame.id, effect.id],
  });
  const store = {
    wishes: [] as string[],
    reads: 528,
    frames: { [carp.id]: { number: 2, tuning: null } },
    presets: [] as { name: string; items: string[]; tuning: unknown }[],
  };
  const saved: Record<string, unknown>[] = [];
  await page.route("**/rest/v1/cosmetics?*", (r) =>
    r.fulfill({
      json: stock.filter((c) => c.kind === "frame" || !r.request().url().includes("kind=eq.frame")),
    }),
  );
  await page.route("**/rpc/my_frame_atelier", (r) => r.fulfill({ json: store }));
  await page.route("**/rpc/atelier_sets", (r) =>
    r.fulfill({
      json: [
        {
          name: "Baile do Eclipse",
          slug: "baile-do-eclipse",
          accent: "#ffc888",
          kinds: ["frame", "effect"],
        },
      ],
    }),
  );
  await page.route("**/rest/v1/frame_wishes*", (r) => {
    const req = r.request();
    if (req.method() === "POST") store.wishes.push(req.postDataJSON().cosmetic_id);
    else if (req.method() === "DELETE") store.wishes = [];
    return r.fulfill({ status: 204 });
  });
  await page.route("**/rpc/store_outfit_preset", (r) => {
    const { p_name, p_items, p_tuning } = r.request().postDataJSON();
    store.presets.push({ name: p_name, items: p_items, tuning: p_tuning });
    return r.fulfill({ status: 204 });
  });
  await page.route("**/rest/v1/outfit_presets*", (r) => {
    store.presets = [];
    return r.fulfill({ status: 204 });
  });
  await page.route("**/rpc/apply_styled_outfit", (r) => {
    saved.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  return { state, store, saved };
}
for (const width of [360, 390, 768, 1440])
  test("comparação e desejos em " + width + " px", async ({ page }, info) => {
    await page.setViewportSize({ width, height: 888 });
    const { state } = await setup(page);
    await page.goto(base + "frames");
    await expect(page.getByText("Nº 002 / 500")).toBeVisible();
    await page.getByRole("button", { name: "Desejos · Dragão da aurora" }).click();
    const filter = page.getByRole("button", { name: "Lista de desejos" });
    await expect(page.getByRole("button", { name: "Desejos · Dragão da aurora" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await filter.click();
    await expect(page.locator("article")).toHaveCount(1);
    const button = page.getByRole("button", { name: "Comparar molduras" });
    await button.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator('[data-guardian="dragon"][data-stage="3"]')).toBeVisible();
    await expect(dialog.locator('[data-guardian="bird"]')).toBeVisible();
    await expect(dialog.getByLabel("Moldura 2")).toBeVisible();
    await dialog.getByLabel("Moldura 2").selectOption(carp.id);
    await expect(dialog.locator('[data-guardian="carp"]')).toBeVisible();
    await expect
      .poll(() =>
        dialog
          .locator(".guardian-track")
          .first()
          .evaluate((n) => n.getAnimations().some((anim) => anim.playState === "running")),
      )
      .toBe(true);
    await page.screenshot({ path: info.outputPath("compare-" + width + ".png") });
    expect(await dialog.evaluate((n) => n.scrollWidth <= n.clientWidth + 1)).toBe(true);
    await dialog.getByRole("button", { name: "Pausar animações" }).click();
    await expect(dialog.locator("[data-travel=true]")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
    expect(state.purchases).toEqual([]);
    expect(state.equipment).toEqual([]);
  });
test("lista de desejos da loja persiste entre páginas e permite remover", async ({ page }) => {
  await setup(page);
  await page.goto(base + "shop");
  await page.getByRole("button", { name: "Desejos · Aurora Boreal" }).click();
  await expect(page.getByRole("button", { name: "Desejos · Aurora Boreal" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.goto(base + "shop");
  await page.getByRole("button", { name: "Lista de desejos" }).click();
  await expect(page.getByRole("button", { name: "Desejos · Aurora Boreal" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Desejos · Aurora Boreal" }).click();
  await expect(page.getByRole("button", { name: "Desejos · Aurora Boreal" })).toHaveCount(0);
});
test("ajustes e conjunto com salvar, trocar e remover visual", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { saved, store } = await setup(page);
  await page.goto(base + "inventory");
  await page.getByRole("button", { name: "Montar visual" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/Conjunto completo!/)).toBeVisible();
  await expect(dialog.locator("[data-set]")).toBeVisible();
  await dialog.locator("#outfit-effect").selectOption("");
  await expect(dialog.locator("[data-set]")).toHaveCount(0);
  await dialog.getByLabel("Cor dos efeitos").fill("#11bbbb");
  await dialog.getByLabel("Velocidade").press("End");
  await dialog.getByLabel("Intensidade").press("Home");
  await expect
    .poll(() =>
      dialog.locator(".guardian-track").evaluate((n) => n.getAnimations()[0]?.playbackRate),
    )
    .toBe(2);
  expect(await dialog.evaluate((n) => n.scrollWidth <= n.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath("editor.png") });
  await dialog.getByLabel(/Guardar combinação/).fill("Jade");
  await dialog.getByRole("button", { name: "Guardar sem equipar" }).click();
  await expect(dialog.getByText(/Combinação guardada/)).toBeVisible();
  expect(saved.length).toBe(0);
  await dialog.getByRole("button", { name: "Salvar visual" }).click();
  await expect(dialog).toBeHidden();
  expect(saved[0]).toMatchObject({
    p_frame: frame.id,
    p_items: [frame.id],
    p_tuning: { color: "#11bbbb", speed: 2, intensity: 0.25 },
  });
  await page.getByRole("button", { name: "Usar visual Jade" }).click();
  await expect.poll(() => saved.length).toBe(2);
  await page.getByRole("button", { name: "Excluir visual Jade" }).click();
  await page.getByRole("button", { name: "Confirmar exclusão" }).click();
  await expect.poll(() => store.presets.length).toBe(0);
});
test("visita a perfil com edição numerada e conjunto completo respeita movimento reduzido", async ({
  page,
}, info) => {
  await setup(page);
  await page.route("**/rpc/public_profile_by_username", (r) =>
    r.fulfill({
      json: [
        {
          id: "20000000-0000-4000-8000-000000000002",
          username: "leitora_teste",
          display_name: "Leitora",
          plan: "free",
          xp: 0,
          level: 1,
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
    }),
  );
  await page.route("**/rest/v1/user_cosmetics?*", (r) =>
    r.fulfill({ json: [{ cosmetic: carp, edition_no: 2 }, { cosmetic: effect }] }),
  );
  await page.goto(base + "profile");
  await expect(page.getByText("Conjunto completo · Baile do Eclipse")).toBeVisible();
  await expect(page.getByText(/Nº 002/)).toBeVisible();
  await expect(page.locator(".ceremony-entrance")).toBeVisible();
  await expect(page.locator(".profile-ceremony")).toHaveAttribute("data-play", "true");
  await page.screenshot({ path: info.outputPath("profile.png") });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".ceremony-entrance")).toBeHidden();
  await expect(page.locator(".profile-ceremony")).toHaveAttribute("data-play", "false");
});
test("o resgate de manhwa usa a obra da página e não equipa automaticamente", async ({ page }) => {
  await installAwards(page);
  const calls: unknown[] = [];
  await page.route("**/rpc/manhwa_frame", (r) => {
    const args = r.request().postDataJSON();
    calls.push(args);
    return r.fulfill({
      json: {
        slug: "obra-d-" + demoWork.id.replaceAll("-", ""),
        preview: "#cba899",
        animation: "drift",
        ready: true,
        owned: args.p_claim,
      },
    });
  });
  await page.goto(base + "work");
  await page.getByRole("button", { name: "Resgatar moldura" }).click();
  await expect(page.getByRole("link", { name: "Ver no inventário" })).toHaveAttribute(
    "href",
    "/personalizar#moldura-obra-d-" + demoWork.id.replaceAll("-", ""),
  );
  const work = {
    ...frame,
    id: "40000000-0000-4000-8000-000000000001",
    slug: "obra-d-" + demoWork.id.replaceAll("-", ""),
    name: demoWork.title,
    frame_work_id: demoWork.id,
    in_shop: false,
    availability: "exclusive",
  };
  await page.route("**/rest/v1/user_cosmetics?*", (r) =>
    r.fulfill({ json: [{ cosmetic_id: work.id, equipped: false, work }] }),
  );
  await page.getByRole("link", { name: "Ver no inventário" }).click();
  await expect(page.getByRole("tab", { name: "Meus Cosméticos" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("button", { name: "Prévia de " + demoWork.title })).toBeVisible();
  expect(calls).toEqual([
    { p_manga: demoWork.id, p_claim: false },
    { p_manga: demoWork.id, p_claim: true },
  ]);
});

test("prévia da evolução não muda a fase ativa nem o inventário", async ({ page }) => {
  const { state, store } = await setup(page);
  await page.goto(base + "frames");
  await page.getByRole("button", { name: "Ver Dragão da aurora", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const stage = dialog.getByLabel("Prévia da evolução");
  for (const number of [0, 1, 2, 3, 4]) {
    await stage.selectOption(String(number));
    await expect(dialog.locator("[data-guardian]")).toHaveAttribute("data-stage", String(number));
  }
  await stage.selectOption("");
  await expect(dialog.locator("[data-guardian]")).toHaveAttribute("data-stage", "3");
  expect(store.reads).toBe(528);
  expect(state.purchases).toEqual([]);
  expect(state.equipment).toEqual([]);
});

test("o catálogo anterior continua acessível antes da migração de banco", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.route("**/rpc/my_frame_atelier", (r) =>
    r.fulfill({ status: 404, json: { code: "PGRST202", message: "function not found" } }),
  );
  await page.route("**/rest/v1/cosmetics?*", (r) =>
    r.request().url().includes("frame_work_id")
      ? r.fulfill({ status: 400, json: { code: "42703", message: "column not found" } })
      : r.fallback(),
  );
  await page.goto(base + "frames");
  await expect(page.getByRole("button", { name: "Ver Moldura Sakura", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lista de desejos" })).toHaveCount(0);
});
