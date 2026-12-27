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
  await expect(trace.first().locator(".supreme-insignia")).toHaveCSS(
    "animation-name",
    /umbra-seal/,
  );
  await page.locator("main input").first().fill("leitor_100");
  await page.locator('a[href="/perfil/leitor_100"]').first().scrollIntoViewIfNeeded();
  await expect(page.locator('a[href="/perfil/leitor_100"] .supreme-frame')).toBeVisible();
  expect(users.has(readers[99]!.user_id)).toBe(true);
});

test("app permite adiar uma versão sem interromper a leitura e atualizar a próxima", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  let version = "v2";
  let loads = 0;
  page.on("load", () => loads++);
  await page.route("**/eternal-version.json*", (route) => route.fulfill({ json: { version } }));
  await page.goto("/tests/mobile-performance-harness.html?update");
  const update = page.getByRole("button", { name: "Atualizar", exact: true });
  await page.getByRole("button", { name: "Depois", exact: true }).click();
  await expect(update).toHaveCount(0);
  version = "v3";
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(update).toBeVisible();
  expect(loads).toBe(1);
  version = "v1";
  await Promise.all([page.waitForEvent("load"), update.click()]);
  expect(loads).toBe(2);
  await page.waitForLoadState("networkidle");
  await expect(update).toHaveCount(0);
});

test("app não repete o aviso após reabrir com o pacote antigo nem anuncia versões anteriores", async ({
  page,
  context,
}) => {
  const path = "/tests/mobile-performance-harness.html?update#capitulo";
  let version = "v0";
  await context.route("**/eternal-version.json*", (route) => route.fulfill({ json: { version } }));
  const button = { name: "Atualizar", exact: true };
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", button)).toHaveCount(0);
  version = "v2";
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await page.getByRole("button", { name: "Depois", exact: true }).click();
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", button)).toHaveCount(0);
  version = "v3";
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await Promise.all([page.waitForEvent("load"), page.getByRole("button", button).click()]);
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(new URL(path, page.url()).href);
  await expect(page.getByRole("button", button)).toHaveCount(0);
  const reopened = await context.newPage();
  await page.close();
  await reopened.goto(path);
  await reopened.waitForLoadState("networkidle");
  await expect(reopened.getByRole("button", button)).toHaveCount(0);
  version = "v4";
  await reopened.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(reopened.getByRole("button", button)).toBeVisible();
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
