import { domains, films, isDomain } from "../src/lib/supreme";
import { relicKinds } from "../src/lib/frame-style";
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
  const burst = page.locator(".reader-profile > .ceremony-entrance");
  await expect(burst).toBeVisible();
  expect(await burst.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
  await expect(burst.locator(".impact-art")).toBeVisible();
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

async function ascension(page: Page) {
  const stock = [
    ["shadow", "Monarca das Sombras", "#b887ff"],
    ["ruby", "Imperador Carmesim", "#ff335d"],
    ["divine", "Ascensão Divina", "#ffcd77"],
    ["void", "Devorador de Universos", "#85d8ff"],
    ["phoenix", "Fênix Imortal", "#ff852e"],
    ["swords", "Soberano das Espadas", "#71efd0"],
  ].map(([slug, name, preview], i) => ({
    ...frame,
    id: cosmeticShopFixtures[i]!.id,
    slug: "aura-" + slug,
    name,
    preview,
    collection_slug: "ascensao-das-auras",
    coin_price: [3600, 2400, 3400, 3600, 2600, 2500][i],
  }));
  const state = await installCosmeticShopFixture(page, {
    ownedIds: stock.map((f) => f.id),
    equippedIds: [stock[0]!.id],
  });
  const atelier = {
    wishes: [],
    frames: {},
    presets: [{ name: "Noite", items: [stock[0]!.id], tuning: null }],
    reads: 555,
    thresholds: [0, 50, 150, 500, 1000, 2500],
  };
  await page.route("**/rest/v1/cosmetics?*", (r) => r.fulfill({ json: stock }));
  await page.route("**/rpc/my_frame_atelier", (r) => r.fulfill({ json: atelier }));
  await page.route("**/rpc/atelier_sets", (r) =>
    r.fulfill({
      json: [
        {
          name: "Ascensão das Auras",
          slug: "ascensao-das-auras",
          accent: "#bbccff",
          kinds: ["frame", "border"],
        },
      ],
    }),
  );
  await page.route("**/rpc/edit_aura_preset", (r) => {
    const { p_old, p_name, p_copy } = r.request().postDataJSON();
    const target = atelier.presets.find((p) => p.name === p_old)!;
    if (p_copy) atelier.presets.push({ ...target, name: p_name });
    else target.name = p_name;
    return r.fulfill({ status: 204 });
  });
  const edits: Record<string, unknown>[] = [];
  await page.route("**/rpc/apply_aura_outfit", (r) => {
    edits.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  return { state, edits, stock };
}
for (const width of [360, 1440])
  test("Ascensão • seis cenas, comparação e pausa em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width > 1000 ? 1280 : 930 });
    const { state } = await ascension(page);
    await page.goto(base + "frames");
    const grid = page.locator("article svg.ascendant");
    await expect(grid).toHaveCount(6);
    await grid.first().scrollIntoViewIfNeeded();
    await expect(grid.first()).toHaveAttribute("data-running", "true");
    await expect(grid.first()).toHaveAttribute("data-level", "3");
    const ids = await grid.locator("defs [id]").evaluateAll((nodes) => nodes.map((n) => n.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(
      await grid.evaluateAll(
        (nodes) => nodes.filter((n) => n.getAttribute("data-running") === "true").length,
      ),
    ).toBeLessThanOrEqual(width < 640 ? 3 : 6);
    await page
      .locator("article")
      .first()
      .evaluate((el) =>
        window.scrollBy({ top: el.getBoundingClientRect().top - 75, behavior: "instant" }),
      );
    await page.screenshot({ path: info.outputPath("auras-" + width + ".png") });
    await page.getByRole("button", { name: "Comparar molduras" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator(".ascendant")).toHaveCount(2);
    await expect(dialog.getByText("No inventário")).toHaveCount(2);
    await dialog.getByLabel("Moldura 2").selectOption({ label: "Ascensão Divina" });
    await page.screenshot({ path: info.outputPath("comparacao-" + width + ".png") });
    await dialog.getByRole("button", { name: "Ver e equipar" }).first().click();
    await dialog.getByLabel("Prévia da evolução").selectOption("5");
    await expect(dialog.locator(".aa-corona")).toBeVisible();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(dialog.locator("svg.ascendant")).toHaveAttribute("data-live", "false");
    expect(
      await dialog
        .locator("svg.ascendant")
        .evaluate((n) => n.getAnimations({ subtree: true }).length),
    ).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(state.purchases).toEqual([]);
    expect(state.equipment).toEqual([]);
  });
test("Ascensão • editar, duplicar e aplicar apenas uma fase desbloqueada", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { edits } = await ascension(page);
  await page.goto(base + "inventory");
  await page.getByRole("button", { name: "Duplicar" }).click();
  await page.getByLabel("Novo nome do visual").fill("Dia");
  await page.getByRole("button", { name: "Criar cópia" }).click();
  await expect(page.getByRole("button", { name: "Usar visual Dia" })).toBeVisible();
  await page.getByRole("button", { name: "Ver e ajustar" }).first().click();
  const d = page.getByRole("dialog");
  await d.getByRole("button", { name: "Reproduzir entrada" }).click();
  await expect(d.locator("[data-arrival=shadow]")).toBeVisible();
  await expect(d.locator("option[value='5']")).toBeDisabled();
  await d.getByLabel("Fase da moldura").selectOption("1");
  await expect(d.locator("svg.ascendant")).toHaveAttribute("data-level", "1");
  await d.getByRole("button", { name: "Paleta Jade" }).click();
  await d.getByLabel("Velocidade").press("End");
  await d.getByLabel("Intensidade").press("Home");
  expect(edits.length).toBe(0);
  await page.screenshot({ path: info.outputPath("editor-auras.png") });
  await d.getByRole("button", { name: "Salvar visual", exact: true }).click();
  await expect.poll(() => edits.length).toBe(1);
  expect(edits[0]?.["p_tuning"]).toMatchObject({
    color: "#46efd4",
    stage: 1,
    speed: 1.5,
    intensity: 0,
  });
});

for (const own of [true, false])
  test(
    "Ascensão • perfil e repetição da entrada " + (own ? "próprio" : "visitado"),
    async ({ page }, info) => {
      const { stock } = await ascension(page);
      const width = own ? 768 : 360;
      await page.setViewportSize({ width, height: 920 });
      const id = "20000000-0000-4000-8000-00000000000" + (own ? 1 : 2);
      await page.route("**/rpc/public_profile_by_username", (r) =>
        r.fulfill({
          json: [
            {
              id,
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
      await page.route("**/rpc/equipped_frame_stage", (r) => r.fulfill({ json: 5 }));
      await page.route("**/rest/v1/user_cosmetics?*", (r) =>
        r.fulfill({
          json: [
            { cosmetic: stock[2] },
            {
              cosmetic: {
                ...stock[0],
                kind: "border",
                effect: { style: "orbit", speed: 1, intensity: 0.8, size: 1 },
              },
            },
          ],
        }),
      );
      await page.goto(base + "profile");
      await expect(page.locator(".reader-identity .ascendant")).toHaveAttribute("data-level", "5");
      await expect(page.locator(".ceremony-crown")).toBeVisible();
      const wings = page.locator(".reader-profile > [data-arrival=divine] .impact-plume");
      await expect(wings).toHaveCount(2);
      await page.evaluate(() => {
        for (const a of document
          .querySelector(".ceremony-entrance")!
          .getAnimations({ subtree: true })) {
          a.pause();
          a.currentTime = 315;
        }
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({ path: info.outputPath("perfil-auras-" + width + ".png") });
      await expect(wings).toHaveCount(0);
      if (own) {
        await expect(wings).toHaveCount(2, { timeout: 8000 });
        await page.getByRole("button", { name: "Pausar repetição" }).click();
        await expect(wings).toHaveCount(0);
        await page.getByRole("button", { name: "Retomar repetição" }).click();
        await expect(wings).toHaveCount(2);
      }
      const replay = page.getByRole("button", { name: "Rever entrada" });
      await replay.click();
      await expect(wings).toHaveCount(2);
    },
  );

test("entrada no modo automático leve e replay durante o intervalo", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    localStorage.setItem("eternal-performance-preference", "auto");
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 4 });
  });
  const { stock } = await ascension(page);
  await page.route("**/rpc/public_profile_by_username", (r) =>
    r.fulfill({
      json: [
        {
          id: "20000000-0000-4000-8000-000000000002",
          username: "visitada",
          display_name: "Visitada",
          plan: "free",
          xp: 0,
          level: 1,
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
    }),
  );
  await page.route("**/rest/v1/user_cosmetics?*", (r) =>
    r.fulfill({ json: [{ cosmetic: stock[0] }] }),
  );
  await page.route("**/rpc/equipped_frame_stage", (r) => r.fulfill({ json: 1 }));
  await page.goto(base + "profile");
  await expect(page.locator("html")).toHaveAttribute("data-performance", "light");
  const arrival = page.locator('.ceremony-entrance[data-arrival="shadow"]');
  await expect(arrival).toBeVisible({ timeout: 3000 });
  await expect
    .poll(() =>
      arrival.evaluate((el) =>
        el.getAnimations({ subtree: true }).some((a) => a.playState === "running"),
      ),
    )
    .toBe(true);
  await expect(arrival).toHaveCount(0, { timeout: 1800 });
  const replay = page.getByRole("button", { name: "Rever entrada" });
  await expect(replay).toBeVisible();
  await expect(arrival).toHaveCount(0);
  await replay.click();
  await expect(arrival).toBeVisible();
  await expect(arrival).toHaveCount(0, { timeout: 1800 });
  await replay.click();
  await expect(arrival).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(arrival).toBeHidden();
  await expect(replay).toBeHidden();
});

test("Relíquias • as 16 molduras têm entradas distintas na prévia da loja", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 1050 });
  const { state } = await ascension(page);
  const stock = relicKinds.map((key, i) => ({
    ...frame,
    id: "20000000-0000-4000-8000-" + String(100 + i).padStart(12, "0"),
    name: "Relíquia " + key,
    slug: "relic-" + key,
    collection_slug: "reliquias-do-crepusculo",
    preview: i % 2 ? "#79ffdf" : "#ff92c1",
    animation: "drift",
    coin_price: 550,
  }));
  await page.route("**/rest/v1/cosmetics?*", (r) => r.fulfill({ json: stock }));
  await page.goto(base + "frames");
  const flights = new Set<string>();
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && msg.text().includes("attribute d")) errors.push(msg.text());
  });
  const dialog = page.getByRole("dialog");
  for (const item of stock) {
    const card = page.getByRole("button", { name: "Ver " + item.name, exact: true });
    await card.click();
    await expect(dialog.locator(".relic-frame")).toHaveAttribute("data-relic", item.slug.slice(6));
    await dialog.getByRole("button", { name: "Reproduzir entrada" }).click();
    const flight = dialog.locator(".relic-flight").first();
    await expect(flight).toBeVisible();
    flights.add(await flight.evaluate((n) => getComputedStyle(n).animationName));
    if (item.slug === "relic-moth")
      await page.screenshot({ path: info.outputPath("mariposa.png") });
    await page.keyboard.press("Escape");
  }
  expect(errors).toEqual([]);
  expect(flights.size).toBe(16);
  expect(flights.has("none")).toBe(false);
  expect(state.purchases).toEqual([]);
  expect(state.equipment).toEqual([]);
});

test("Relíquias • perfil próprio sem conjunto completo em 390px", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 880 });
  await ascension(page);
  await page.route("**/rpc/public_profile_by_username", (r) =>
    r.fulfill({
      json: [
        {
          id: "20000000-0000-4000-8000-000000000001",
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
  const cat = {
    ...frame,
    slug: "relic-cat",
    preview: "#ff92c1",
    name: "Miau de Algodão",
    animation: "drift",
    collection_slug: "reliquias-do-crepusculo",
  };
  await page.route("**/rest/v1/user_cosmetics?*", (r) => r.fulfill({ json: [{ cosmetic: cat }] }));
  await page.goto(base + "profile");
  const portrait = page.locator("[data-arrival-anchor] .relic-frame");
  await expect(portrait).toHaveAttribute("data-relic", "cat");
  const burst = page.locator('.reader-profile > [data-arrival="cat"]');
  await expect(burst).toBeVisible();
  await burst.evaluate((el) =>
    el.getAnimations({ subtree: true }).forEach((a) => {
      a.pause();
      a.currentTime = 345;
    }),
  );
  await page.screenshot({ path: info.outputPath("gato.png") });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(burst).toHaveCount(0);
  await expect(portrait).toHaveAttribute("data-live", "false");
});

test("Supremos, Transcendentes e Domínios • treze prévias, cobrança única, equipamento e destaques", async ({
  page,
}, info) => {
  const state = await installCosmeticShopFixture(page, { balance: 8000 });
  test.setTimeout(60000);
  const titles = [
    "Regente Solar",
    "Oráculo Lunar",
    "Soberano do Abismo",
    "Ronin Carmesim",
    "Imperatriz de Jade",
    "Mestre das Horas",
    "Guardiã das Cerejeiras",
    "Leviatã Astral",
    "Fênix do Ocaso",
    "Alcateia Neon",
    "Corte dos Corvos",
    "Arqueira Celeste",
    "Tigre do Poente",
  ];
  const catalog = ["sol", "lua", "nox", ...films, ...domains].flatMap((house, i) =>
    [
      "title",
      "frame",
      "border",
      "banner",
      "effect",
      ...(isDomain(house) ? ["theme", "background", "badge"] : []),
    ].map((kind, j) => ({
      ...frame,
      kind,
      slug: "supreme-" + house + "-" + kind,
      id: "40000000-0000-4000-8000-" + String(8 * i + j).padStart(12, "0"),
      name: j ? house + " " + kind : titles[i],
      description: isDomain(house)
        ? "Domínio · 8 peças."
        : i < 3
          ? "Conjunto supremo com cinco peças."
          : "Conjunto transcendente · 5 peças com entrada cinematográfica.",
      collection_slug: "supreme-" + house,
      animation: "drift",
      preview: [
        "#ffcc69",
        "#83eeff",
        "#ff6597",
        "#ff584d",
        "#59ffe0",
        "#ffcf56",
        "#ff9eca",
        "#69cdff",
        "#ff9a46",
        "#46f8ff",
        "#ff6487",
        "#d6acff",
        "#ffac51",
      ][i],
      rarity: "mythic",
      in_shop: j === 0,
      coin_price: j === 0 ? 6000 : null,
      availability: j === 0 ? "shop" : "exclusive",
      effect:
        j === 2 || j === 4
          ? { style: j === 2 ? "fire" : "embers", speed: 1, size: 1, intensity: 1 }
          : null,
    })),
  );
  const pack = catalog.slice(0, 5);
  const original = { ...frame, kind: "background", preview: "#0f0c18" };
  const charges: unknown[] = [];
  let equipped = [original.id];
  await page.route("**/rest/v1/cosmetics?*", (r) =>
    r.fulfill({
      json: catalog.filter(
        (item) => item.in_shop === r.request().url().includes("in_shop=eq.true"),
      ),
    }),
  );
  await page.route("**/rest/v1/user_cosmetics?*", (r) => {
    const select = new URL(r.request().url()).searchParams.get("select");
    return r.fulfill({
      json: select?.includes("cosmetic:cosmetics")
        ? [...catalog, original]
            .filter((item) => equipped.includes(item.id))
            .map((cosmetic) => ({ cosmetic }))
        : [...state.owned].map((cosmetic_id) => ({
            cosmetic_id,
            equipped: equipped.includes(cosmetic_id),
          })),
    });
  });
  await page.route("**/rpc/buy_cosmetic_quoted", (r) => {
    charges.push(r.request().postDataJSON());
    for (const item of pack) state.owned.add(item.id);
    state.balance = 2000;
    return r.fulfill({ json: 2000 });
  });
  await page.route("**/rpc/save_cosmetic_outfit", (r) => {
    const { p_items, p_expected } = r.request().postDataJSON();
    expect(p_expected).toEqual([original.id]);
    equipped = p_items;
    return r.fulfill({ status: 204 });
  });
  await page.setViewportSize({ width: 1440, height: 1040 });
  await page.goto(base + "shop");
  await page.getByRole("button", { name: "Conjuntos transcendentes" }).click();
  const posters = page.locator(".eternal-shop-card .supreme-poster");
  await expect(posters).toHaveCount(6);
  await posters.first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("transcendentes.png") });
  for (const [index, film] of [...films, ...domains].entries()) {
    if (index === films.length) {
      await page.getByRole("button", { name: "Domínios", exact: true }).click();
      await expect(posters).toHaveCount(4);
    }
    const width = [360, 390, 768, 1440, 360, 1440, 360, 390, 768, 1440][index]!;
    await page.setViewportSize({ width, height: 900 });
    await page
      .getByRole("button", { name: "Prévia de " + titles[index + 3], exact: true })
      .last()
      .click();
    const preview = page.getByRole("dialog");
    await expect(preview.locator(".supreme-frame img")).toHaveJSProperty("naturalWidth", 480);
    await expect(preview.locator(".cosmetic-studio__banner .royal-landscape")).toHaveCSS(
      "background-image",
      new RegExp(film + "-banner.webp"),
    );
    await expect(preview.locator('.supreme-trace[data-house="' + film + '"]')).toHaveCount(2);
    await preview.getByRole("button", { name: "Reproduzir entrada" }).click();
    if (isDomain(film)) {
      await expect(preview.locator(".domain-signature")).toHaveAttribute("data-domain", film);
      await expect(preview.locator(".domain-pin")).toHaveAttribute("data-domain", film);
      await expect(preview.locator(".domain-sample")).toHaveAttribute("data-domain", film);
      await expect(preview.locator("li")).toHaveCount(8);
    }
    const shot = preview.locator(".film-entry");
    await expect(shot).toHaveAttribute("data-arrival", film);
    await expect
      .poll(() =>
        preview.evaluate((el) => {
          const panel = el.querySelector(".film-panel")?.getBoundingClientRect();
          const header = el
            .querySelector(".cosmetic-studio-dialog__header")
            ?.getBoundingClientRect();
          return !!panel && !!header && panel.top >= header.bottom - 1;
        }),
      )
      .toBe(true);
    await shot.evaluate((el) =>
      el.getAnimations({ subtree: true }).forEach((a) => {
        a.pause();
        a.currentTime = 820;
      }),
    );
    expect(await preview.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath("film-" + film + ".png") });
    await page.keyboard.press("Escape");
  }
  expect(charges).toHaveLength(0);
  await page.setViewportSize({ width: 1440, height: 1040 });
  await page.getByRole("button", { name: "Conjuntos supremos" }).click();
  await expect(page.locator(".eternal-shop-card .supreme-poster")).toHaveCount(3);
  await page.locator(".eternal-shop-card").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("supremos.png") });
  const dialog = page.getByRole("dialog");
  for (const i of [2, 1, 0]) {
    await page
      .getByRole("button", { name: "Prévia de " + titles[i], exact: true })
      .last()
      .click();
    await expect(dialog.locator(".supreme-frame img")).toBeVisible();
    const house = ["sol", "lua", "nox"][i]!;
    await expect(dialog.locator(".supreme-frame img")).toHaveAttribute(
      "src",
      "/collections/supreme/" + house + "-frame.webp",
    );
    await expect(dialog.locator(".cosmetic-studio__banner .royal-landscape")).toHaveCSS(
      "background-image",
      new RegExp(house + "-banner.webp"),
    );
    await expect(dialog.locator(".cosmetic-studio__effect .supreme-atmosphere")).toHaveAttribute(
      "data-house",
      house,
    );
    await expect(dialog.locator(".supreme-insignia")).toHaveCount(2);
    await expect(dialog.locator(".supreme-trace")).toHaveCount(2);
    await dialog.getByRole("button", { name: "Reproduzir entrada" }).click();
    await expect(dialog.locator(".supreme-opening")).toHaveAttribute(
      "data-house",
      ["sol", "lua", "nox"][i]!,
    );
    await dialog.locator(".ceremony-entrance").evaluate((el) =>
      el.getAnimations({ subtree: true }).forEach((a) => {
        a.pause();
        a.currentTime = 520;
      }),
    );
    await page.screenshot({ path: info.outputPath("supreme-" + house + ".png") });
    if (i) await page.keyboard.press("Escape");
  }
  await page.setViewportSize({ width: 360, height: 820 });
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await dialog.getByRole("button", { name: /Comprar/ }).click();
  expect(charges).toHaveLength(0);
  await dialog.getByRole("button", { name: /Confirmar ·/ }).click();
  await dialog.getByRole("button", { name: "Equipar conjunto" }).click();
  await expect(dialog.getByRole("button", { name: "Conjunto equipado" })).toBeDisabled();
  expect(charges).toEqual([{ p_cosmetic: pack[0]!.id, p_expected_price: 6000 }]);
  expect(new Set(equipped)).toEqual(new Set([original.id, ...pack.map((c) => c.id)]));
  const uid = "20000000-0000-4000-8000-000000000001";
  await page.route("**/rpc/reading_leaderboard", (r) =>
    r.fulfill({
      json: [1, 2, 3, 4].map((i) => ({
        user_id: uid.slice(0, -1) + i,
        username: "autor" + i,
        chapters_read: 50 - i,
        level: 1,
        xp: 100,
      })),
    }),
  );
  await page.route("**/rpc/public_profile_by_username", (r) =>
    r.fulfill({
      json: [
        {
          id: uid,
          level: 1,
          username: "leitora_teste",
          display_name: "Leitora",
          plan: "free",
          xp: 0,
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
    }),
  );
  await page.route("**/rpc/peer_couple", (r) =>
    r.fulfill({ contentType: "application/json", body: "null" }),
  );
  await page.goto(base + "profile");
  await expect(page.locator(".reader-profile .supreme-opening")).toHaveAttribute(
    "data-house",
    "sol",
  );
  const scene = page.locator(".reader-profile");
  await expect(scene.locator(".supreme-jewel > img").first()).toHaveJSProperty("naturalWidth", 480);
  await scene.locator(".ceremony-entrance").evaluate((el) =>
    el.getAnimations({ subtree: true }).forEach((a) => {
      a.pause();
      a.currentTime = 550;
    }),
  );
  await page.screenshot({ path: info.outputPath("supreme-mobile.png") });
  await page.getByRole("button", { name: "Pausar repetição" }).click();
  await page.screenshot({ path: info.outputPath("supreme-still.png") });
  await page.goto(base + "ranking");
  // Offscreen rows release cosmetics. Exercise each real profile link in turn.
  for (const i of [4, 3, 2, 1]) {
    const row = page.locator('a[href="/perfil/autor' + i + '"]');
    await row.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const trace = row.locator('.supreme-trace[data-surface="rank"]');
    await expect(trace).toHaveCount(1);
    await expect(trace).toHaveAttribute("data-running", "true");
  }
  await page.screenshot({ path: info.outputPath("supreme-rank.png") });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await page.route("**/rest/v1/comments?*", (r) =>
    r.fulfill({
      json: r.request().url().includes("parent_id=is.null")
        ? [
            {
              id: "message",
              user_id: uid,
              body: "Capítulo excelente!",
              created_at: "2026-01-05T12:00:00Z",
              likes: [],
            },
          ]
        : [],
    }),
  );
  await page.goto(base + "comments");
  await expect(
    page.locator("p").filter({ hasText: "Capítulo excelente!" }).locator(".supreme-trace"),
  ).toHaveAttribute("data-house", "sol");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".supreme-trace")).toHaveAttribute("data-running", "false");
  await expect(page.locator(".supreme-frame").first()).toHaveAttribute("data-running", "false");
  await page.screenshot({ path: info.outputPath("supreme-comment.png") });

  equipped = catalog.filter((c) => c.collection_slug === "supreme-ignis").map((c) => c.id);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(base + "profile");
  const intro = scene.locator(".film-entry");
  await expect(intro).toHaveAttribute("data-arrival", "ignis");
  await intro.evaluate((el) =>
    el.getAnimations({ subtree: true }).forEach((a) => {
      a.pause();
      a.currentTime = 760;
    }),
  );
  await page.screenshot({ path: info.outputPath("film-profile.png") });
  await page.getByRole("button", { name: "Pausar repetição" }).click();
  await expect(intro).toHaveCount(0);
  await page.getByRole("button", { name: "Rever entrada" }).click();
  await expect(intro).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(intro).toHaveCount(0);
  await expect(scene.locator(".supreme-frame").first()).toHaveAttribute("data-running", "false");

  equipped = catalog.filter((c) => c.collection_slug === "supreme-volta").map((c) => c.id);
  await page.goto(base + "profile");
  await expect(scene).toHaveAttribute("data-domain", "volta");
  await expect(scene.locator(".domain-signature")).toHaveAttribute("data-running", "false");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(intro).toHaveAttribute("data-arrival", "volta");
  await page.screenshot({ path: info.outputPath("domain-profile.png") });
  equipped.pop();
  await page.goto(base + "profile");
  await expect(scene.locator(".supreme-frame").first()).toBeVisible();
  await expect(scene.locator(".domain-signature")).toHaveCount(0);
});

for (const [house, name, view, width] of [
  ["aureon", "Leão do Eclipse", "shop", 1440],
  ["seraphine", "Serafim da Alvorada", "frames", 360],
] as const) {
  test("EternalGold • " + view + " • prévia, compra e visita ao perfil", async ({ page }, info) => {
    const state = await installCosmeticShopFixture(page, { balance: 10000 });
    const pack = [
      "frame",
      "title",
      "border",
      "banner",
      "effect",
      "background",
      "theme",
      "badge",
    ].map((kind, i) => ({
      ...frame,
      kind,
      slug: "supreme-" + house + "-" + kind,
      collection_slug: "supreme-" + house,
      id: "40000000-0000-4000-8000-" + String(i).padStart(12, "0"),
      name: i ? kind : name,
      preview: "#ffbe52",
      animation: "drift",
      in_shop: i === 0,
      coin_price: i ? null : 10000,
      availability: i ? "exclusive" : "limited",
      edition_size: i ? null : 100,
      stock: i ? null : 94,
    }));
    const charges: unknown[] = [];
    await page.route("**/rest/v1/cosmetics?*", (r) =>
      r.fulfill({
        json: pack.filter((c) => c.in_shop === !r.request().url().includes("in_shop=eq.false")),
      }),
    );
    await page.route("**/rest/v1/user_cosmetics?*", (r) =>
      r.fulfill({
        json: pack
          .filter((c) => state.owned.has(c.id))
          .map((cosmetic) => ({
            cosmetic_id: cosmetic.id,
            cosmetic,
            equipped: true,
            edition_no: cosmetic.kind === "frame" ? 7 : null,
          })),
      }),
    );
    await page.route("**/rpc/buy_eternalgold_quoted", (r) => {
      charges.push(r.request().postDataJSON());
      pack.forEach((c) => state.owned.add(c.id));
      state.balance = 0;
      return r.fulfill({ json: 7 });
    });
    await page.setViewportSize({ width, height: 840 });
    await page.goto(base + view);
    if (view === "shop")
      await page.getByRole("button", { name: "EternalGold", exact: true }).click();
    await page
      .getByRole("button", { name: (view === "shop" ? "Prévia de " : "Ver ") + name, exact: true })
      .last()
      .click();
    const movie = page.locator('.eg-film[data-playing="true"]');
    const studio = page.locator(".cosmetic-studio-dialog");
    await expect(studio).toBeVisible();
    await expect(page.locator(".eg-film")).toHaveCount(0);
    if (view === "shop") await expect(studio.locator("li")).toHaveCount(8);
    await studio.getByRole("button", { name: "Ver cena em tela cheia" }).click();
    await expect(movie).toBeVisible();
    expect(await movie.boundingBox()).toEqual({ x: 0, y: 0, width, height: 840 });
    await movie.evaluate((el) =>
      el.getAnimations({ subtree: true }).forEach((a) => {
        a.pause();
        a.currentTime = 4400;
      }),
    );
    await page.screenshot({ path: info.outputPath("cena.png") });
    await page.getByRole("button", { name: "Pular" }).click();
    await studio.getByRole("button", { name: /Comprar/ }).click();
    expect(charges).toHaveLength(0);
    await studio.getByRole("button", { name: /Confirmar ·/ }).click();
    await expect(page.locator(".eg-ticket")).toHaveText("Nº 007 / 100");
    await page.locator(".eg-prize").evaluate((el) =>
      el.getAnimations({ subtree: true }).forEach((a) => {
        a.pause();
        a.currentTime = 2000;
      }),
    );
    await page.screenshot({ path: info.outputPath("numero.png") });
    await page.getByRole("button", { name: "Continuar" }).click();
    expect(charges).toEqual([{ p_cosmetic: pack[0]!.id, p_expected_price: 10000 }]);
    await page.route("**/rpc/public_profile_by_username", (r) =>
      r.fulfill({
        json: [
          {
            id: "20000000-0000-4000-8000-000000000001",
            level: 1,
            username: "leitora_teste",
            display_name: "Leitora",
            plan: "free",
            xp: 0,
            created_at: "2026-01-01T00:00:00Z",
          },
        ],
      }),
    );
    await page.route("**/rpc/peer_couple", (r) =>
      r.fulfill({ contentType: "application/json", body: "null" }),
    );
    await page.goto(base + "profile");
    await expect(movie).toBeVisible();
    await expect(movie.locator(".eg-caption")).toContainText("Nº 007 / 100");
    await expect(movie).toHaveCount(0, { timeout: 7500 });
    await page.getByRole("button", { name: "Rever entrada" }).click();
    await expect(movie).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(movie).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(base + "profile");
    await expect(page.locator(".reader-profile .supreme-frame").first()).toBeVisible();
    await expect(page.locator(".eg-film")).toHaveCount(0);
  });
}

test("Eternal Presence • catálogo, perfil, escolha de efeitos e música opcional", async ({
  page,
}, info) => {
  await installCosmeticShopFixture(page, { balance: 15000 });
  const pack = ["title", "frame", "border", "banner", "effect", "background", "theme", "badge"].map(
    (kind, i) => ({
      ...frame,
      kind,
      slug: "supreme-umbra-" + kind,
      collection_slug: "supreme-umbra",
      id: "40000000-0000-4000-8000-" + String(i).padStart(12, "0"),
      name: i ? kind : "Monarca do Abismo",
      preview:
        kind === "background"
          ? "radial-gradient(ellipse at 88% 0%,#5014a2,#0d0d1b 52%,#070710)"
          : "#c996ff",
      animation: "drift",
      in_shop: i === 0,
      coin_price: i ? null : 15000,
      availability: i ? "exclusive" : "shop",
      effect: kind === "effect" ? { style: "eclipse" } : {},
    }),
  );
  await page.route("**/rest/v1/cosmetics?*", (r) =>
    r.fulfill({
      json: pack.filter((c) => c.in_shop === !r.request().url().includes("in_shop=eq.false")),
    }),
  );
  await page.goto(base + "shop");
  await page.getByRole("button", { name: "Eternal Presence", exact: true }).click();
  await page.getByRole("button", { name: "Prévia de Monarca do Abismo", exact: true }).click();
  await expect(page.getByRole("dialog").locator("li")).toHaveCount(8);
  await expect(page.getByRole("dialog")).toContainText("15.000");
  await page.route("**/rest/v1/user_cosmetics?*", (r) =>
    r.fulfill({
      json: pack.map((cosmetic) => ({ cosmetic, equipped: true, cosmetic_id: cosmetic.id })),
    }),
  );
  await page.route("**/rpc/public_profile_by_username", (r) =>
    r.fulfill({
      json: [
        {
          id: "20000000-0000-4000-8000-000000000001",
          level: 30,
          username: "leitora_teste",
          display_name: "Leitora",
          bio: "O eclipse desperta.",
          plan: "free",
          xp: 1200,
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
    }),
  );
  let settings: unknown[] = [];
  await page.route("**/rpc/profile_presence_by_id", (r) =>
    r.fulfill({ json: settings }),
  );
  await page.route("**/rest/v1/profile_presence*", (r) => {
    if (r.request().method() === "POST") settings = [r.request().postDataJSON()];
    return r.fulfill({ json: settings });
  });
  await page.route("**/rpc/peer_couple", (r) =>
    r.fulfill({ json: { username: "estrela", since: "2026-01-02" } }),
  );
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.goto(base + "profile");
    await expect(page.locator(".pr-flight")).toBeVisible();
    if (width === 1440) await expect(page.locator(".umbra-legion")).toHaveCount(5);
    await expect(page.locator(".pr-crown")).toBeVisible();
    await expect(page.locator(".pr-extras audio")).toHaveJSProperty("paused", true);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator(".reader-profile")).toHaveAttribute("data-motion-on", "false");
    await expect(page.locator(".reader-profile .supreme-frame img").first()).toHaveJSProperty(
      "naturalWidth",
      640,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath("presence-" + width + ".png") });
  }
  await page.getByRole("button", { name: /Tocar · Réquiem/ }).click();
  await expect(page.locator(".pr-extras audio")).toHaveJSProperty("paused", false);
  await page.getByRole("button", { name: /Pausar · Réquiem/ }).click();
  await page.getByText("Cartão de leitor", { exact: true }).first().click();
  await expect(page.locator(".pr-id")).toContainText("@leitora_teste");
  await page.locator(".pr-editor summary").click();
  await page.getByLabel("Laço de casal").check();
  await expect(page.locator(".pr-pair")).toContainText("estrela");
  await page.getByLabel("Coroa flutuante").uncheck();
  await page.getByText("Salvar presença").click();
  await expect(page.locator(".pr-editor")).toContainText("Presença salva.");
  await page.goto(base + "profile");
  await expect(page.locator(".pr-pair")).toBeVisible();
  await expect(page.locator(".pr-crown")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const uid = "20000000-0000-4000-8000-000000000001";
  await page.route("**/rpc/reading_leaderboard", (r) =>
    r.fulfill({
      json: [{ user_id: uid, username: "leitora_teste", chapters_read: 24, level: 30, xp: 1200 }],
    }),
  );
  await page.goto(base + "ranking");
  await page.locator('main a[href="/perfil/leitora_teste"]').first().scrollIntoViewIfNeeded();
  const rank = page.locator('a .supreme-trace[data-house="umbra"][data-surface="rank"]');
  await expect(rank.first()).toHaveAttribute("data-running", "true");
  await expect(rank.first().locator(".supreme-insignia")).toHaveCSS("animation-name", /umbra-seal/);
  await page.route("**/rest/v1/comments?*", (r) =>
    r.fulfill({
      json: r.request().url().includes("parent_id=is.null")
        ? [
            {
              id: "comment",
              user_id: uid,
              body: "Sob o eclipse",
              created_at: "2026-01-05T12:00:00Z",
              likes: [],
            },
          ]
        : [],
    }),
  );
  await page.goto(base + "comments");
  const comment = page.locator('p .supreme-trace[data-house="umbra"][data-surface="comment"]');
  await expect(comment).toHaveAttribute("data-running", "true");
  expect(
    await comment
      .locator(".supreme-vista")
      .evaluate((el) => getComputedStyle(el, "::after").animationName),
  ).toContain("umbra-slash");
});
