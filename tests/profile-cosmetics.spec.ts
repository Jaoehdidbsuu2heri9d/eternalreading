import { expect, test, type Page } from "@playwright/test";
import { cosmeticShopFixtures, installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

const ownProfile = {
  id: "20000000-0000-4000-8000-000000000001",
  username: "leitora_teste",
  display_name: "Leitora de teste",
  avatar_path: null,
  avatar_url: null,
  bio: "Colecionando histórias e novos mundos.",
  plan: "eternal_sunshine",
  level: 30,
  xp: 1500,
  created_at: "2026-01-01T00:00:00Z",
  gif_banner_path: null,
  gif_banner_equipped: false,
};
async function installProfile(page: Page, catalogError = false, effectStyle = "aurora") {
  const effect = cosmeticShopFixtures.find(
    (item) => item.kind === "effect" && item.effect?.style === effectStyle,
  )!;
  const state = await installCosmeticShopFixture(page, {
    ownedIds: [effect.id, cosmeticShopFixtures[7]!.id],
    equippedIds: [effect.id, cosmeticShopFixtures[7]!.id],
    catalogError,
  });
  await page.route("**/rpc/public_profile_by_username", (route) =>
    route.fulfill({ contentType: "application/json", body: JSON.stringify([ownProfile]) }),
  );
  await page.route("**/rpc/profile_public_stats", (route) =>
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        works_read: 3,
        chapters_read: 16,
        achievements_count: 2,
        current_streak: 1,
        best_streak: 4,
        week_chapters: 7,
        weekly_activity: [],
      }),
    }),
  );
  return state;
}

for (const [width, style] of [
  [360, "storm"],
  [390, "kitsune"],
  [390, "shadow-army"],
  [768, "shadow-army"],
  [1024, "shadow-army"],
  [1440, "shadow-army"],
] as const) {
  test(`new ${style} artwork stays inside the actual profile and preserves controls at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const state = await installProfile(page, false, style);
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    const art = page.locator(`[data-profile-effect="${style}"]`);
    await expect(art).toBeVisible();
    await expect(art).toHaveAttribute("data-effect-static", "true");
    await expect(
      page.getByRole("heading", { name: "Leitora de teste", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".frame-artwork").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    const actions = await page.locator(".profile-art-actions").boundingBox();
    const focal = await art.locator("[data-profile-focal]").boundingBox();
    expect(actions).not.toBeNull();
    expect(focal).not.toBeNull();
    // Allow for the transparent margin around SVG artwork.
    expect(
      focal!.y + focal!.height * 0.9 <= actions!.y || focal!.x + focal!.width * 0.95 <= actions!.x,
    ).toBe(true);
    if (style === "shadow-army") {
      const knight = await art.locator(".manhwa-art__eyes").last().boundingBox();
      const stage = await art.boundingBox();
      expect(knight!.y).toBeGreaterThan(stage!.y);
      expect(knight!.x + knight!.width).toBeLessThan(stage!.x + stage!.width);
    }
    await page.screenshot({ path: testInfo.outputPath(`profile-${style}-${width}.png`) });
    await page.getByRole("link", { name: "Personalizar", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Personalizar", exact: true })).toBeVisible();
    expect(state.purchases).toEqual([]);
    expect(state.equipment).toEqual([]);
  });
}

for (const width of [320, 390, 768, 1440]) {
  test(`equipped artwork and profile controls remain readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 940 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await installProfile(page);
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    await expect(
      page.getByRole("heading", { name: "Leitora de teste", exact: true }),
    ).toBeVisible();
    await expect(page.locator("[data-profile-effect=aurora]")).toBeVisible();
    await expect(page.locator(".frame-artwork").first()).toBeVisible();
    expect(
      await page
        .locator("[data-profile-effect=aurora]")
        .evaluate((element) => getComputedStyle(element).pointerEvents),
    ).toBe("none");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    ).toBe(true);
    await page.getByRole("link", { name: "Personalizar", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Personalizar", exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("inventory previews the real frame, pauses motion, and equips only on request", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const state = await installProfile(page);
  await page.goto("/tests/cosmetics-harness.html?page=inventory");
  await page.getByRole("button", { name: "Prévia de Moldura Sakura", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Leitora de teste", { exact: true })).toBeVisible();
  await expect(dialog.locator(".frame-artwork[data-theme=sakura]")).toBeVisible();
  await dialog.getByRole("button", { name: "Pausar animação", exact: true }).click();
  await expect(dialog.locator(".frame-artwork")).toHaveAttribute("data-motion", "static");
  expect(state.equipment).toEqual([]);
  expect(state.purchases).toEqual([]);
  await dialog.getByRole("button", { name: "Desequipar", exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(state.equipment).toEqual([
    { function: "unequip_cosmetic", itemId: cosmeticShopFixtures[7]!.id },
  ]);
  expect(state.purchases).toEqual([]);
});

test("inventory reports a failed catalog and can retry without pretending it is empty", async ({
  page,
}) => {
  const state = await installProfile(page, true);
  await page.goto("/tests/cosmetics-harness.html?page=inventory");
  await expect(page.getByRole("alert")).toContainText("Não foi possível carregar o inventário");
  state.catalogError = false;
  await page.getByRole("button", { name: "Tentar novamente", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Prévia de Jardim de Sakura", exact: true }),
  ).toBeVisible();
});

test("o teatro amplia o efeito sem alterar o equipamento e mantém a pausa", async ({ page }) => {
  const state = await installProfile(page, false, "storm");
  await page.goto("/tests/cosmetics-harness.html?page=profile");
  await page.getByRole("button", { name: "Pausar efeito" }).click();
  await expect(page.locator("[data-profile-effect=storm]")).toHaveAttribute(
    "data-effect-static",
    "true",
  );
  await page.getByRole("button", { name: "Ampliar", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("[data-profile-effect=storm]")).toHaveAttribute(
    "data-effect-static",
    "true",
  );
  await dialog.getByRole("button", { name: "Reproduzir efeito" }).click();
  await expect(dialog.locator("[data-profile-effect=storm]")).not.toHaveAttribute(
    "data-effect-static",
    "true",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Ampliar", exact: true })).toBeFocused();
  expect(state.equipment).toEqual([]);
});

test("visual equipado mostra as peças sem alterar o perfil no celular", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 890 });
  const state = await installProfile(page);
  await page.goto("/tests/cosmetics-harness.html?page=profile");
  const outfit = page.locator(".reader-outfit");
  await expect(outfit.locator("summary")).toContainText("2 peças");
  await expect(outfit.getByRole("list")).toBeHidden();
  await outfit.locator("summary").click();
  await expect(outfit.getByText("Moldura Sakura")).toBeVisible();
  await expect(outfit.getByText("Aurora Boreal")).toBeVisible();
  await expect(page.getByText(/Invalid Date/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(state.equipment).toHaveLength(0);
});

test("perfil no celular recupera falhas e carrega a vitrine ao aproximar da tela", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await installProfile(page);
  let fail = true;
  let requests = 0;
  await page.route("**/rpc/public_profile_by_username", (route) =>
    fail ? route.fulfill({ status: 503, json: { message: "indisponível" } }) : route.fallback(),
  );
  await page.route("**/rpc/profile_achievements", (route) => {
    requests++;
    return route.fulfill({ json: [] });
  });
  await page.goto("/tests/cosmetics-harness.html?page=profile");
  await expect(page.getByText("Não foi possível carregar o perfil.")).toBeVisible();
  fail = false;
  await page.getByRole("button", { name: "Tentar novamente" }).first().click();
  await expect(page.getByRole("heading", { name: ownProfile.display_name })).toBeVisible();
  expect(requests).toBe(0);
  await page.locator("#trofeus").scrollIntoViewIfNeeded();
  await expect(page.getByText("Sua vitrine ainda está vazia")).toBeVisible();
  expect(requests).toBe(1);
});

test.describe("perfil no Android", () => {
  test.use({ userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36", viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });

  async function installCinema(page: Page, complete = false) {
    await page.addInitScript(() => {
      localStorage.setItem("eternal-performance-preference", "auto");
      Object.defineProperty(navigator, "deviceMemory", { value: 8 });
      Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
      // Deterministic frame timestamps independent of the CI host GPU.
      const request = window.requestAnimationFrame.bind(window);
      let last = -1, clock = 0;
      window.requestAnimationFrame = callback => request(time => {
        if (time !== last) {
          clock += Number(document.documentElement.dataset["step"] || 16);
          last = time;
        }
        callback(clock);
      });
    });
    await installProfile(page);
    await page.route("**/rest/v1/user_cosmetics?*", r => r.fulfill({
      json: (complete ? ["frame", "banner", "border", "title", "effect", "badge", "background", "theme"] : ["frame"])
        .map(kind => ({ equipped: true, cosmetic: {
          kind, slug: `supreme-umbra-${kind}`, name: "Umbra", preview: "#bf91ff", animation: "pulse",
          effect: kind === "effect" ? { style: "shadow-army" } : null,
        } })),
    }));
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    const profile = page.locator(".reader-profile");
    await expect(profile.locator(".film-entry[data-house=umbra]")).toBeVisible({ timeout: 12000 });
    await expect(profile.locator(".reader-cover video, [data-profile-effect]")).toHaveCount(0);
    return profile;
  }

  test("celular fluido exibe a entrada antes da moldura animada", async ({ page }) => {
    const profile = await installCinema(page);
    await expect(profile.locator(".supreme-frame[data-running=true]")).toBeVisible();
    await expect(profile.locator(".profile-ceremony")).toHaveCount(0);
    await expect(profile).toHaveAttribute("data-profile-quality", "full");
    await page.getByRole("button", { name: "Usar perfil leve" }).click();
    await expect(profile).toHaveAttribute("data-profile-quality", "light");
  });

  test("Umbra completo separa a entrada das camadas e retoma sem repetir a cena", async ({ page }) => {
    const profile = await installCinema(page, true);
    await expect(profile.locator(".pr-crown, .pr-flight, .pr-knight")).toHaveCount(0);
    await expect(profile.locator(".supreme-frame[data-running=true]")).toBeVisible();
    await expect(profile.locator(".reader-cover .supreme-atmosphere[data-running=true]")).toBeVisible();
    await expect(profile.locator(".pr-crown")).toBeVisible();
    await expect(profile.locator(".reader-cover .pr-knight")).toBeVisible();
    await expect(profile.locator(".domain-signature")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await profile.locator(".reader-mobile-art").scrollIntoViewIfNeeded();
    await expect(profile.locator(".reader-mobile-art [data-profile-effect=shadow-army]")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    const visibility = (hidden: boolean) => page.evaluate(value => {
      Object.defineProperty(document, "hidden", { configurable: true, value });
      Object.defineProperty(document, "visibilityState", { configurable: true, value: value ? "hidden" : "visible" });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
    await visibility(true);
    await expect(profile.locator(".pr-crown, .pr-flight, [data-profile-effect]")).toHaveCount(0);
    await visibility(false);
    await expect(profile.locator(".pr-crown")).toBeVisible();
    await expect(profile.locator(".film-entry")).toHaveCount(0);
    await page.getByRole("button", { name: "Usar perfil leve" }).click();
    await expect(profile.locator(".reader-mobile-art, .pr-flight, .pr-crown, .domain-signature")).toHaveCount(0);
  });

  test("a moldura Aureon fica fora do nome e da biografia no aniversário", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("eternal-performance-preference", "balanced");
      Object.defineProperty(navigator, "deviceMemory", { value: 6 });
      Object.defineProperty(navigator, "hardwareConcurrency", { value: 6 });
    });
    await installProfile(page);
    await page.route("**/rest/v1/user_cosmetics?*", r => r.fulfill({
      json: ["frame", "banner"].map(kind => ({ equipped: true, cosmetic: {
        kind, slug: `supreme-aureon-${kind}`, name: "Aureon", preview: "#ffc571",
      } })),
    }));
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    const frame = page.locator(".reader-identity .supreme-jewel img");
    await expect(frame).toBeVisible();
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-eternal-ball", "");
      const event = document.createElement("div");
      event.className = "event-global";
      event.innerHTML = '<div class="event-atmosphere" data-event-decoration="stars"></div>';
      document.body.appendChild(event);
    });
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 800 });
      const art = (await frame.boundingBox())!;
      for (const selector of [".reader-handle", ".reader-identity h1", ".pr-bio"]) {
        const text = (await page.locator(selector).boundingBox())!;
        expect(art.x + art.width <= text.x || art.y + art.height <= text.y).toBe(true);
      }
      expect(art.x).toBeGreaterThanOrEqual(0);
    }
    const decoration = page.locator(".event-global .event-atmosphere");
    await expect(decoration).toHaveCSS("display", "none");
    await decoration.evaluate(el => el.setAttribute("data-event-decoration", "snow"));
    await expect(decoration).toHaveCSS("display", "none");
  });

  test("queda de FPS interrompe a cena e reduz os efeitos sem perder o perfil", async ({ page }) => {
    const profile = await installCinema(page);
    await page.evaluate(() => { document.documentElement.dataset["step"] = "36"; });
    await expect(profile).toHaveAttribute("data-profile-quality", "balanced");
    await expect(profile.locator(".film-entry")).toHaveCount(0);
    await page.evaluate(() => { document.documentElement.dataset["step"] = "300"; });
    await expect(profile).toHaveAttribute("data-profile-quality", "light");
    await expect(profile.getByRole("heading", { name: ownProfile.display_name })).toBeVisible();
    await expect(profile).toHaveAttribute("data-mobile-effects", "animated");
    await expect(profile.locator(".cinema-trail")).toHaveCount(1);
    await expect(profile.locator(".reader-local-seal")).toHaveCount(0);
  });

  test("recarregar durante a entrada não inicia outra cena", async ({ page }) => {
    await installCinema(page);
    await page.evaluate(() => {
      history.replaceState({}, "", "/tests/cosmetics-harness.html?page=profile");
      sessionStorage.removeItem("eternal-profile-cinema-until");
    });
    await page.reload();
    const profile = page.locator(".reader-profile");
    await expect(profile).toHaveAttribute("data-profile-quality", "balanced");
    await page.evaluate(async () => {
      for (let i = 0; i < 50; i++) await new Promise(requestAnimationFrame);
    });
    await expect(profile).toHaveAttribute("data-profile-quality", "balanced");
    await expect(profile.locator(".profile-ceremony")).toHaveCount(0);
  });

  for (const slug of ["supreme-umbra-frame", "aura-phoenix", "relic-cat", "nova-colecao"]) {
    test("Cinema Lite em 2 GB · " + slug, async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "deviceMemory", { value: 2 });
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
      });
      await installProfile(page);
      await page.route("**/rest/v1/user_cosmetics?*", r => r.fulfill({
        json: [{ equipped: true, cosmetic: { kind: "frame", slug, name: slug, preview: "#bc91fa", animation: "pulse" } }],
      }));
      await page.goto("/tests/cosmetics-harness.html?page=profile");
      const seal = page.locator('.reader-cover [data-cinema="lite"]');
      await expect(seal).toHaveCSS("animation-duration", "1.5s");
      await expect(seal).toHaveCSS("pointer-events", "none");
      await expect(seal).toHaveAttribute("data-theme", slug === "supreme-umbra-frame" ? "umbra" : slug);
      await expect(seal.locator("svg")).toHaveCount(2);
      await expect(page.locator(".profile-ceremony, .film-entry, .reader-cover video, .reader-cover canvas")).toHaveCount(0);
      await expect(seal).toHaveCount(0);
      const loop = page.locator(".reader-cover .cinema-trail");
      await expect(loop).toBeVisible();
      const position = () => loop.evaluate(el => getComputedStyle(el).transform);
      const before = await position();
      await expect.poll(position).not.toBe(before);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(loop).toHaveCount(0);
      await expect(page.getByRole("heading", { name: ownProfile.display_name })).toBeVisible();
    });
  }

  test("Cinema Lite respeita modo leve e interrompe a entrada em perda gráfica", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "light"));
    await installProfile(page);
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    const seal = page.locator('[data-cinema="lite"]');
    await expect(seal).toBeVisible();
    await page.evaluate(() => {
      const canvas = document.body.appendChild(document.createElement("canvas"));
      canvas.dispatchEvent(new Event("webglcontextlost"));
      canvas.remove();
    });
    await expect(seal).toHaveCount(0);
    await expect(page.getByText("Proteção gráfica ativa")).toBeVisible();
    await expect(page.getByRole("button", { name: "Usar perfil leve" })).toBeEnabled();
  });

  test("celular com pouca memória mantém a entrada pesada desativada mesmo em Completo", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "deviceMemory", { value: 2 });
      Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
    });
    await installProfile(page);
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    await expect(page.locator(".reader-profile")).toHaveAttribute("data-mobile-effects", "animated");
    await expect(page.locator(".profile-ceremony, .film-entry, .reader-cover video")).toHaveCount(0);
  });

  for (const mode of ["light", "balanced", "auto", "full"]) {
    test(`perfil leve mantém moldura e banner animados no modo ${mode}`, async ({ page }) => {
      await page.addInitScript(value => {
        localStorage.setItem("eternal-performance-preference", value);
        localStorage.setItem("eternal-profile-light", "1");
      }, mode);
      await installProfile(page);
      await page.route("**/rest/v1/user_cosmetics?*", r => r.fulfill({
        json: ["frame", "banner"].map(kind => ({ equipped: true, cosmetic: {
          kind, slug: `supreme-aureon-${kind}`, name: "Aureon", preview: "#ffc571", animation: "pulse",
        } })),
      }));
      await page.goto("/tests/cosmetics-harness.html?page=profile");
      const profile = page.locator(".reader-profile");
      await expect(profile.getByRole("button", { name: "Ver efeitos" })).toBeVisible();
      const orbit = profile.locator(".supreme-orbit").first();
      const banner = profile.locator(".reader-cover img");
      await expect(orbit).toHaveCSS("animation-name", "supreme-turn");
      await expect(banner).toHaveCSS("animation-name", "reader-cover-drift");
      for (const el of [orbit, banner]) {
        const time = () => el.evaluate(node => Number(node.getAnimations()[0]?.currentTime));
        const start = await time();
        await expect.poll(time).toBeGreaterThan(start);
      }
      await expect(profile.locator(".profile-ceremony, .pr-flight, .reader-mobile-art")).toHaveCount(0);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(banner).toHaveCSS("animation-name", "none");
      await expect(orbit).toHaveCSS("animation-name", "none");
    });
  }

  test("Jubileu completo mantém efeitos locais em celular intermediário", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("eternal-performance-preference", "balanced");
      Object.defineProperty(navigator, "deviceMemory", { value: 6 });
      Object.defineProperty(navigator, "hardwareConcurrency", { value: 6 });
    });
    await installProfile(page);
    const slots = ["frame", "banner", "border", "title", "effect", "badge", "background", "theme"];
    const items = slots.map((kind) => ({
      equipped: true,
      cosmetic: { kind, slug: `supreme-jubileu-${kind}`, name: "Jubileu", preview: "#ffd700" },
    }));
    await page.route("**/rest/v1/user_cosmetics?*", r => r.fulfill({ json: items }));
    await page.route("**/rpc/profile_presence_by_id", r =>
      r.fulfill({ json: [{ styles: ["touch", "aura", "card"], palette: "violet" }] }),
    );
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    const profile = page.locator(".reader-profile");
    await expect(profile.getByText("Domínio completo", { exact: true })).toBeVisible();
    await expect(profile.getByRole("button", { name: "Cartão de leitor" })).toBeVisible();
    const layers = profile.locator(".domain-signature, .pr-light, .pr-burst, .profile-ceremony, video, [data-profile-effect], .pr-knight");
    await expect(layers).toHaveCount(0);
    await expect(profile.locator(".reader-cover img")).toHaveAttribute("src", "/collections/supreme/jubileu-banner.svg");
    await expect(profile).toHaveAttribute("data-mobile-effects", "animated");
    await expect(layers).toHaveCount(0);
    await expect(profile.locator(".supreme-frame[data-house=jubileu]")).toHaveAttribute("data-running", "true");
    await expect(profile.locator(".reader-local-seal[data-house=jubileu]")).toHaveCSS("animation-duration", "2.5s");
    await expect(profile.locator(".supreme-orbit").first()).toHaveCSS("animation-name", "supreme-turn");
    await expect(profile.locator(".supreme-orbit").first()).toHaveCSS("animation-play-state", "running");
    await page.getByRole("button", { name: "Usar perfil leve" }).click();
    await expect(layers).toHaveCount(0);
  });

  test("Aureon em Android de 4 GB anima a arte mesmo no automático econômico", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("eternal-performance-preference", "auto");
      Object.defineProperty(navigator, "deviceMemory", { value: 4 });
      Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
    });
    await installProfile(page);
    await page.route("**/rest/v1/user_cosmetics?*", r => r.fulfill({
      json: ["frame", "banner"].map(kind => ({ equipped: true, cosmetic: {
        kind, slug: `supreme-aureon-${kind}`, name: "Aureon", preview: "#ffc571",
      } })),
    }));
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    const profile = page.locator(".reader-profile");
    await expect(profile.locator(".reader-local-seal[data-house=aureon]")).toHaveCount(1);
    await expect(profile.locator(".supreme-orbit").first()).toHaveCSS("animation-name", "supreme-turn");
    await expect(profile.locator(".supreme-orbit").first()).toHaveCSS("animation-play-state", "running");
    const orbit = profile.locator(".supreme-orbit").first();
    const before = await orbit.evaluate(el => getComputedStyle(el).rotate);
    await expect.poll(() => orbit.evaluate(el => getComputedStyle(el).rotate)).not.toBe(before);
    await expect(profile.locator(".reader-cover img")).toHaveCSS("animation-name", "reader-cover-drift");
    await expect(profile.locator(".film-entry, video, .profile-ceremony")).toHaveCount(0);
    await page.getByRole("button", { name: "Usar perfil leve" }).click();
    await expect(profile.locator(".reader-local-seal")).toHaveCount(0);
    await page.getByRole("button", { name: "Ver efeitos" }).click();
    await expect(profile.locator(".reader-local-seal")).toHaveCount(1);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(profile.getByText("Movimento reduzido no aparelho")).toBeVisible();
    await expect(profile.locator(".reader-local-seal")).toHaveCount(0);
  });

  test("abre sem cinema e permite ver os efeitos sem mudar os itens", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "auto"));
    const state = await installProfile(page, false, "storm");
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    await expect(page.locator(".reader-profile")).toHaveAttribute("data-compact-profile", "true");
    await expect(page.getByRole("heading", { name: ownProfile.display_name })).toBeVisible();
    await expect(page.locator(".profile-ceremony, [data-profile-effect], .reader-cover video")).toHaveCount(0);
    await expect(page.locator(".reader-profile[data-mobile-effects]")).toBeVisible();
    await expect(page.locator(".profile-ceremony, [data-profile-effect], .reader-cover video")).toHaveCount(0);
    await page.getByRole("button", { name: "Usar perfil leve" }).click();
    await expect(page.locator("[data-mobile-effects]")).toHaveCount(0);
    // The test router replaces the harness URL with the public profile route.
    await page.evaluate(() => {
      history.replaceState({}, "", "/tests/cosmetics-harness.html?page=profile");
      localStorage.setItem("eternal-performance-preference", "full");
    });
    await page.reload();
    await expect(page.getByRole("button", { name: "Ver efeitos", exact: true })).toBeVisible();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("button", { name: "Ver efeitos", exact: true }).click();
    await expect(page.locator(".reader-profile")).toHaveAttribute("data-mobile-effects", "still");
    expect(state.equipment).toHaveLength(0);
  });
});


test("o perfil autoriza somente as capas próximas, em lotes de doze", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await installProfile(page);
  const batches: string[][] = [];
  const items = Array.from({ length: 25 }, (_, i) => ({
    id: String(i), title: "Obra " + i, slug: "obra-" + i, views: 0,
    cover_url: "/api/public/media/capa-" + i, banner_url: "/api/public/media/banner-" + i,
  }));
  await page.route("**/rpc/public_profile_favorites", r => r.fulfill({ json: { total: items.length, items } }));
  await page.route("**/api/public/media/sign", r => {
    const paths = r.request().postDataJSON().paths as string[];
    batches.push(paths);
    return r.fulfill({ json: { signed: paths.map(key => ({ key, url: "/favicon.png" })) } });
  });
  await page.goto("/tests/cosmetics-harness.html?page=profile");
  await expect(page.getByRole("heading", { name: ownProfile.display_name })).toBeVisible();
  expect(batches).toHaveLength(0);
  await page.locator("#favoritos").scrollIntoViewIfNeeded();
  await expect(page.locator(".eternal-manga-card")).toHaveCount(12);
  const more = page.getByRole("button", { name: "Mostrar mais favoritos" });
  await more.click();
  await expect(page.locator(".eternal-manga-card")).toHaveCount(24);
  await more.click();
  await expect(page.locator(".eternal-manga-card")).toHaveCount(25);
  expect(batches.map(b => b.length)).toEqual([12,12,1]);
  expect(batches.flat().every(key => key.startsWith("capa-"))).toBe(true);
});

for (const width of [360, 1440]) {
  test("perfil de lançamento · conjunto leve e replay em " + width, async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL,
      viewport: { width, height: 900 },
      ...(width === 360 ? { isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36" } : {}),
    });
    await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "light"));
    await installProfile(page);
    await page.route("**/rest/v1/user_cosmetics?*", r => r.fulfill({
      json: ["frame","banner","badge","title","effect","theme","background","border"].map(kind => ({
        equipped: true, cosmetic: {kind,slug:"supreme-aureon-"+kind,name:"Eclipse",preview:"#ffd174",animation:"pulse"},
      })),
    }));
    await page.goto("/tests/cosmetics-harness.html?page=profile");
    const root = page.locator(".reader-showcase");
    const entry = root.locator('[data-cinema="lite"]');
    await expect(entry).toBeVisible();
    await expect(root.locator(".domain-pin[data-domain=aureon]")).toBeVisible();
    await expect(root.locator(".reader-xp")).toContainText("Nível 30");
    await expect(root.locator(".reader-mobile-art, .reader-controls")).toHaveCount(0);
    await expect(entry).toHaveCount(0);
    const replay = root.getByRole("button", {name:"Rever entrada"});
    await replay.click();
    await expect(entry).toBeVisible();
    await page.emulateMedia({reducedMotion:"reduce"});
    await expect(entry).toHaveCount(0);
    await expect(replay).toHaveCount(0);
    await expect(root.getByRole("link",{name:"Personalizar",exact:true})).toBeVisible();
    await page.close();
  });
}

test("foto em GIF valida o arquivo, mostra a animação e salva a capa estática antes do original", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installProfile(page);
  const files: string[] = [];
  await page.route("**/storage/v1/object/avatars/**", route => {
    files.push(new URL(route.request().url()).pathname.split("/").pop()!);
    return route.fulfill({ json: { Key: files.at(-1) } });
  });
  let path = "";
  await page.route("**/rest/v1/profiles?*", route => {
    if (route.request().method() !== "PATCH") return route.fallback();
    path = route.request().postDataJSON().avatar_path;
    return route.fulfill({ json: { id: ownProfile.id } });
  });
  await page.goto("/tests/cosmetics-harness.html?page=profile");
  await page.getByRole("button", { name: "Editar perfil" }).click({ timeout: 12000 });
  const editor = page.locator("#foto");
  const picker = editor.getByLabel("Escolher foto");
  await expect(picker).toHaveAttribute("accept", /image\/gif/);
  const gif = { name: "foto.gif", mimeType: "image/gif", buffer: Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64") };
  await picker.setInputFiles({ ...gif, mimeType: "image/png" });
  await expect(editor.getByRole("status")).toContainText("formato informado");
  const large = Buffer.from(gif.buffer);
  large.writeUInt16LE(513, 6);
  await picker.setInputFiles({ ...gif, buffer: large });
  await expect(editor.getByRole("status")).toContainText("512");
  await picker.setInputFiles(gif);
  await expect(editor.locator('img[src^="blob:"]')).toBeVisible();
  await editor.getByRole("button", { name: "Salvar foto" }).click();
  await expect(editor.getByRole("status")).toContainText("Foto atualizada");
  expect(path).toMatch(/\/\d+\.gif$/);
  expect(files).toEqual([path.split("/")[1] + ".png", path.split("/")[1]]);
});
