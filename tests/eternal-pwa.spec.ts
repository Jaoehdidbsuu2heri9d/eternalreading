import { expect, test, type Page } from "@playwright/test";

test("real browser: install manifest and generic offline navigation", async ({ page, context }) => {
  await page.goto("/pwa/offline.html");
  const ready = await page.evaluate(async () => {
    const response = await fetch("/manifest.webmanifest");
    const manifest = await response.json();
    const reg = await navigator.serviceWorker.register("/eternal-sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise<void>((resolve) => {
        navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), {
          once: true,
        });
        if (navigator.serviceWorker.controller) resolve();
      });
    return { display: manifest.display, scope: reg.scope, keys: await caches.keys() };
  });
  expect(ready.display).toBe("standalone");
  expect(ready.scope).toMatch(/\/$/);
  expect(ready.keys).toContain("eternal-pwa-public-v1");
  const files = await page.evaluate(async () =>
    (await (await caches.open("eternal-pwa-public-v1")).keys()).map(
      (request) => new URL(request.url).pathname,
    ),
  );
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

test("ao retomar preserva o endereço e não entra em ciclo se o documento ainda estiver antigo", async ({
  page,
}) => {
  let loads = 0;
  let release = 100;
  await page.route("**/inicio?aba=hoje", (route) => {
    loads++;
    return route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: "<main>Atualizado</main>",
    });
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

test("detecta no leitor, espera entre capítulos e atualiza na volta ao início", async ({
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
  expect(probes).toBeGreaterThan(0);
  const duringReading = probes;
  await expect(page).toHaveURL(/ler\/obra\/2$/);
  await page.evaluate(() => {
    history.pushState(null, "", "/inicio");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.getByText("Início novo")).toBeVisible();
  expect(probes).toBe(duringReading);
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
  expect(
    await page.evaluate(() => sessionStorage.getItem("eternal:live-update:attempt")),
  ).toBeNull();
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
  expect(probes).toBeGreaterThan(0);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.clock.fastForward(8000);
  expect(
    await page.evaluate(() => sessionStorage.getItem("eternal:live-update:attempt")),
  ).toBeNull();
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

test("a verificação de 60 s sobrevive à rolagem e aplica após a pausa", async ({ page }) => {
  await page.clock.install();
  let probes = 0;
  await page.route("**/eternal-version.json*", (r) =>
    r.fulfill({ json: { version: ++probes === 1 ? 100 : 101 } }),
  );
  await page.route("**/perfil/leitora", (r) =>
    r.fulfill({ body: "Perfil atualizado", contentType: "text/html" }),
  );
  await openVersion(page, "/perfil/leitora", 100);
  await expect.poll(() => probes).toBe(1);
  await page.waitForLoadState("networkidle");
  for (let step = 0; step < 31; step++) {
    await page.evaluate(() => window.dispatchEvent(new WheelEvent("wheel")));
    await page.clock.fastForward(2000);
  }
  expect(probes).toBe(2);
  await expect(page.locator("#eternal-offline")).toBeVisible();
  await page.clock.fastForward(3000);
  await expect(page.getByText("Perfil atualizado")).toBeVisible();
});

test("protege rascunho sem foco e aguarda a gravação ao sair do leitor", async ({ page }) => {
  await page.clock.install();
  await page.route("**/eternal-version.json*", (r) => r.fulfill({ json: { version: 101 } }));
  await page.route("**/loja", (r) =>
    r.fulfill({ body: "Loja atualizada", contentType: "text/html" }),
  );
  await openVersion(page, "/ler/obra/2", 100);
  await page.evaluate(async () => {
    const mod = "/src/lib/silent-update.ts";
    const { holdUpdate } = await import(mod);
    window.addEventListener("saved", holdUpdate(), { once: true });
    history.pushState(null, "", "/loja");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await page.waitForLoadState("networkidle");
  await page.clock.fastForward(6000);
  await expect(page.locator("#eternal-offline")).toBeVisible();
  await page.evaluate(() => {
    const field = document.body.appendChild(document.createElement("textarea"));
    field.value = "Meu comentário";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    window.dispatchEvent(new Event("saved"));
  });
  await page.clock.fastForward(6000);
  await expect(page.locator("textarea")).toHaveValue("Meu comentário");
  await page.locator("textarea").evaluate((el) => el.remove());
  await page.clock.fastForward(6000);
  await expect(page.getByText("Loja atualizada")).toBeVisible();
});

test("uma versão antiga entregue duas vezes é tentada de novo e confirmada pelo JS novo", async ({
  page,
}) => {
  await page.clock.install();
  let loads = 0;
  await page.route("**/eternal-version.json*", (r) => r.fulfill({ json: { version: 101 } }));
  await page.route("**/rpg", (r) =>
    r.fulfill({ body: "Rodada " + ++loads, contentType: "text/html" }),
  );
  await openVersion(page, "/rpg", 100);
  await page.waitForLoadState("networkidle");
  await page.clock.fastForward(3000);
  await expect(page.getByText("Rodada 1")).toBeVisible();
  await openVersion(page, "/rpg", 100);
  await page.waitForLoadState("networkidle");
  await page.clock.fastForward(10000);
  expect(loads).toBe(1);
  await page.clock.fastForward(55000);
  await expect(page.getByText("Rodada 2")).toBeVisible();
  await openVersion(page, "/rpg", 101);
  await page.waitForLoadState("networkidle");
  expect(
    await page.evaluate(() => sessionStorage.getItem("eternal:live-update:attempt")),
  ).toBeNull();
  await page.clock.fastForward(180000);
  expect(loads).toBe(2);
});

test("falha temporária é repetida e telas protegidas continuam abertas", async ({ page }) => {
  await page.clock.install();
  let probes = 0;
  await page.route("**/eternal-version.json*", (r) =>
    ++probes === 1 ? r.fulfill({ status: 503 }) : r.fulfill({ json: { version: 101 } }),
  );
  await openVersion(page, "/admin", 100);
  await expect.poll(() => probes).toBe(1);
  await page.waitForLoadState("networkidle");
  await page.clock.fastForward(10500);
  await expect.poll(() => probes).toBe(2);
  for (const path of ["/admin", "/configuracoes", "/assinatura", "/amigos", "/ler/obra/3"]) {
    await page.evaluate((p) => {
      history.pushState(null, "", p);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, path);
    await page.clock.fastForward(5000);
    await expect(page.locator("#eternal-offline")).toBeVisible();
  }
});

test("app e navegador identificam o código em execução, sem dados da conta", async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { __ETERNAL_BUILD__: 1798716655542 }));
  await page.goto("/pwa/offline.html");
  const headers = await page.evaluate(async () => {
    const file = "/src/lib/silent-update.ts";
    const { tagBuild } = await import(file);
    const entries: string[][] = [];
    const rpc = { setHeader: (name: string, value: string) => entries.push([name, value]) };
    tagBuild(rpc);
    Object.defineProperty(navigator, "standalone", { value: true });
    tagBuild(rpc);
    return entries;
  });
  expect(headers).toEqual([
    ["X-Client-Info", "eternal-web/1798716655542"],
    ["X-Client-Info", "eternal-app/1798716655542"],
  ]);
});

test("não consulta em segundo plano e confere assim que a tela volta", async ({ page }) => {
  await page.clock.install();
  let checks = 0;
  await page.route("**/eternal-version.json*", (r) =>
    r.fulfill({ json: { version: ++checks === 1 ? 100 : 101 } }),
  );
  await page.route("**/explorar", (r) =>
    r.fulfill({ body: "Atualizado ao voltar", contentType: "text/html" }),
  );
  await openVersion(page, "/explorar", 100);
  await expect.poll(() => checks).toBe(1);
  await page.waitForLoadState("networkidle");
  const hidden = (value: boolean) =>
    page.evaluate((v) => {
      Object.defineProperty(document, "hidden", { value: v, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, value);
  await hidden(true);
  await page.clock.fastForward(240000);
  expect(checks).toBe(1);
  await hidden(false);
  await expect.poll(() => checks).toBe(2);
  await page.waitForLoadState("networkidle");
  await page.clock.fastForward(3000);
  await expect(page.getByText("Atualizado ao voltar")).toBeVisible();
});
