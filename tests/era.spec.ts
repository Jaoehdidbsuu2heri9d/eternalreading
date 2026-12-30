import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";
for (const width of [320, 390, 768, 1440])
  test("Primeira era em " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 852 });
    await installCosmeticShopFixture(page);
    const faults: string[] = [];
    page.on("pageerror", (e) => faults.push(e.message));
    const book = {
      id: "1",
      slug: "ceu",
      title: "Céu de inverno",
      score: 50,
      today: 60,
      prior: 10,
      age_rating: null,
      cover_url: null,
    };
    const data = {
      day: 1,
      level: 100,
      total: 510,
      stars: 2,
      owned: 0,
      reads: 1,
      books: 1,
      days: 1,
      amount: 0,
      claimed: [] as string[],
      newcomer: false,
      boss: { won: true, hp: 0, max: 1500, hits: 6, fighters: 53, cancelled: false },
      archive: {
        username: "Lua",
        serial: 120,
        joined: "2026-10-01T09:30:00Z",
        chapters: 509,
        position: 1,
        streak: 23,
        victories: 2,
        first_work: book.title,
        role_name: "mage",
        measured: true,
      },
      wall: [{ username: "Lua", position: 1, chapters: 509 }],
      pioneers: [{ username: "Lua", moment: "2026-12-31T03:15:00Z" }],
    };
    let joined = false;
    await page.route("**/rpc/era_hub", (r) => {
      const { op, args } = r.request().postDataJSON();
      if (op === "claim") {
        data.claimed.push(args.code);
        data.amount = 2;
      }
      if (op === "prestige") data.owned = 2;
      if (op === "shelf") joined = args.enabled;
      return r.fulfill({
        json:
          op === "trends"
            ? { items: [book] }
            : op === "social" || op === "shelf"
              ? {
                  feed: [],
                  clubs: [{ ...book, members: 4, reads: 19, joined }],
                  matches: [],
                  lists: [],
                  share: false,
                }
              : data,
      });
    });
    await page.goto("/tests/cosmetics-harness.html?page=era");
    const fit = async () =>
      expect(
        await page.locator(".epoch").evaluate((e) => e.scrollWidth - e.clientWidth),
      ).toBeLessThanOrEqual(1);
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const tab = (name: string) => page.getByRole("link", { name, exact: true }).click();
    await expect(page.getByText("O Devorador de Eras")).toBeVisible();
    await button("Resgatar · 2 EC").click();
    await expect(button("Recebido")).toBeDisabled();
    await button("Gerar certificado").click();
    await expect(button("Salvar ou compartilhar PNG")).toBeVisible();
    await fit();
    await tab("Trends");
    await button("Ao vivo").click();
    await expect(page.getByText(book.title)).toBeVisible();
    await fit();
    await tab("Social");
    await button("Clubes").click();
    await button("Entrar no clube").click();
    await expect(button("Sair do clube")).toBeVisible();
    await fit();
    await tab("Ascensão");
    await expect(page.locator(".epoch-token")).toHaveCount(5);
    await button("Resgatar peças disponíveis").click();
    await expect(button("Resgatar peças disponíveis")).toHaveCount(0);
    await fit();
    expect(faults).toEqual([]);
  });
test("Reação reversível e resposta com GIF", async ({ page }) => {
  await installCosmeticShopFixture(page);
  const comment = {
    id: "c",
    user_id: "amigo",
    body: "Lua cheia",
    created_at: "2026-01-05T12:00:00Z",
    likes: [],
  };
  await page.route("**/rest/v1/comments?*", (r) =>
    r.fulfill({ json: r.request().url().includes("parent_id=is.null") ? [comment] : [] }),
  );
  let mine: string | null = null;
  await page.route("**/rpc/era_hub", (r) => {
    const { op, args } = r.request().postDataJSON();
    if (op === "react") mine = args.emote;
    return r.fulfill({
      json: op === "reactions" ? { c: { mine, media: false, counts: { fogo: mine ? 1 : 0 } } } : {},
    });
  });
  await page.route("**/rpc/era_reply", (r) => r.fulfill({ json: "nova" }));
  await page.goto("/tests/cosmetics-harness.html?page=comments");
  const fire = page.getByRole("button", { name: "Reagir com fogo" });
  await fire.click();
  await expect(fire).toHaveAttribute("aria-pressed", "true");
  await fire.click();
  await expect(fire).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Responder", exact: true }).click();
  const form = page.locator("form").filter({ hasText: "Imagem opcional" });
  await form.locator("textarea").fill("Muito bom");
  const gif = "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
  await form
    .locator("input[type=file]")
    .setInputFiles({ name: "lua.gif", mimeType: "image/gif", buffer: Buffer.from(gif, "base64") });
  const posted = page.waitForRequest("**/rpc/era_reply");
  await form.getByRole("button", { name: "Responder", exact: true }).click();
  expect((await posted).postDataJSON().args).toMatchObject({
    mime: "image/gif",
    file: gif,
    parent_id: "c",
  });
});

for (const width of [360, 390, 768, 1440])
  test("confronto independente do Alvorecer em " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await installCosmeticShopFixture(page);
    let ended = false;
    await page.route("**/rpc/era_hub", (r) =>
      r.fulfill({
        json: {
          day: ended ? -3 : -4,
          paused: false,
          finalToday: !ended,
          finalEnded: ended,
          boss: { won: false, hp: 100, max: 1500, hits: 6, fighters: 53, cancelled: false },
        },
      }),
    );
    await page.goto("/tests/cosmetics-harness.html?page=era");
    await expect(page.getByText(/Primeiro Alvorecer começa em 4 de janeiro de 2027/)).toBeVisible();
    await expect(page.getByRole("progressbar")).toBeVisible();
    ended = true;
    await page.goto("/tests/cosmetics-harness.html?page=era");
    await expect(page.getByText("Derrota coletiva")).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveCount(0);
    await expect(page.getByText(/Mural dos fundadores|Missões do Alvorecer|Resgatar/)).toHaveCount(
      0,
    );
    expect(
      await page.locator(".epoch").evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBeLessThanOrEqual(1);
  });
