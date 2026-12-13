import { expect, test } from "@playwright/test";
import { ANIME_PROFILE_STYLES } from "../src/lib/profile-effects";
import { cosmeticShopFixtures, installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

for (const width of [390, 1440]) {
  test(`anime artwork preserves focal proportions and readable controls at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(
      `/tests/cosmetic-art-harness.html?collection=anime&animation=none${width === 1440 ? "&layout=wide" : "&compact=true"}`,
    );
    await expect(page.locator("main [data-profile-effect]")).toHaveCount(8);
    expect(
      await page.locator("main [data-profile-focal]").evaluateAll((nodes) =>
        nodes.every((node) => {
          const style = getComputedStyle(node);
          const ratio = parseFloat(style.width) / parseFloat(style.height);
          const box = node instanceof SVGSVGElement ? node.viewBox.baseVal : null;
          const expected = box ? box.width / box.height : 1;
          return Number.isFinite(ratio) && Math.abs(ratio - expected) < 0.02;
        }),
      ),
    ).toBe(true);
    for (const effect of ANIME_PROFILE_STYLES) {
      await page
        .getByTestId(`profile-${effect}`)
        .getByRole("button", { name: "Seguir teste" })
        .click();
    }
    await expect(page.getByTestId("follow-count")).toHaveText("8");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page
      .locator("main")
      .screenshot({ path: testInfo.outputPath(`anime-effects-${width}.png`) });
  });
}

test("every new effect has visible motion and lightning draws before fading", async ({ page }) => {
  await page.goto("/tests/cosmetic-art-harness.html?collection=anime");
  await expect(page.locator("html")).toHaveAttribute("data-performance", "full");
  for (const effect of ANIME_PROFILE_STYLES) {
    const art = page.locator(`main [data-profile-effect="${effect}"]`);
    await art.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        art.evaluate(
          (node) =>
            node
              .getAnimations({ subtree: true })
              .filter((animation) => animation.playState === "running").length,
        ),
      )
      .toBeGreaterThan(0);
    const changes = await art.evaluate((node) => {
      const animations = node.getAnimations({ subtree: true });
      const sample = (progress: number) =>
        animations.map((animation) => {
          animation.pause();
          animation.currentTime = Number(animation.effect!.getTiming().duration) * progress;
          const target = (animation.effect as KeyframeEffect).target!;
          const css = getComputedStyle(target);
          return [css.transform, css.translate, css.opacity, css.strokeDashoffset].join(";");
        });
      return JSON.stringify(sample(0.08)) !== JSON.stringify(sample(0.62));
    });
    expect(changes, `${effect} must visibly change between animation phases`).toBe(true);
  }
  const lightning = page.locator('[data-motion-layer="storm-strike"]');
  const phases = await lightning.evaluate((node) => {
    const animation = node.getAnimations()[0]!;
    return [0.02, 0.14, 0.5].map((progress) => {
      animation.currentTime = Number(animation.effect!.getTiming().duration) * progress;
      const css = getComputedStyle(node);
      return { dash: parseFloat(css.strokeDashoffset), opacity: parseFloat(css.opacity) };
    });
  });
  expect(phases[0]!.dash).toBeGreaterThan(phases[1]!.dash + 50);
  expect(phases[1]!.opacity).toBeGreaterThan(0.5);
  expect(phases[2]!.opacity).toBe(0);
});

test("shop showcase previews all eight effects, pauses, and never purchases or equips on selection", async ({
  page,
}, testInfo) => {
  const state = await installCosmeticShopFixture(page);
  await page.setViewportSize({ width: 390, height: 950 });
  await page.goto("/tests/cosmetics-harness.html");
  const showcase = page.getByRole("region", { name: "Coleções Shinobi e Manhwa" });
  await expect(showcase).toBeVisible();
  const selectors = showcase
    .getByRole("group", { name: "Escolher efeito da vitrine" })
    .getByRole("button");
  await expect(selectors).toHaveCount(8);
  expect(
    await selectors.evaluateAll((nodes) =>
      nodes.every((node) => {
        const box = node.getBoundingClientRect();
        return box.width >= 44 && box.height >= 44;
      }),
    ),
  ).toBe(true);
  for (const style of ANIME_PROFILE_STYLES) {
    const item = cosmeticShopFixtures.find((item) => item.effect?.style === style)!;
    const button = showcase.getByRole("button", { name: `Selecionar ${item.name}`, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(showcase.locator(`[data-profile-effect="${style}"]`)).toBeVisible();
  }
  await showcase.getByRole("button", { name: "Pausar vitrine", exact: true }).click();
  await expect(showcase.locator("[data-profile-effect]")).toHaveAttribute(
    "data-effect-static",
    "true",
  );
  await showcase.getByRole("button", { name: "Selecionar Raio Shinobi", exact: true }).click();
  await expect(showcase.locator("[data-profile-effect=storm]")).toHaveAttribute(
    "data-effect-static",
    "true",
  );
  await showcase.getByRole("button", { name: "Reproduzir vitrine", exact: true }).click();
  await showcase.getByRole("button", { name: "Experimentar Raio Shinobi", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("[data-profile-effect=storm]")).toBeVisible();
  await expect(dialog.getByText("Leitora de teste", { exact: true })).toBeVisible();
  await expect(showcase.locator("[data-profile-effect]")).toHaveAttribute(
    "data-effect-static",
    "true",
  );
  await dialog.getByRole("button", { name: "Pausar", exact: true }).click();
  await page.screenshot({ path: testInfo.outputPath("shinobi-studio-mobile.png") });
  expect(state.purchases).toEqual([]);
  expect(state.equipment).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(
    showcase.getByRole("button", { name: "Experimentar Raio Shinobi", exact: true }),
  ).toBeFocused();
});

test("collection filtering uses the real catalog and static preferences apply to the showcase", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installCosmeticShopFixture(page);
  await page.goto("/tests/cosmetics-harness.html");
  const showcase = page.getByRole("region", { name: "Coleções Shinobi e Manhwa" });
  await expect(
    showcase.getByRole("button", { name: "Vitrine com movimento reduzido" }),
  ).toBeDisabled();
  await expect(showcase.locator("[data-profile-effect]")).toHaveAttribute(
    "data-effect-static",
    "true",
  );
  await page.getByLabel("Filtrar por tema").selectOption("shinobi");
  await expect(page.locator(".eternal-shop-card")).toHaveCount(4);
  await expect(page.getByRole("heading", { name: "Raio Shinobi", exact: true })).toBeVisible();
  await page.getByLabel("Filtrar por tema").selectOption("manhwa");
  await expect(page.locator(".eternal-shop-card")).toHaveCount(4);
  await expect(
    page.getByRole("heading", { name: "Despertar do Monarca", exact: true }),
  ).toBeVisible();
  expect(
    await showcase.evaluate(
      (node) =>
        node
          .getAnimations({ subtree: true })
          .filter((animation) => animation.playState === "running").length,
    ),
  ).toBe(0);
});

test("the frames filter only lists categories with frames", async ({ page }) => {
  await installCosmeticShopFixture(page);
  await page.goto("/tests/cosmetics-harness.html?page=frames");
  await expect(page.getByLabel("Categoria", { exact: true }).locator("option")).toHaveText([
    "Todas as categorias",
    "Fantasia",
  ]);
});

test("the showcase requires separate confirmation and equip actions for a new effect", async ({
  page,
}) => {
  const state = await installCosmeticShopFixture(page);
  const storm = cosmeticShopFixtures.find((item) => item.effect?.style === "storm")!;
  await page.goto("/tests/cosmetics-harness.html");
  await page.getByRole("button", { name: "Selecionar Raio Shinobi", exact: true }).click();
  await page.getByRole("button", { name: "Experimentar Raio Shinobi", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Comprar · 2.400 EC", exact: true }).click();
  expect(state.purchases).toEqual([]);
  await dialog.getByRole("button", { name: "Confirmar · 2.400 EC", exact: true }).click();
  const equip = dialog.getByRole("button", { name: "Equipar", exact: true });
  await expect(equip).toBeVisible();
  expect(state.purchases).toEqual([
    { function: "buy_cosmetic_quoted", itemId: storm.id, expectedPrice: 2400 },
  ]);
  expect(state.equipment).toEqual([]);
  await equip.click();
  await expect
    .poll(() => state.equipment)
    .toEqual([{ function: "equip_cosmetic", itemId: storm.id }]);
});
