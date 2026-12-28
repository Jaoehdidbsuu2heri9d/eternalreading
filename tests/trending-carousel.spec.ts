import { test, expect } from "@playwright/test";

for (const width of [320, 390, 768, 1440]) {
  test("roleta em alta mantém a posição e links reais em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/tests/ui-harness.html?page=home&trends=3");
    const reel = page.getByTestId("trending-carousel");
    await expect(reel).toHaveAttribute("data-active-rank", "1");
    await expect(reel.getByRole("link", { name: "Ver obra em alta: Crônicas do Portal" })).toHaveAttribute("href", "/obra/suggested");
    await reel.getByRole("button", { name: "Próxima obra" }).click();
    await expect(reel).toHaveAttribute("data-active-rank", "2");
    await expect(reel.getByText("9 leituras validadas em 7 dias")).toBeVisible();
    await reel.getByRole("button", { name: "Próxima obra" }).click();
    await expect(reel).toHaveAttribute("data-active-rank", "3");
    await reel.getByRole("button", { name: "Próxima obra" }).click();
    await expect(reel).toHaveAttribute("data-active-rank", "1");
    await reel.getByRole("button", { name: "Obra anterior" }).click();
    await expect(reel).toHaveAttribute("data-active-rank", "3");
    await expect(reel.getByText("Modo manual")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect(await reel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    const stage = reel.locator(".eternal-trending-work");
    const art = reel.locator(".eternal-trending-artwork");
    await expect(art.locator("img")).toBeVisible();
    const stageRect = await stage.boundingBox();
    const artRect = await art.boundingBox();
    expect(stageRect).not.toBeNull();
    expect(artRect).not.toBeNull();
    expect(Math.abs(stageRect!.width - artRect!.width)).toBeLessThan(2);
    expect(Math.abs(stageRect!.height - artRect!.height)).toBeLessThan(2);
    expect(stageRect!.height).toBeGreaterThanOrEqual(260);
    expect(await stage.evaluate(el => getComputedStyle(el).color)).toBe("rgb(255, 255, 255)");
    for (const button of await reel.getByRole("button").all()) {
      const bounds = await button.boundingBox();
      expect(bounds!.width).toBeGreaterThanOrEqual(44);
      expect(bounds!.height).toBeGreaterThanOrEqual(44);
    }
    await reel.screenshot({ path: "test-results/trending-" + width + ".png" });
  });
}

test("rotação automática avança, pausa por interação e sai de execução fora da tela", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "full"));
  await page.goto("/tests/ui-harness.html?page=home&trends=3");
  const reel = page.getByTestId("trending-carousel");
  await reel.scrollIntoViewIfNeeded();
  await reel.hover();
  await expect(reel).toHaveAttribute("data-autoplay", "running");
  const strip = reel.locator(".eternal-trending-strip");
  await reel.getByRole("button", { name: "Pausar rotação automática" }).click();
  await expect(strip).toHaveCSS("animation-play-state", "paused");
  const offsets = await strip.evaluate(el => {
    const anim = el.getAnimations()[0]!;
    return [0, 500, 1000, 29999, 30000].map(ms => {
      anim.currentTime = ms;
      const child = el.children[ms === 29999 ? 3 : 0]!;
      return (child.getBoundingClientRect().left - el.parentElement!.getBoundingClientRect().left) / el.clientWidth;
    });
  });
  [0, -.05, -.1, 0, 0].forEach((x, i) => expect(offsets[i]).toBeCloseTo(x, 3));
  await reel.getByRole("button", { name: "Retomar rotação automática" }).click();
  await expect(strip).toHaveCSS("animation-play-state", "running");
  for (const [i, rank] of ["2", "3", "1", "2"].entries()) {
    await strip.evaluate((el, ms) => { el.getAnimations()[0]!.currentTime = ms; }, (i + 1) * 10000);
    await expect(reel).toHaveAttribute("data-active-rank", rank);
  }
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect(reel).toHaveAttribute("data-autoplay", "paused");
});

test("uma única obra não gera rotação nem controles sem função", async ({ page }) => {
  await page.goto("/tests/ui-harness.html?page=home");
  const reel = page.getByTestId("trending-carousel");
  await expect(reel).toHaveAttribute("data-active-rank", "1");
  await expect(reel).toHaveAttribute("data-autoplay", "paused");
  await expect(reel.getByRole("button")).toHaveCount(0);
});

test("modo Leve mantém o ciclo automático sem efeitos pesados, inclusive depois de tocar nas setas", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "light"));
  await page.goto("/tests/ui-harness.html?page=home&trends=3");
  const reel = page.getByTestId("trending-carousel");
  await reel.scrollIntoViewIfNeeded();
  await page.mouse.move(1, 1);
  await expect(reel).toHaveAttribute("data-autoplay", "running");
  await expect(reel.locator(".eternal-trending-slide").first()).toHaveAttribute("data-motion", "off");
  for (const rank of ["2", "3", "1"]) {
    await reel.locator(".eternal-trending-strip").evaluate(el => { const anim = el.getAnimations()[0]!; anim.currentTime = Number(anim.currentTime) + 10000; });
    await expect(reel).toHaveAttribute("data-active-rank", rank);
  }
  await reel.getByRole("button", { name: "Próxima obra" }).click();
  await expect(reel).toHaveAttribute("data-active-rank", "2");
  await expect(reel).toHaveAttribute("data-autoplay", "running");
  await reel.locator(".eternal-trending-strip").evaluate(el => { const anim = el.getAnimations()[0]!; anim.currentTime = Number(anim.currentTime) + 10000; });
  await expect(reel).toHaveAttribute("data-active-rank", "3");
  await reel.locator(".eternal-trending-strip").evaluate(el => { const anim = el.getAnimations()[0]!; anim.currentTime = Number(anim.currentTime) + 10000; });
  await expect(reel).toHaveAttribute("data-active-rank", "1");
});
test("preferência por movimento reduzido oferece reprodução explícita sem animações", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto("/tests/ui-harness.html?page=home&trends=3");
  const reel = page.getByTestId("trending-carousel");
  await reel.scrollIntoViewIfNeeded();
  await expect(reel).toHaveAttribute("data-autoplay", "paused");
  await page.clock.runFor(5100);
  await expect(reel).toHaveAttribute("data-active-rank", "1");
  await reel.getByRole("button", { name: "Retomar rotação automática" }).click();
  await expect(reel).toHaveAttribute("data-autoplay", "running");
  await expect(reel.locator(".eternal-trending-slide")).toHaveAttribute("data-motion", "off");
  await page.clock.runFor(5100);
  await expect(reel).toHaveAttribute("data-active-rank", "2");
});
test("foco pelo teclado pausa a obra até sair, sem bloquear interações por ponteiro", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => localStorage.setItem("eternal-performance-preference", "full"));
  await page.clock.install();
  await page.goto("/tests/ui-harness.html?page=home&trends=3");
  const reel = page.getByTestId("trending-carousel");
  await reel.scrollIntoViewIfNeeded();
  await page.mouse.move(1, 1);
  await expect(reel).toHaveAttribute("data-autoplay", "running");
  await page.keyboard.press("Tab");
  await reel.getByRole("link").focus();
  await expect(reel).toHaveAttribute("data-autoplay", "paused");
  const currentRank = await reel.getAttribute("data-active-rank");
  await page.clock.runFor(5100);
  await expect(reel).toHaveAttribute("data-active-rank", currentRank!);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect(reel).toHaveAttribute("data-autoplay", "running");
});

test("arte indisponível preserva o título, a posição e o link", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/demo/cover-*.jpg", route => route.abort());
  await page.goto("/tests/ui-harness.html?page=home&trends=3");
  const reel = page.getByTestId("trending-carousel");
  await reel.scrollIntoViewIfNeeded();
  await expect(reel.locator(".eternal-trending-placeholder")).toBeVisible();
  await expect(reel.getByRole("link", { name: "Ver obra em alta: Crônicas do Portal" })).toHaveAttribute("href", "/obra/suggested");
  await expect(reel).toHaveAttribute("data-active-rank", "1");
  await reel.getByRole("button", { name: "Próxima obra" }).click();
  await expect(reel).toHaveAttribute("data-active-rank", "2");
});
