import { expect, test, type Page } from "@playwright/test";

async function openAtlas(page: Page, query = "") {
  await page.goto(`/tests/cosmetic-art-harness.html${query}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-performance", query.includes("performance=light") ? "light" : "full");
}

test("all ten auras, nineteen frame themes and fifteen profile effects have unique, self-contained SVG definitions", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await openAtlas(page, "?animation=none");
  await expect(page.locator('section[aria-label="Auras"] .avatar-aura')).toHaveCount(10);
  await expect(page.locator('section[aria-label="Molduras"] .avatar-frame')).toHaveCount(19);
  await expect(page.locator('section[aria-label="Efeitos de perfil"] [data-profile-effect]')).toHaveCount(15);
  expect(await page.locator('section[aria-label="Auras"] .avatar-aura').evaluateAll(nodes => new Set(nodes.map(node => node.getAttribute("data-style"))).size)).toBe(10);
  expect(await page.locator('section[aria-label="Molduras"] .avatar-frame').evaluateAll(nodes => new Set(nodes.map(node => node.getAttribute("data-theme"))).size)).toBe(19);
  expect(await page.locator("svg [id]").evaluateAll(nodes => {
    const ids = nodes.map(node => node.id);
    return ids.length === new Set(ids).size && ids.every(id => /^[\w-]+$/.test(id));
  })).toBe(true);
  expect(await page.locator("svg").evaluateAll(svgs => svgs.every(svg => {
    const ids = new Set(Array.from(svg.querySelectorAll("[id]"), node => node.id));
    return Array.from(svg.querySelectorAll("[mask],[fill],[stroke]")).every(node =>
      ["mask", "fill", "stroke"].every(attribute => {
        const match = node.getAttribute(attribute)?.match(/^url\(#(.+)\)$/);
        return !match || ids.has(match[1]!);
      }));
  }))).toBe(true);
  expect(errors).toEqual([]);
});

test("avatar artwork paints its rim while every sampled portrait pixel remains transparent", async ({ page }) => {
  await openAtlas(page, "?animation=none");
  // Rasterize the actual SVG in the browser to verify masks, not just their attributes.
  const pixels = await page.locator('section[aria-label="Auras"] .avatar-effect__canvas, section[aria-label="Molduras"] .avatar-effect__canvas').evaluateAll(async svgs => Promise.all(svgs.map(async svg => {
    const image = new Image();
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "200"); clone.setAttribute("height", "200");
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
    await image.decode();
    const canvas = document.createElement("canvas"); canvas.width = 200; canvas.height = 200;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0, 200, 200);
    const data = context.getImageData(0, 0, 200, 200).data;
    let innerAlpha = 0; let paintedPixels = 0;
    for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) {
      const alpha = data[(y * 200 + x) * 4 + 3]!;
      if ((x - 100) ** 2 + (y - 100) ** 2 < 67 ** 2) innerAlpha = Math.max(innerAlpha, alpha);
      if (alpha > 20) paintedPixels++;
    }
    return { style: svg.parentElement?.dataset["style"] ?? svg.parentElement?.dataset["theme"], innerAlpha, paintedPixels };
  })));
  expect(pixels).toHaveLength(29);
  for (const art of pixels) {
    expect(art.innerAlpha, `${art.style} must leave the portrait clear`).toBe(0);
    expect(art.paintedPixels, `${art.style} must retain visible artwork`).toBeGreaterThan(150);
  }
});

test("explicit none stays static and decorative profile layers cannot intercept buttons", async ({ page }) => {
  await openAtlas(page, "?animation=none");
  expect(await page.locator(".avatar-aura, .avatar-frame").evaluateAll(nodes => nodes.every(node => node.getAttribute("data-motion") === "static"))).toBe(true);
  expect(await page.locator(".avatar-aura, .avatar-frame, .profile-effects").evaluateAll(nodes => nodes.flatMap(node => node.getAnimations({ subtree: true })).filter(animation => animation.playState === "running").length)).toBe(0);
  await page.getByTestId("profile-aurora").getByRole("button", { name: "Seguir teste" }).click();
  await expect(page.getByTestId("follow-count")).toHaveText("1");
  expect(await page.locator(".profile-effects").evaluateAll(nodes => nodes.every(node => getComputedStyle(node).pointerEvents === "none"))).toBe(true);
});

test("Baile do Eclipse frames keep the center transparent and paint all four sides", async ({
  page,
}) => {
  await openAtlas(page, "?animation=none");
  for (const name of ["tiara", "safira", "renda", "eclipse"]) {
    const result = await page.evaluate(async (name) => {
      const img = new Image();
      img.src = "/collections/" + name + ".png";
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 200;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 200, 200);
      const rgba = ctx.getImageData(0, 0, 200, 200).data;
      const quadrants = [0, 0, 0, 0];
      let center = 0;
      for (let y = 0; y < 200; y++)
        for (let x = 0; x < 200; x++) {
          const alpha = rgba[4 * (200 * y + x) + 3]!;
          if ((x - 100) ** 2 + (y - 100) ** 2 < 40 ** 2) center = Math.max(center, alpha);
          if (alpha > 50) quadrants[Number(x >= 100) + 2 * Number(y >= 100)]!++;
        }
      return { center, minimum: Math.min(...quadrants) };
    }, name);
    expect(result.center, name).toBe(0);
    expect(result.minimum, name).toBeGreaterThan(200);
  }
});

test("butterfly wings fold in full mode and remain visible with reduced motion", async ({
  page,
}) => {
  await openAtlas(page);
  const effect = page.getByTestId("profile-butterflies");
  await effect.scrollIntoViewIfNeeded();
  const wings = effect.locator(".ballroom-wing");
  await expect(wings).toHaveCount(6);
  await expect
    .poll(() =>
      wings.evaluateAll((nodes) =>
        nodes.every((node) =>
          node.getAnimations().some((animation) => animation.playState === "running"),
        ),
      ),
    )
    .toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(wings.first()).toBeVisible();
  await expect
    .poll(() => effect.evaluate((node) => node.getAnimations({ subtree: true }).length))
    .toBe(0);
});

test("reduced motion preserves all artwork without running decorative animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openAtlas(page);
  await expect(page.getByTestId("aura-orbit").locator(".avatar-aura")).toHaveAttribute("data-motion", "static");
  await expect(page.getByTestId("frame-cat").locator(".avatar-frame")).toHaveAttribute("data-motion", "static");
  expect(await page.locator(".avatar-aura, .avatar-frame, .profile-effects").evaluateAll(nodes => nodes.flatMap(node => node.getAnimations({ subtree: true })).filter(animation => animation.playState === "running").length)).toBe(0);
  await expect(page.locator('section[aria-label="Auras"] .avatar-effect__canvas')).toHaveCount(10);
});

test("light mode keeps the art static, and small avatars use compact geometry", async ({ page }) => {
  await openAtlas(page, "?performance=light");
  expect(await page.locator(".avatar-aura, .avatar-frame, .profile-effects").evaluateAll(nodes => nodes.flatMap(node => node.getAnimations({ subtree: true })).filter(animation => animation.playState === "running").length)).toBe(0);
  for (const size of [24, 32, 40]) {
    for (const prefix of ["size", "frame-size"]) {
      const art = page.getByTestId(`${prefix}-${size}`).locator(".avatar-aura, .avatar-frame");
      await expect(art).toHaveAttribute("data-detail", "compact");
      await expect(art).toHaveAttribute("data-motion", "static");
      const centered = await art.evaluate(node => {
        const parent = node.parentElement!.getBoundingClientRect(); const box = node.getBoundingClientRect();
        return Math.abs(box.x + box.width / 2 - parent.x - parent.width / 2) < .5 && Math.abs(box.y + box.height / 2 - parent.y - parent.height / 2) < .5;
      });
      expect(centered).toBe(true);
    }
  }
});

test("full mode pauses effects outside the viewport and resumes when they enter it", async ({ page }) => {
  await openAtlas(page);
  const offscreen = page.getByTestId("offscreen");
  const layers = offscreen.locator(".avatar-aura, .avatar-frame, .profile-effects");
  await expect.poll(async () => layers.evaluateAll(nodes => nodes.every(node => node.classList.contains("cos-paused")))).toBe(true);
  expect(await layers.evaluateAll(nodes => nodes.flatMap(node => node.getAnimations({ subtree: true })).filter(animation => animation.playState === "running").length)).toBe(0);
  await offscreen.scrollIntoViewIfNeeded();
  await expect.poll(async () => layers.evaluateAll(nodes => nodes.every(node => !node.classList.contains("cos-paused")))).toBe(true);
  await expect.poll(async () => layers.evaluateAll(nodes => nodes.flatMap(node => node.getAnimations({ subtree: true })).filter(animation => animation.playState === "running").length)).toBeGreaterThan(0);
});

test("hiding the page stops running effects and does not remove the artwork", async ({ page }) => {
  await openAtlas(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator("html")).toHaveAttribute("data-page-hidden", "true");
  expect(await page.locator(".avatar-aura, .avatar-frame, .profile-effects").evaluateAll(nodes => nodes.flatMap(node => node.getAnimations({ subtree: true })).filter(animation => animation.playState === "running").length)).toBe(0);
  await expect(page.getByTestId("aura-ice").locator("svg")).toBeVisible();
});

for (const width of [320, 390, 768, 1440]) {
  test(`cosmetic artwork remains centered and avoids horizontal overflow at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await openAtlas(page, "?animation=none");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    expect(await page.locator("main .avatar-aura, main .avatar-frame").evaluateAll(nodes => nodes.every(node => {
      const parent = node.parentElement!.getBoundingClientRect(); const box = node.getBoundingClientRect();
      return Math.abs(box.x + box.width / 2 - parent.x - parent.width / 2) < .5 && Math.abs(box.y + box.height / 2 - parent.y - parent.height / 2) < .5;
    }))).toBe(true);
    await page.locator("main").screenshot({ path: testInfo.outputPath(`cosmetic-art-${width}.png`) });
  });
}
