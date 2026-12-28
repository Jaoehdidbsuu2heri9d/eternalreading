import { expect, test, type Page } from "@playwright/test";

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

async function openVersion(page: Page, path: string, version: number) {
  await page.goto("/pwa/offline.html");
  await page.evaluate(
    async ({ path, version }) => {
      history.replaceState(null, "", path);
      const file = "/src/lib/silent-update.ts";
      const { watchUpdates } = await import(file);
      const monitor = watchUpdates(version, () => false);
      window.addEventListener("popstate", monitor.navigated);
    },
    { path, version },
  );
}

test("aplica uma versão nova uma única vez ao retomar e preserva o endereço", async ({ page }) => {
  let loads = 0;
  let release = 100;
  await page.route("**/inicio?aba=hoje", (route) => {
    loads++;
    return route.fulfill({ contentType: "text/html; charset=utf-8", body: "<main>Atualizado</main>" });
  });
  let probes = 0;
  await page.route("**/eternal-version.json*", (route) => {
    probes++;
    return route.fulfill({ json: { version: release } });
  });
  await openVersion(page, "/inicio?aba=hoje", 100);
  await expect.poll(() => probes).toBe(1);
  await page.waitForLoadState("networkidle");
  expect(loads).toBe(0);
  release = 101;
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
  );
  await expect(page.getByText("Atualizado")).toBeVisible();
  expect(loads).toBe(1);
  await openVersion(page, "/inicio?aba=hoje", 100);
  await expect.poll(() => probes).toBe(3);
  await page.waitForLoadState("networkidle");
  expect(loads).toBe(1);
});

test("não consulta no leitor, nem entre capítulos, e atualiza na volta ao início", async ({
  page,
}) => {
  let probes = 0;
  await page.route("**/eternal-version.json*", (route) => {
    probes++;
    return route.fulfill({ json: { version: 101 } });
  });
  await page.route("**/inicio", (route) =>
    route.fulfill({ contentType: "text/html; charset=utf-8", body: "<main>Início novo</main>" }),
  );
  await openVersion(page, "/ler/obra/1", 100);
  await page.evaluate(() => {
    window.dispatchEvent(new Event("online"));
    history.pushState(null, "", "/ler/obra/2");
    window.dispatchEvent(new PopStateEvent("popstate"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForLoadState("networkidle");
  expect(probes).toBe(0);
  await expect(page).toHaveURL(/ler\/obra\/2$/);
  await page.evaluate(() => {
    history.pushState(null, "", "/inicio");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.getByText("Início novo")).toBeVisible();
  expect(probes).toBe(1);
});

test("descarta a resposta atrasada se o leitor abriu um capítulo", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/eternal-version.json*", async (route) => {
    await held;
    await route.fulfill({ json: { version: 101 } });
  });
  const requested = page.waitForRequest(/eternal-version/);
  await openVersion(page, "/inicio", 100);
  await requested;
  await page.evaluate(() => history.pushState(null, "", "/ler/obra/3"));
  release();
  await page.waitForLoadState("networkidle");
  await expect(page.locator("#eternal-offline")).toHaveCount(1);
  expect(await page.evaluate(() => sessionStorage.getItem("eternal:applied-build"))).toBeNull();
});

test("aguarda o fim do envio e não recarrega com uma janela aberta", async ({ page }) => {
  let probes = 0;
  await page.route("**/eternal-version.json*", (route) => {
    probes++;
    return route.fulfill({ json: { version: 101 } });
  });
  await page.addInitScript(() => localStorage.setItem("eternal:upload:reader:multi", "1"));
  await page.clock.install();
  await openVersion(page, "/inicio", 100);
  await page.clock.fastForward(1500);
  await page.evaluate(() => {
    localStorage.removeItem("eternal:upload:reader:multi");
    document.body.appendChild(document.createElement("dialog")).showModal();
    window.dispatchEvent(new Event("online"));
  });
  await page.clock.fastForward(1500);
  await page.waitForLoadState("networkidle");
  expect(probes).toBe(0);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a publicação anterior e uma resposta inválida não provocam recarga", async ({ page }) => {
  let probes = 0;
  await page.route("**/eternal-version.json*", (route) =>
    route.fulfill({ json: { version: ++probes === 1 ? 99 : "indisponível" } }),
  );
  await openVersion(page, "/inicio", 100);
  await expect.poll(() => probes).toBe(1);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => probes).toBe(2);
  await page.waitForLoadState("networkidle");
  await expect(page.locator("#eternal-offline")).toHaveCount(1);
});
