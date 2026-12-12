import { expect, test } from "@playwright/test";

test("real browser: install manifest and generic offline navigation", async ({ page, context }) => {
  await page.goto("/pwa/offline.html");
  const ready = await page.evaluate(async () => {
    const response = await fetch("/manifest.webmanifest");
    const manifest = await response.json();
    const reg = await navigator.serviceWorker.register("/eternal-sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise<void>((resolve) => {
      navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true });
      if (navigator.serviceWorker.controller) resolve();
    });
    return { display: manifest.display, scope: reg.scope, keys: await caches.keys() };
  });
  expect(ready.display).toBe("standalone");
  expect(ready.scope).toMatch(/\/$/);
  expect(ready.keys).toContain("eternal-pwa-public-v1");
  const files = await page.evaluate(async () => (await (await caches.open("eternal-pwa-public-v1")).keys()).map((request) => new URL(request.url).pathname));
  expect(files).toEqual(["/pwa/offline.html"]);
  await context.setOffline(true);
  await page.goto("/inicio");
  await expect(page.locator("#eternal-offline")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sua jornada continua." })).toBeVisible();
  await context.setOffline(false);
});
