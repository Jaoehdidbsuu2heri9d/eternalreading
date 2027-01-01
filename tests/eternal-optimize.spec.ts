import { expect, test } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

test("ranking consulta apenas cosméticos próximos e mantém a busca nos cem leitores", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "light"));
  await installCosmeticShopFixture(page);
  const readers = Array.from({ length: 100 }, (_, i) => ({
    user_id: "30000000-0000-4000-8000-" + String(i + 1).padStart(12, "0"),
    username: "leitor_" + (i + 1),
    chapters_read: 100 - i,
    level: 10,
    xp: 100,
  }));
  await page.route("**/rpc/reading_leaderboard", (r) => r.fulfill({ json: readers }));
  const users = new Set<string>();
  await page.route("**/rest/v1/user_cosmetics?*", (r) => {
    const id = new URL(r.request().url()).searchParams.get("user_id")?.slice(3);
    if (id?.startsWith("3000")) users.add(id);
    return r.fulfill({
      json: ["title", "frame"].map((kind) => ({
        equipped: true,
        cosmetic: { kind, slug: `supreme-umbra-${kind}`, preview: "#b698ed", animation: "pulse" },
      })),
    });
  });
  await page.goto("/tests/cosmetics-harness.html?page=ranking");
  await page
    .locator('a[href="/perfil/leitor_1"]')
    .first()
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  const trace = page.locator('a .supreme-trace[data-surface="rank"]');
  await expect(trace.first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(users.size).toBeLessThan(20);
  await expect(trace.first()).toHaveAttribute("data-running", "true");
  await expect(trace.first()).toHaveCSS("contain", "paint");
  await expect(trace.first().locator(".supreme-insignia")).toHaveCSS("filter", "none");
  await expect(trace.first().locator(".supreme-insignia")).toHaveCSS(
    "animation-name",
    /umbra-seal/,
  );
  await page.locator("main input").first().fill("leitor_100");
  await page.locator('a[href="/perfil/leitor_100"]').first().scrollIntoViewIfNeeded();
  await expect(page.locator('a[href="/perfil/leitor_100"] .supreme-frame')).toBeVisible();
  expect(users.has(readers[99]!.user_id)).toBe(true);
});

test("a reconexão consulta a versão sem interromper a leitura", async ({ page }) => {
  let checks = 0;
  await page.route("**/eternal-version.json*", (route) => {
    checks++;
    return route.fulfill({ json: { version: "zzzzzzzzz" } });
  });
  await page.goto("/tests/mobile-performance-harness.html#capitulo");
  await expect(page.getByTestId("reader")).toBeVisible();
  await page.evaluate(async () => {
    const file = "/src/lib/silent-update.ts";
    const { watchUpdates } = await import(file);
    watchUpdates(100, () => false);
    window.dispatchEvent(new Event("online"));
  });
  await expect.poll(() => checks).toBeGreaterThan(0);
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("Nova versão da Eternal disponível")).toHaveCount(0);
  await expect(page).toHaveURL(/#capitulo$/);
});

test("modo completo no celular também libera as páginas distantes", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "full"));
  await page.goto("/tests/mobile-performance-harness.html");
  await expect(page.locator("html")).toHaveAttribute("data-performance", "full");
  await page
    .locator('[data-reader-page="page-25"]')
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator('[data-reader-page="page-25"] img')).toBeVisible();
  await expect(page.locator('[data-reader-page="page-0"] img')).toHaveCount(0);
  expect(await page.locator("[data-reader-page] img").count()).toBeLessThan(15);
});

test.describe("Composição no celular", () => {
  test.use({ hasTouch: true });
  test("mantém as barras sem desfoque ao rolar e girar no modo completo", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "full"));
    await installCosmeticShopFixture(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/tests/cosmetics-harness.html?page=ranking");
    await expect(page.locator("html")).toHaveAttribute("data-performance", "full");
    const check = async () => {
      for (const selector of [".eternal-app-topbar", ".eternal-mobile-nav"]) {
        await expect(page.locator(selector)).toHaveCSS("backdrop-filter", "none");
      }
      await expect(page.locator("body")).toHaveCSS("background-attachment", /^scroll(, scroll)*$/);
      const glow = page.locator("section:has(> div h1) > div[aria-hidden]").first();
      await expect(glow).toHaveCSS("background-image", /radial-gradient/);
      await expect(glow).toHaveCSS("filter", "none");
      await expect(glow).toHaveCSS("mask-image", "none");
    };
    await check();
    await page.setViewportSize({ width: 800, height: 360 });
    await page.evaluate(() => window.scrollTo(0, 300));
    await check();
  });
});

test("ranking mantém os avatares no lugar ao carregar e reciclar os efeitos", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "full"));
  await installCosmeticShopFixture(page);
  const readers = Array.from({ length: 100 }, (_, i) => ({
    user_id: "30000000-0000-4000-8000-" + String(i + 1).padStart(12, "0"),
    username: "leitor_" + (i + 1),
    chapters_read: 100 - i,
    level: 20,
    xp: 100,
  }));
  await page.route("**/rpc/reading_leaderboard", (r) => r.fulfill({ json: readers }));
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/rest/v1/user_cosmetics?*", async (r) => {
    await pending;
    return r.fulfill({
      json: ["frame", "title"].map((kind) => ({
        equipped: true,
        cosmetic: {
          kind,
          slug: `supreme-umbra-${kind}`,
          preview: "#b698ed",
          animation: "pulse",
        },
      })),
    });
  });
  await page.goto("/tests/cosmetics-harness.html?page=ranking");
  const row = page.locator('ol a[href="/perfil/leitor_9"]');
  const center = (n: number) =>
    page
      .locator('ol a[href="/perfil/leitor_' + n + '"]')
      .evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await center(9);
  const geometry = () =>
    row.evaluate((el) => [
      el.offsetHeight,
      el.querySelector(".relative.inline-flex")!.getBoundingClientRect().left,
    ]);
  const before = await geometry();
  release();
  const polish = row.locator(".supreme-polish");
  await expect(polish).toBeVisible();
  expect(await geometry()).toEqual(before);
  await expect(row.locator(".supreme-vista")).toHaveCSS("mask-image", "none");
  await expect(polish).toHaveCSS("mask-image", "none");
  expect(await polish.evaluate((el) => getComputedStyle(el, "::after").animationName)).toBe(
    "rank-shimmer",
  );
  await expect(row).toHaveCSS("contain", "paint");
  await center(98);
  await expect(polish).toHaveCount(0);
  await page.setViewportSize({ width: 780, height: 360 });
  await center(9);
  await expect(polish).toBeVisible();
  await page.setViewportSize({ width: 360, height: 780 });
  await center(9);
  await expect.poll(geometry).toEqual(before);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(row.locator(".supreme-frame")).toHaveAttribute("data-running", "false");
});

test("V5 recupera o modo automático após lentidão e mantém proteção após perder o contexto", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.clock.install();
  await page.addInitScript(() => {
    class Frames {
      static supportedEntryTypes = ["long-animation-frame"];
      private notify: () => void;
      constructor(callback: (list: unknown) => void) {
        this.notify = () =>
          callback({
            getEntries: () =>
              Array.from({ length: 5 }, (_, i) => ({ duration: 160, startTime: 200 * i })),
          });
      }
      observe() {
        window.addEventListener("slow-test", this.notify);
      }
      disconnect() {
        window.removeEventListener("slow-test", this.notify);
      }
    }
    Object.defineProperty(window, "PerformanceObserver", { value: Frames, configurable: true });
  });
  await page.route("**/rest/v1/**", (r) => r.fulfill({ json: [] }));
  await page.goto("/tests/ui-harness.html?page=home&v3");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-performance", "full");
  await page.evaluate(() => window.dispatchEvent(new Event("slow-test")));
  await expect(root).toHaveAttribute("data-performance", "light");
  await page.clock.fastForward(31_000);
  await expect(root).toHaveAttribute("data-performance", "full");
  await page.evaluate(() => document.dispatchEvent(new Event("contextlost")));
  await expect(root).toHaveAttribute("data-performance", "light");
  await page.clock.fastForward(31_000);
  await expect(root).toHaveAttribute("data-performance", "light");
});
