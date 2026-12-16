import { expect, test, type Page } from "@playwright/test";
import { cosmeticShopFixtures, installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

const framesPath = "/tests/cosmetics-harness.html?page=frames";
const settingsPath = "/tests/mobile-performance-harness.html";

const images = [
  ["baile-tiara", "tiara", "glow", "star"],
  ["baile-safira", "safira", "shimmer", "butterfly"],
  ["baile-renda", "renda", "none", "petal"],
  ["baile-eclipse", "eclipse", "drift", "butterfly"],
  ["rubro-bordo", "bordo", "glow", "leaf"],
  ["rubro-selo", "ouro", "none", "ember"],
  ["lunar-carpa", "koi", "glow", "bubble"],
  ["lunar-espelho", "lua", "none", "star"],
] as const;

async function withCollections(page: Page) {
  const state = await installCosmeticShopFixture(page);
  const frames = images.map(([slug, asset, animation], index) => ({
    ...cosmeticShopFixtures[7]!,
    id: "40000000-0000-4000-8000-00000000000" + index,
    name: slug,
    slug,
    animation,
    media_url: "/collections/" + asset + ".png",
    effect: null,
  }));
  await page.route("**/rest/v1/cosmetics?*", (route) =>
    route.fulfill({ json: [...frames, cosmeticShopFixtures[6]] }),
  );
  return state;
}

test("each of the 19 drawn themes moves while compact frames use a single moving highlight", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1380, height: 920 });
  await page.goto("/tests/cosmetic-art-harness.html");
  const section = page.locator('section[aria-label="Molduras"]');
  await section.scrollIntoViewIfNeeded();
  const trails = section.locator(".frame-comet");
  await expect(trails).toHaveCount(19);
  await expect
    .poll(() =>
      trails.evaluateAll((nodes) =>
        nodes.every((node) => node.getAnimations().some((a) => a.playState === "running")),
      ),
    )
    .toBe(true);
  const sample = () =>
    trails.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).transform));
  const before = await sample();
  await expect
    .poll(async () => (await sample()).every((value, i) => value !== before[i]))
    .toBe(true);
  for (const width of [24, 32, 40]) {
    const small = page.getByTestId("frame-size-" + width).locator(".avatar-frame");
    await small.scrollIntoViewIfNeeded();
    await expect(small.locator(".frame-mote")).toHaveCount(0);
    await expect
      .poll(() =>
        small.evaluate(
          (node) =>
            node.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
        ),
      )
      .toBe(1);
  }
});

test("the gallery animates all collection frames, including the stationary art, before opening the studio", async ({
  page,
}, testInfo) => {
  const state = await withCollections(page);
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(framesPath);
  await expect(page.getByRole("link", { name: "Ajustar movimento" })).toHaveAttribute(
    "href",
    "/configuracoes#frame-motion",
  );
  for (const [slug, asset, , particle] of images) {
    const card = page.getByRole("button", { name: "Ver " + slug, exact: true });
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator(".frame-accents")).toHaveAttribute("data-particle", particle);
    await expect
      .poll(() =>
        card
          .locator(".frame-comet")
          .evaluate((n) => n.getAnimations().some((a) => a.playState === "running")),
      )
      .toBe(true);
    await expect
      .poll(() =>
        card
          .locator('img[src="/collections/' + asset + '.png"]')
          .evaluate((im: HTMLImageElement) => im.naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  const last = page.getByRole("button", { name: "Ver lunar-espelho", exact: true });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(last).not.toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("collection-frames.png"), fullPage: true });
  await expect
    .poll(() =>
      last.locator(".frame-comet").evaluate((node) => getComputedStyle(node).animationPlayState),
    )
    .toBe("paused");
  await last.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      last.locator(".frame-comet").evaluate((node) => getComputedStyle(node).animationPlayState),
    )
    .toBe("running");
  const drawn = page.getByRole("button", { name: "Ver Chamas do Renascimento", exact: true });
  await drawn.scrollIntoViewIfNeeded();
  await expect(drawn.locator(".avatar-frame")).toHaveAttribute("data-motion", "active");
  await page.getByRole("button", { name: "Ver baile-renda", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".frame-comet")).toBeVisible();
  await dialog.getByRole("button", { name: "Pausar", exact: true }).click();
  await expect(dialog.locator(".frame-comet")).toHaveCount(0);
  await expect(dialog.locator('img[src="/collections/renda.png"]')).toBeVisible();
  await dialog.getByRole("button", { name: "Reproduzir", exact: true }).click();
  await expect(dialog.locator(".frame-comet")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".frame-comet")).toHaveCount(0);
  expect(state.purchases).toEqual([]);
  expect(state.equipment).toEqual([]);
});

test("the motion preference persists independently of the device mode and pauses images and SVG", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await withCollections(page);
  for (const value of ["original", "off", "all"]) {
    await page.goto(settingsPath);
    const choice = page.getByLabel("Movimento das molduras");
    await choice.selectOption(value);
    await page.reload();
    await expect(choice).toHaveValue(value);
    await expect(page.locator("html")).toHaveAttribute("data-performance", "full");
    await page.goto(framesPath);
    await expect(page.locator("article .cosmetic-ring-art")).toHaveCount(8);
    await expect(page.locator("article .frame-comet")).toHaveCount(
      value === "off" ? 0 : value === "all" ? 9 : 6,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
  }
});

test("light mode keeps a stationary gallery with an explanation and preserves the motion choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withCollections(page);
  await page.goto(settingsPath);
  await page.getByRole("button", { name: /^Leve/ }).click();
  const choice = page.getByLabel("Movimento das molduras");
  await choice.focus();
  await page.keyboard.press("End");
  await expect(choice).toHaveValue("off");
  await page.keyboard.press("Home");
  await expect(choice).toHaveValue("all");
  await page.goto(framesPath);
  await expect(page.getByText(/O modo Leve pausa as molduras/)).toBeVisible();
  await expect(page.locator("article .cosmetic-ring-art")).toHaveCount(8);
  await expect(page.locator(".frame-comet")).toHaveCount(0);
  await page.goto(settingsPath);
  await page.getByRole("button", { name: /^Equilibrado/ }).click();
  await expect(choice).toHaveValue("all");
  await page.goto(framesPath);
  await expect(page.locator("article .frame-comet")).toHaveCount(9);
  await expect(
    page.getByRole("button", { name: "Ver baile-tiara", exact: true }).locator(".frame-mote"),
  ).toHaveCount(2);
});
