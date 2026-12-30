import { expect, test, type Page } from "@playwright/test";
const home = "/tests/ui-harness.html?page=home&finale";
const boss = "O Devorador de Eras";
const player = (page: Page) => page.getByRole("region", { name: "Trilha do confronto final" });
const live = () => ({
  boss,
  state: "active",
  id: 99,
  hp: 100,
  maximum: 100,
  hits: 0,
  fighters: 1,
  refresh: 45,
  pending: [],
  endsAt: new Date(Date.now() + 3600000).toISOString(),
});

for (const width of [360, 390, 768, 1440]) {
  test("Trilha, pausa e leitura em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 850 });
    await page.route("**/rpc/eternal_anomaly", (r) => r.fulfill({ json: live() }));
    await page.goto(home);
    const panel = player(page);
    const track = panel.locator("audio");
    await expect(panel).toBeVisible();
    await page.getByRole("button", { name: "Fechar aviso da anomalia" }).click();
    if (await panel.getByText("Tocar").isVisible()) await panel.getByText("Tocar").click();
    await expect(panel.getByText("Pausar")).toBeVisible();
    await expect
      .poll(() => track.evaluate((el: HTMLAudioElement) => el.currentTime))
      .toBeGreaterThan(0);
    expect(await track.evaluate((el: HTMLAudioElement) => el.loop)).toBe(true);
    expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await panel.screenshot({ path: info.outputPath("controle.png") });
    await panel.getByText("Pausar").click();
    await expect(panel.getByText("Tocar")).toBeVisible();
    await page.goto(home);
    await expect(player(page).getByText("Tocar")).toBeVisible();
    expect(await track.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);
    await panel.getByText("Tocar").click();
    await expect(panel.getByText("Pausar")).toBeVisible();
    const handle = await track.elementHandle();
    await page.locator('[data-home-section="resume"] a[href^="/ler/"]').first().click();
    await expect(page.getByRole("heading", { name: "Leitura" })).toBeVisible();
    await expect(panel).toHaveCount(0);
    expect(await handle?.evaluate((el) => (el as HTMLAudioElement).paused)).toBe(true);
  });
}

test("Trilha contínua entre início, ranking, RPG e leitor", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/rpc/eternal_anomaly", (r) => r.fulfill({ json: live() }));
  await page.goto(home);
  await page.getByRole("button", { name: "Fechar aviso da anomalia" }).click();
  const panel = player(page);
  const audio = panel.locator("audio");
  await expect(panel.getByText("Pausar")).toBeVisible();
  const original = await audio.elementHandle();
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThan(0);
  const navigate = async (path: string) => {
    await page.locator(`a[href="${path}"]:visible`).first().click();
    await expect(page).toHaveURL(new RegExp(path + "$"));
    await expect(panel).toHaveCount(1);
    expect(await audio.evaluate((el, first) => el === first, original)).toBe(true);
  };
  for (const path of ["/ranking", "/rpg"]) {
    const before = await audio.evaluate((el: HTMLAudioElement) => el.currentTime);
    await navigate(path);
    await expect(audio).toHaveJSProperty("paused", false);
    expect(await audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThanOrEqual(
      before,
    );
  }
  await panel.getByText("Pausar").click();
  await navigate("/inicio");
  await expect(audio).toHaveJSProperty("paused", true);
  await panel.getByText("Tocar").click();
  await expect(panel.getByText("Pausar")).toBeVisible();
  await page.locator('[data-home-section="resume"] a[href^="/ler/"]').first().click();
  await expect(panel).toHaveCount(0);
  await page.goBack();
  await expect(panel.getByText("Pausar")).toBeVisible();
});

test("Começa ao receber a confirmação do confronto e para na vitória", async ({ page }) => {
  let state = "idle";
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("proi-proi")) requests.push(r.url());
  });
  await page.route("**/rpc/eternal_anomaly", (r) =>
    r.fulfill({ json: { ...live(), state, refresh: 1 } }),
  );
  await page.goto(home);
  await expect(page.getByRole("heading", { name: "Olá, Leitor de teste" })).toBeVisible();
  await expect(player(page)).toHaveCount(0);
  expect(requests).toHaveLength(0);
  state = "active";
  await expect(player(page)).toBeVisible();
  state = "won";
  await expect(player(page)).toHaveCount(0);
});
test("Outra anomalia não baixa a faixa", async ({ page }) => {
  await page.route("**/rpc/eternal_anomaly", (r) =>
    r.fulfill({ json: { ...live(), boss: "Outra anomalia" } }),
  );
  await page.goto(home);
  await expect(page.getByRole("button", { name: "Fechar aviso da anomalia" })).toBeVisible();
  await expect(player(page)).toHaveCount(0);
});

test("Autoplay bloqueado oferece controle e respeita o fim programado", async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    let blocked = true;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("proi-proi") && blocked) {
        blocked = false;
        return Promise.reject(new DOMException("Bloqueado", "NotAllowedError"));
      }
      return play.call(this);
    };
  });
  await page.route("**/rpc/eternal_anomaly", (r) =>
    r.fulfill({ json: { ...live(), endsAt: new Date(Date.now() + 3800).toISOString() } }),
  );
  await page.goto(home);
  await player(page).getByText("Tocar").click();
  await expect(player(page).getByText("Pausar")).toBeVisible();
  await expect(player(page)).toHaveCount(0);
});

test.describe("Trilha no celular", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      let touched = false;
      document.addEventListener(
        "click",
        () => {
          touched = true;
        },
        { capture: true, once: true },
      );
      HTMLMediaElement.prototype.play = function () {
        if (this.src.includes("proi-proi") && !touched)
          return Promise.reject(new DOMException("Gesto necessário", "NotAllowedError"));
        return play.call(this);
      };
    });
    await page.route("**/rpc/eternal_anomaly", (r) => r.fulfill({ json: live() }));
    await page.goto(home);
    await expect(player(page).getByRole("status")).toHaveText("Toque na tela para ouvir.");
  });

  test("o toque no aviso desbloqueia a música e a pausa continua valendo", async ({ page }) => {
    const panel = player(page);
    const audio = panel.locator("audio");
    await page.getByRole("button", { name: "Fechar aviso da anomalia" }).tap();
    await expect(panel.getByText("Pausar")).toBeVisible();
    await expect
      .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
      .toBeGreaterThan(0);
    await expect(panel.getByRole("status")).toHaveCount(0);
    await panel.getByText("Pausar").tap();
    await panel.getByText("Proi Proi").tap();
    await expect(audio).toHaveJSProperty("paused", true);
    await page.goto(home);
    await panel.getByText("Proi Proi").tap();
    await expect(audio).toHaveJSProperty("paused", true);
    await panel.getByText("Tocar").tap();
    await expect(panel.getByText("Pausar")).toBeVisible();
  });

  test("um toque para mudar de aba também libera a trilha", async ({ page }) => {
    const navigation = page.getByRole("navigation", { name: "Navegação inferior" });
    await navigation.getByRole("link", { name: "Explorar" }).tap();
    await expect(page.getByRole("heading", { name: "Explorar" })).toBeVisible();
    await expect(player(page).getByText("Pausar")).toBeVisible();
  });

  test("o primeiro toque para abrir a leitura não inicia a música", async ({ page }) => {
    // Revisit after the one-time notice so the resume link is unobstructed.
    await page.getByRole("button", { name: "Fechar aviso da anomalia" }).waitFor();
    await page.goto(home);
    await expect(player(page).getByRole("status")).toHaveText("Toque na tela para ouvir.");
    const requests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("proi-proi")) requests.push(req.url());
    });
    await page.locator('[data-home-section="resume"] a[href^="/ler/"]').first().tap();
    await expect(page.getByRole("heading", { name: "Leitura" })).toBeVisible();
    expect(requests).toHaveLength(0);
  });
});

test("Nêmesis sem prazo respeita a pausa anterior e encerra a trilha na vitória", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("eternal:finale:paused:fixture-reader:2", "1"),
  );
  let won = false;
  await page.route("**/rpc/eternal_anomaly", (route) =>
    route.fulfill({
      json: {
        ...live(),
        boss: "Nêmesis, o Devorador Divino",
        supreme: true,
        endsAt: "infinity",
        refresh: 1,
        state: won ? "won" : "active",
        hp: won ? 0 : 300000,
        maximum: 300000,
      },
    }),
  );
  await page.goto(home);
  const panel = player(page);
  const audio = panel.locator("audio");
  await expect(audio).toHaveJSProperty("paused", true);
  await panel.getByText("Tocar").click();
  await expect(panel.getByText("Pausar")).toBeVisible();
  await page.goto(home);
  await expect(panel).toBeVisible();
  await panel.getByText("Proi Proi").click();
  await expect(panel.getByText("Pausar")).toBeVisible();
  const handle = await audio.elementHandle();
  won = true;
  await expect(panel).toHaveCount(0);
  expect(await handle?.evaluate((el) => (el as HTMLAudioElement).paused)).toBe(true);
});
