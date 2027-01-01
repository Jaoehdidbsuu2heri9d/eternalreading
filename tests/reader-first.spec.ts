import { test, expect, type Page } from "@playwright/test";

const harness = "/tests/reader-first-harness.html";
const uid = "20000000-0000-4000-8000-000000000001";
const id = (n: number) => "30000000-0000-4000-8000-" + String(n).padStart(12, "0");
const works = ["Céu", "Sol"].map((title, i) => ({
  title,
  slug: i ? "sol" : "ceu",
  id: id(i + 1),
  manga_genres: [],
  cover_url: null,
  updated_at: "2026-01-01T00:00:00Z",
  status: "ongoing",
}));
const chapters = [1, 2].map((number) => ({
  id: id(10 + number),
  number,
  manga_id: id(1),
  published_at: "2025-01-01T00:00:00Z",
  title: null,
}));
async function fixture(page: Page, network = "4g") {
  await page.addInitScript((effectiveType) => {
    Object.defineProperty(navigator, "connection", {
      configurable: true,
      value: Object.assign(new EventTarget(), { effectiveType, saveData: false }),
    });
  }, network);
  const events = {
    watchGets: 0,
    writes: [] as { manga_id: string; enabled: boolean }[],
    opens: [] as string[],
    pageLists: [] as string[],
    reads: 0,
    errors: [] as string[],
  };
  page.on("pageerror", (e) => events.errors.push(e.message));
  await page.route("**/rest/v1/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      table = url.pathname.split("/").at(-1);
    const send = (value: unknown) => route.fulfill({ json: value });
    switch (table) {
      case "manga":
        return send(url.searchParams.has("slug") ? [works[0]] : works);
      case "chapters":
        return send(chapters);
      case "chapter_pages": {
        const chapter = url.searchParams.get("chapter_id")!.slice(3);
        events.pageLists.push(chapter);
        return send(
          Array.from({ length: 8 }, (_, i) => ({
            id: chapter + "-" + i,
            page_number: i + 1,
            image_url: "/test-page-" + i + ".svg",
          })),
        );
      }
      case "reading_history":
        if (req.method() !== "GET" || url.searchParams.has("manga_id")) return send([]);
        return send(
          works.map((manga, i) => ({
            manga,
            chapter: chapters[i],
            read_at: "2026-01-01T00:00:00Z",
            progress: i ? 100 : 30,
          })),
        );
      case "record_chapter_open":
        events.opens.push(req.postDataJSON().p_chapter);
        return send(true);
      case "record_chapter_read_with_rewards":
        events.reads++;
        return send({
          valid: true,
          chapter_added: true,
          loot_drop: { name: "Baú de teste", rarity: "comum" },
        });
      case "library_snapshot":
        return send({
          works: works.map((w) => ({
            manga_id: w.id,
            total_chapters: 2,
            completed_chapters: 1,
            favorite: true,
            last_read_at: null,
            last_progress: null,
            last_chapter_number: null,
            reading_status: null,
            rating: null,
          })),
          items: [],
          collections: [],
        });
      case "radar_watch_preferences":
        if (req.method() === "GET") {
          events.watchGets++;
          return send([{ manga_id: id(1), enabled: false }]);
        }
        events.writes.push(req.postDataJSON());
        return send([]);
      case "radar_snapshot": {
        const day = req.postDataJSON().p_day ?? "2026-01-01";
        return send({
          days: [{ day, released: 4, scheduled: 1 }],
          releases: Array.from({ length: 5 }, (_, i) => ({
            ...works[0],
            id: id(i + 10),
            number: i + 1,
            manga_id: id(1),
            release_day: day,
            published_at: day + "T13:00:00Z",
            scheduled: i === 4,
            is_read: i === 0,
            followed: true,
            return_after_gap: false,
          })),
          total: 5,
          trending: [],
        });
      }
      default:
        return send([]);
    }
  });
  await page.route("**/test-page-*.svg", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"/>',
    }),
  );
  return events;
}
async function fits(page: Page) {
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
}

test("Radar agrupa capítulos e mantém agendamentos fora do leitor", async ({ page }) => {
  const events = await fixture(page);
  await page.goto(harness + "?path=/atualizacoes");
  await page.getByRole("button", { name: "Hoje", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button", { name: "+1 mais" }).click();
  await expect(page.getByRole("link", { name: /Agendado/ })).toHaveAttribute("href", "/obra/ceu");
  await expect(page.getByRole("link", { name: /Capítulo 4/ })).toHaveAttribute(
    "href",
    "/ler/ceu/4",
  );
  await page.getByRole("button", { name: "Calendário" }).click();
  await fits(page);
  expect(events.errors).toEqual([]);
});
test("histórico usa posição mais recente, busca sem acento e filtra progresso", async ({
  page,
}) => {
  const events = await fixture(page);
  await page.addInitScript(
    ({ uid, chapter }) =>
      localStorage.setItem(
        "eternal-reader-v2:" + uid + ":" + chapter,
        JSON.stringify({
          pageId: chapter + "-4",
          pageNumber: 5,
          progress: 55,
          offset: 0,
          savedAt: Date.now(),
        }),
      ),
    { uid, chapter: id(11) },
  );
  await page.goto(harness + "?path=/historico");
  await expect(page.getByText(/Pág. 5 · 55%/)).toBeVisible();
  await page.getByRole("searchbox").fill("ceu");
  await expect(page.getByText("Sol", { exact: true })).toHaveCount(0);
  await expect(page.locator('a[href="/ler/ceu/1"]')).toBeVisible();
  await page.getByRole("button", { name: "Capítulo lido" }).click();
  await expect(page.getByText(/Nenhuma leitura/)).toBeVisible();
  await page.getByRole("searchbox").fill("");
  await expect(page.getByText("Sol", { exact: true })).toBeVisible();
  await fits(page);
  await page.getByRole("button", { name: "Em leitura" }).click();
  await page.locator('a[href="/ler/ceu/1"]').click();
  await expect(page.getByText("Retomando sua leitura salva.")).toBeVisible();
  await expect(page.locator("[data-reader-page]").nth(4)).toBeInViewport();
  expect(events.errors).toEqual([]);
});
test("os favoritos compartilham uma consulta e o sino muda só a obra escolhida", async ({
  page,
}) => {
  const events = await fixture(page);
  await page.goto(harness + "?path=/favoritos");
  const bell = page.getByRole("button", { name: /Avisos de capítulos de Céu/ });
  await expect(bell).toBeEnabled();
  await expect(bell).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: /Avisos de capítulos de Sol/ }).click();
  await expect(page.getByRole("button", { name: /Avisos de capítulos de Sol/ })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(bell).toHaveAttribute("aria-pressed", "false");
  expect(events.watchGets).toBe(1);
  expect(events.writes).toMatchObject([{ manga_id: id(2), enabled: false, user_id: uid }]);
  await fits(page);
  expect(events.errors).toEqual([]);
});
async function complete(page: Page) {
  await page.locator("[data-reader-page]").first().waitFor();
  await page.mouse.wheel(0, 350);
  await page
    .locator("[data-reader-page]")
    .last()
    .evaluate((el) => el.scrollIntoView({ block: "end" }));
  await expect(page.getByText("Leitura registrada!")).toBeVisible();
}
test("só leitura preserva o registro e permite cancelar a maratona sem antecipar o próximo capítulo", async ({
  page,
}) => {
  const events = await fixture(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(harness);
  const menu = page.getByRole("button", { name: "Configurações do leitor" });
  await menu.click();
  for (const name of ["Só leitura", "Maratona", "Poupar dados"]) {
    const option = page.getByRole("switch", { name });
    await option.click();
    await expect(option).toHaveAttribute("aria-checked", "true");
  }
  await menu.click();
  await page.route("**/rpc/record_chapter_read_with_rewards", (route) => {
    events.reads++;
    return route.fulfill({
      json: {
        valid: true,
        chapter_added: true,
        loot_drop: { name: "Baú de teste", rarity: "comum" },
        divinity: {
          living: { notes: [], creator: { id: id(75), kind: "observe", body: "Estrelas" } },
          choice: true,
          story: 1,
          damage: 3,
          encounter: { kind: "choose", id: 1, stage: 0, total: 1, guaranteed: true },
        },
        anomaly_hit: {
          id: 42,
          boss: "Nix",
          skill: "Extração Sombria",
          celestial: 5,
          damage: 15,
          hp: 200,
          maximum: 400,
        },
        reading_drop: {
          id: id(70),
          goal: 1,
          items: [{ kind: "passive", code: "teste", name: "Visão noturna", rarity: 1 }],
        },
      },
    });
  });
  await complete(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(/Baú de teste/)).toHaveCount(0);
  await expect(page.locator(".rift-hit")).toHaveCount(0);
  await expect(page.locator(".dv-signal")).toHaveCount(0);
  await expect(page.getByText(/Passe de temporada/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Ficar aqui" }).click();
  await expect(page.getByText(/Avanço automático cancelado/)).toBeVisible();
  expect(events.opens).toEqual([id(11)]);
  expect(events.reads).toBe(1);
  expect(events.pageLists).toEqual([id(11)]);
  await fits(page);
  expect(events.errors).toEqual([]);
});
test("maratona abre o próximo capítulo só após a contagem visível", async ({ page }) => {
  const events = await fixture(page);
  await page.addInitScript(
    (uid) =>
      localStorage.setItem(
        "eternal-reader-options:" + uid,
        JSON.stringify({ quiet: true, marathon: true }),
      ),
    uid,
  );
  await page.goto(harness);
  await complete(page);
  expect(events.opens).toEqual([id(11)]);
  await page
    .getByRole("button", { name: "Ficar aqui" })
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(page).toHaveURL(/\/ler\/ceu\/2$/, { timeout: 12000 });
  await expect.poll(() => events.opens).toEqual([id(11), id(12)]);
  expect(events.errors).toEqual([]);
});

test("rede 3G reduz o carregamento e recupera uma falha sem baixar o capítulo seguinte", async ({
  page,
}) => {
  const events = await fixture(page, "3g");
  let first = 0;
  await page.route("**/test-page-0.svg", (route) =>
    ++first === 1 ? route.abort() : route.fallback(),
  );
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(harness);
  const menu = page.getByRole("button", { name: "Configurações do leitor" });
  await menu.click();
  const data = page.getByRole("switch", { name: "Poupar dados" });
  await expect(data).toHaveAttribute("aria-checked", "true");
  await expect(data).toBeDisabled();
  await menu.click();
  await expect(page.locator("[data-reader-page]").first()).toHaveAttribute(
    "data-reader-loaded",
    "true",
  );
  expect(first).toBe(2);
  await expect(page.getByRole("img", { name: "Página 8" })).toHaveCount(0);
  await complete(page);
  await expect(page.getByText(/Baú de teste/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Ficar aqui" })).toHaveCount(0);
  expect(events.pageLists).toEqual([id(11)]);
  expect(events.errors).toEqual([]);
});

test("Anomalia Eterna avisa uma vez e exibe o golpe sem interromper a leitura", async ({
  page,
}, info) => {
  const events = await fixture(page);
  await page.setViewportSize({ width: 360, height: 800 });
  const event = {
    id: 42,
    boss: "Nix, a Senhora do Eclipse",
    maximum: 400,
    hp: 310,
    state: "active",
    refresh: 900,
    hits: 0,
    pending: [],
  };
  await page.route("**/rpc/eternal_anomaly", (route) => route.fulfill({ json: event }));
  await page.route("**/rpc/record_chapter_read_with_rewards", (route) => {
    events.reads++;
    return route.fulfill({
      json: {
        valid: true,
        chapter_added: true,
        divinity: { choice: true, story: 1, damage: 3 },
        anomaly_hit: {
          ...event,
          skill: "Extração Sombria",
          celestial: 5,
          damage: 13,
          hp: 297,
          magical: true,
          critical: true,
          twin: true,
          guard: 4,
        },
      },
    });
  });
  await page.goto(harness);
  const notice = page.getByLabel("Aviso de Anomalia Eterna");
  await expect(notice).toContainText("Os deuses do Eterno");
  await notice.screenshot({ path: info.outputPath("notice.png") });
  await notice.getByRole("button").click();
  await complete(page);
  const hit = page.locator(".rift-hit");
  await expect(hit).toContainText("Extração Sombria");
  await expect(hit).toContainText("Mágico · Ataque duplo · Crítico · Defesa · 4/8");
  await expect(hit).toContainText("13 de dano");
  await expect(hit).toContainText("Poder divino +5");
  await expect(page.locator(".dv-signal")).toContainText("Uma decisão");
  await expect(hit).toContainText("297 / 400");
  const decisions: number[] = [];
  await page.route("**/rpc/divine_system", (r) => {
    const { op, n } = r.request().postDataJSON();
    expect(op).toBe("choose");
    decisions.push(n);
    return r.fulfill({ json: { choices: [1] } });
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Escolher destino" }).click();
  const choice = page.getByRole("dialog");
  await choice.getByRole("button", { name: /Libertar o anjo/ }).click();
  expect(decisions).toEqual([]);
  await choice.getByRole("button", { name: "Confirmar escolha" }).click();
  await expect(choice).toContainText("Gravado no grimório");
  await choice.getByRole("button", { name: "Continuar lendo" }).click();
  expect(decisions).toEqual([11]);
  await hit.screenshot({ path: info.outputPath("hit.png") });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await fits(page);
  expect(events.reads).toBe(1);
  await Promise.all([page.waitForResponse("**/rpc/eternal_anomaly"), page.goto(harness)]);
  await page.locator("[data-reader-page]").first().waitFor();
  await expect(notice).toHaveCount(0);
  expect(events.errors).toEqual([]);
});

test("Anomalia Eterna aparece fora do leitor e anuncia o resultado por participante", async ({
  page,
}, info) => {
  await fixture(page);
  await page.setViewportSize({ width: 320, height: 680 });
  let state = "active";
  await page.route("**/rpc/eternal_anomaly", (route) =>
    route.fulfill({
      json: {
        id: 9,
        boss: "Névara, a Voz do Vazio",
        maximum: 400,
        hp: state === "won" ? 0 : 376,
        state,
        refresh: 500,
        hits: 2,
        pending: [],
      },
    }),
  );
  await page.goto(harness + "?path=/historico");
  const notice = page.getByLabel("Aviso de Anomalia Eterna");
  await expect(notice).toContainText("Recompensa desconhecida");
  await expect(notice.getByRole("link")).toHaveAttribute("href", "/rpg#anomalia");
  await notice.screenshot({ path: info.outputPath("emergency.png") });
  await notice.getByRole("button").click();
  state = "won";
  await page.goto(harness + "?path=/favoritos");
  await expect(notice).toContainText("Anomalia selada");
  await expect(notice.getByRole("link", { name: /Resgatar recompensa/ })).toHaveAttribute(
    "href",
    "/rpg#anomalia",
  );
});

test("Ruptura · marcadores, AMOLED, velocidade e leitura contínua", async ({ page }) => {
  await fixture(page);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(harness);
  const menu = page.getByRole("button", { name: "Configurações do leitor" });
  await menu.click();
  await page.getByRole("button", { name: "AMOLED" }).click();
  await expect(page.locator(".domain-reader")).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await page.getByRole("button", { name: "Marcar página" }).click();
  await expect(page.getByRole("button", { name: "Página 1", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Leitura contínua" }).click();
  await page.getByRole("button", { name: "Iniciar rolagem" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(2);
  await page.getByRole("button", { name: "Pausar rolagem" }).click();
  await complete(page);
  const flow = page.getByText(/Continue rolando/);
  await flow.scrollIntoViewIfNeeded();
  await flow.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await page.mouse.wheel(0, 100);
  await expect(page).toHaveURL(/ceu\/2/);
});

test("Ruptura · exporta somente capítulos autorizados sem incluir credenciais", async ({
  page,
}) => {
  await fixture(page);
  let allowed = false;
  await page.route("**/rpc/rupture_offline", (r) => r.fulfill({ json: allowed }));
  await page.route("**/test-page-*.svg", (r) =>
    r.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aMjkAAAAASUVORK5CYII=",
        "base64",
      ),
    }),
  );
  await page.goto(harness);
  const menu = page.getByRole("button", { name: "Configurações do leitor" });
  await menu.click();
  const button = page.getByRole("button", { name: "Baixar para ler offline" });
  await expect(button).toHaveCount(0);
  allowed = true;
  await page.goto(harness);
  await menu.click();
  const saved = page.waitForEvent("download", { timeout: 8000 });
  await button.click();
  const doc = await saved;
  const text = await (await import("node:fs/promises")).readFile(await doc.path(), "utf8");
  expect(text.match(/<img /g)).toHaveLength(8);
  expect(text).not.toMatch(/<script|access_token|signature=|https?:/i);
});

test("Ruptura · a rolagem automática sozinha não ataca nem concede XP", async ({ page }) => {
  const events = await fixture(page);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(harness);
  await page.getByRole("button", { name: "Configurações do leitor" }).click();
  await page.getByRole("button", { name: "Iniciar rolagem" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(2);
  const last = page.locator("[data-reader-page]").last();
  const showEnd = () =>
    last.evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
  await showEnd();
  await expect(last).toHaveAttribute("data-reader-loaded", "true");
  await showEnd();
  const finish = page.getByRole("button", { name: "Confirmar leitura" });
  await expect(finish).toBeVisible();
  expect(events.reads).toBe(0);
  await finish.click();
  await expect(page.getByText("Leitura registrada!")).toBeVisible();
  expect(events.reads).toBe(1);
});

test("Sinais do Vazio · conclusão no leitor mostra o aviso e libera a tela sozinha", async ({
  page,
}) => {
  const events = await fixture(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route("**/rpc/record_chapter_read_with_rewards", (route) => {
    events.reads++;
    return route.fulfill({ json: { valid: true, chapter_added: true, system_omen: "watcher" } });
  });
  await page.goto(harness);
  const notice = page.getByRole("status", { name: "Aviso do Sistema" });
  await expect(notice).toHaveCount(0);
  await complete(page);
  await expect(notice).toContainText("observando você");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await fits(page);
  await expect(notice).toHaveCount(0, { timeout: 11000 });
  expect(events.reads).toBe(1);
  expect(events.errors).toEqual([]);
});

test("Presente divino confirmado no leitor e recebido sem trocar de capítulo", async ({
  page,
}, info) => {
  const events = await fixture(page);
  await page.setViewportSize({ width: 360, height: 780 });
  const claims: unknown[] = [];
  await page.route("**/rpc/record_chapter_read_with_rewards", (r) =>
    r.fulfill({
      json: {
        valid: true,
        chapter_added: true,
        pact_sign: { work: id(1), title: "Céu", patron: 1, slot: 1, label: "Olhar de Nácar" },
      },
    }),
  );
  await page.route("**/rpc/system_pacts", (r) => {
    claims.push(r.request().postDataJSON());
    return r.fulfill({ json: [{ id: 1, complete: false }] });
  });
  await page.goto(harness);
  await complete(page);
  const gift = page.getByRole("status", { name: "Presente divino" });
  await expect(gift).toContainText("Nárea viu você lendo Céu");
  await gift.screenshot({ path: info.outputPath("presente.png") });
  await gift.getByRole("button", { name: "Receber Olhar de Nácar" }).click();
  await expect(gift).toContainText("no Códice");
  expect(claims).toEqual([{ p_work: id(1), p_patron: 1, p_slot: 1 }]);
  await gift.getByRole("button", { name: "Fechar presente" }).click();
  await expect(gift).toHaveCount(0);
  expect(events.opens).toEqual([id(11)]);
  expect(events.errors).toEqual([]);
});

test("Socorro divino após o quarto golpe, sem tocar música no leitor", async ({
  page,
}, info) => {
  const events = await fixture(page);
  await page.setViewportSize({ width: 360, height: 800 });
  const boss = "O Devorador de Eras";
  const event = {
    id: 42,
    boss,
    maximum: 500,
    hp: 400,
    state: "active",
    refresh: 60,
    hits: 3,
    pending: [],
    endsAt: new Date(Date.now() + 3600000).toISOString(),
  };
  await page.route("**/rpc/eternal_anomaly", (r) => r.fulfill({ json: event }));
  await page.route("**/rpc/record_chapter_read_with_rewards", (r) =>
    r.fulfill({
      json: {
        valid: true,
        chapter_added: true,
        anomaly_hit: {
          ...event,
          skill: "Lâmina",
          damage: 21,
          guard: 3,
          hitNumber: 4,
          divineLoss: 5,
          wingPrayer: -2,
          hp: 379,
        },
      },
    }),
  );
  let call;
  await page.route("**/rpc/creator_hub", (r) => {
    call = r.request().postDataJSON();
    return r.fulfill({ json: { master: false } });
  });
  const prayers: unknown[] = [];
  await page.route("**/rpc/ask_divine_aid", (r) => {
    prayers.push(r.request().postDataJSON());
    return r.fulfill({ json: 5 });
  });
  await page.goto(harness);
  await page.getByRole("button", { name: "Fechar aviso da anomalia" }).click();
  await complete(page);
  const hit = page.locator(".rift-hit");
  await expect(hit).toContainText("21 de dano");
  await expect(hit).toContainText("drenou 5 de força");
  await expect(page.locator('audio[src*="proi-proi"]')).toHaveCount(0);
  await hit.screenshot({ path: info.outputPath("divina.png") });
  await hit.getByRole("button",{name:"Pedir ajuda ao Criador"}).click();
  await expect(hit).toContainText("Pedido enviado ao Criador");
  expect(call).toEqual({op:"pray",payload:{event:42}});
  await hit.getByRole("button", { name: "Pedir ajuda aos deuses" }).click();
  await expect(hit).toContainText("+5 de dano");
  await expect(hit.getByRole("button")).toHaveCount(0);
  expect(prayers).toEqual([{ p_encounter: 42, p_hit: 4 }]);
  await fits(page);
  expect(events.errors).toEqual([]);
});

for (const [width, kind, label, action, op, n] of [
  [360, "choose", "anjo acorrentado", "Confirmar escolha", "choose", 11],
  [390, "pledge", "Deus da Guerra", "Confirmar contrato permanente", "pledge", 1],
  [768, "pet", "Lobo lunar", "Equipar familiar", "equip", 1],
  [1440, "ascend", "Desperto", "Aceitar ascensão", "ascend", 1],
  [390, "mission", "Lança do Primeiro Sol", "Receber relíquia", "mission", 1],
  [360, "authority", "Autoridade · Tempo", "Aceitar autoridade", "authority", 1],
] as const) {
  test("Encontro da V3 no leitor · " + kind, async ({ page }, info) => {
    const events = await fixture(page);
    await page.setViewportSize({ width, height: width === 360 ? 680 : 850 });
    const calls: unknown[] = [];
    await page.route("**/rpc/record_chapter_read_with_rewards", (r) =>
      r.fulfill({
        json: {
          valid: true,
          chapter_added: true,
          reading_drop:
            kind === "pledge"
              ? {
                  id: id(70),
                  goal: 1,
                  items: [{ kind: "passive", code: "teste", name: "Visão noturna", rarity: 1 }],
                }
              : undefined,
          divinity: {
            story: 1,
            choice: kind === "choose",
            encounter: { kind, id: 1, stage: 0, total: 10, chance: 22, guaranteed: false },
          },
        },
      }),
    );
    await page.route("**/rpc/divine_system", (r) => {
      calls.push(r.request().postDataJSON());
      return r.fulfill({ json: { total: 10 } });
    });
    await page.goto(harness);
    await complete(page);
    const dialog = page.getByRole("dialog");
    if (kind === "pledge") {
      await expect(dialog).toContainText("Visão noturna");
      await dialog.getByRole("button", { name: /Depois/ }).click();
    }
    await expect(dialog).toContainText(label);
    await expect(dialog).toContainText("22%");
    await expect(dialog).toHaveCount(1);
    await dialog.screenshot({ path: info.outputPath(kind + ".png") });
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    if (kind === "choose") await dialog.getByRole("button", { name: /Libertar o anjo/ }).click();
    if (kind === "pledge") await dialog.getByRole("button", { name: "Examinar contrato" }).click();
    expect(calls).toEqual([]);
    await dialog.getByRole("button", { name: action }).click();
    await expect(dialog).toContainText("Gravado no grimório");
    expect(calls).toEqual([{ op, n }]);
    await dialog.getByRole("button", { name: "Continuar lendo" }).click();
    await expect(dialog).toHaveCount(0);
    expect(events.errors).toEqual([]);
  });
}

for (const width of [360, 390, 768, 1440]) {
  test("Interferência celeste no leitor · " + width, async ({ page }, info) => {
    const events = await fixture(page);
    await page.setViewportSize({ width, height: width === 360 ? 660 : 820 });
    const gift = {
      id: id(76),
      goal: 703,
      items: [
        {
          code: "sky-50",
          name: "Olhos do Criador",
          kind: "ultimate",
          rarity: 11,
          secret: {
            sky: 10,
            title: "Interferência na criação",
            story:
              "Uma existência atravessou a margem do universo. Por um segundo, você enxerga as mãos que escrevem o mundo.",
            deity: "Elyra, deusa da criação",
            constellation: "Olho do Infinito",
            stat: 5,
            boost: 8,
            gate: "destino",
            required: 5,
            chapters: 500,
            total: 703,
          },
        },
      ],
    };
    const calls: string[] = [];
    for (const rpc of ["decline_interference", "accept_reading_drop"]) {
      await page.route("**/rpc/" + rpc, (r) => {
        expect(r.request().postDataJSON()).toEqual({ p_id: gift.id });
        calls.push(rpc);
        return r.fulfill({ json: true });
      });
    }
    await page.route("**/rpc/record_chapter_read_with_rewards", (r) =>
      r.fulfill({ json: { valid: true, chapter_added: true, divinity: { secret: gift } } }),
    );
    await page.goto(harness);
    await complete(page);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Olhos do Criador");
    await expect(dialog).toContainText("500 capítulos · 5 decisões · 0,05%");
    await expect(dialog).toContainText("+8 Percepção");
    expect(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await dialog.screenshot({
      path: info.outputPath("sky-" + width + ".png"),
      animations: "disabled",
    });
    if (width === 360) {
      await dialog.getByText("Recusar", { exact: true }).click();
      expect(calls).toEqual([]);
      await dialog.getByText("Confirmar recusa").click();
      await expect(dialog).toHaveCount(0);
      expect(calls).toEqual(["decline_interference"]);
    } else if (width === 768) {
      await dialog.getByText(/Depois/).click();
      expect(calls).toEqual([]);
    } else {
      await dialog.getByText("Aceitar habilidade").click();
      await expect(dialog).toContainText("Habilidade adquirida");
      await dialog.getByText("Continuar lendo").click();
      expect(calls).toEqual(["accept_reading_drop"]);
    }
    await expect(dialog).toHaveCount(0);
    expect(events.errors).toEqual([]);
  });
}

test("Nêmesis · resgate fora do leitor, nova tentativa e revelação única", async ({
  page,
}, info) => {
  const events = await fixture(page);
  const first = {
    id: 2,
    boss: "O Devorador de Eras",
    state: "won",
    hp: 0,
    summon: true,
    hits: 1,
    claimed: true,
    pending: [],
    refresh: 120,
  };
  const boss = {
    ...first,
    id: 3,
    boss: "Nêmesis, o Devorador Divino",
    state: "active",
    supreme: true,
    summon: false,
    hp: 300000,
    maximum: 300000,
    hits: 0,
    endsAt: "infinity",
  };
  let requests = 0;
  await page.route("**/rpc/eternal_anomaly", (route) =>
    route.fulfill({ json: requests < 2 ? first : boss }),
  );
  await page.route("**/rpc/awaken_supreme", (route) =>
    ++requests === 1
      ? route.fulfill({ status: 403, json: { message: "Falha" } })
      : route.fulfill({ json: boss }),
  );
  await page.setViewportSize({ width: 360, height: 690 });
  await Promise.all([page.waitForResponse("**/rpc/eternal_anomaly"), page.goto(harness)]);
  await page.locator("[data-reader-page]").first().waitFor();
  await expect(page.locator(".supreme-reminder, .supreme-card")).toHaveCount(0);
  await page.goto(harness + "?path=/historico");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Resgate as recompensas da batalha final");
  await dialog.screenshot({ path: info.outputPath("convite.png") });
  await dialog.getByText("Ver depois").click();
  expect(requests).toBe(0);
  await page.getByRole("button", { name: "Recompensas da batalha final" }).click();
  const open = dialog.getByRole("button", { name: "Resgatar recompensas" });
  await open.click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await open.click();
  await expect(dialog).toContainText("ERRO NO SISTEMA");
  await expect(dialog).toContainText("300.000 PV · Sem prazo");
  await expect(dialog).toContainText("20 EC");
  await expect(dialog.getByText("Ver batalha no RPG")).toHaveAttribute("href", "/rpg#anomalia");
  await expect(dialog.getByText("Começar a ler")).toHaveAttribute("href", "/explorar");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width < 390 ? 568 : 840 });
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.screenshot({
      path: info.outputPath("nemesis-" + width + ".png"),
      animations: "disabled",
    });
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await Promise.all([
    page.waitForResponse("**/rpc/eternal_anomaly"),
    page.goto(harness + "?path=/favoritos"),
  ]);
  await expect(page.locator(".supreme-reminder, .supreme-card")).toHaveCount(0);
  expect(requests).toBe(2);
  expect(events.errors).toEqual([]);
});

test("Sistema Vivo mostra a voz no leitor sem bloquear a leitura", async ({ page }) => {
  await fixture(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route("**/rpc/record_chapter_read_with_rewards", (route) =>
    route.fulfill({
      json: {
        valid: true,
        chapter_added: true,
        divinity: {
          living: { artifact: {label:"Pena do Escriba",rarity:"Comum",technique:"Linha de corte",power:6,period:2}, notes: ["Patrocínio · +10 XP"], voice: "Posso voltar?", damage: 12, hp: 30 },
        },
      },
    }),
  );
  await page.route("**/rpc/living_system", (route) => {
    expect(route.request().postDataJSON()).toEqual({ op: "answer", arg: "permitir" });
    return route.fulfill({ json: { path: { journal: ["A voz habita em você."] } } });
  });
  await page.goto(harness);
  await complete(page);
  const signal = page.locator(".dv-signal");
  await expect(signal).toContainText("Posso voltar?");
  await expect(signal).toContainText("Patrocínio · +10 XP");
  await expect(signal).toContainText("−12 PV");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await signal.getByRole("button", { name: "Permitir" }).click();
  await expect(signal).toContainText("A voz habita em você.");
  await expect(signal.getByRole("link",{name:/Abrir Sistema Vivo/})).toHaveAttribute("href", "/rpg#sistema-vivo");
  await expect(signal.getByRole("link",{name:/Equipar ou vender/})).toHaveAttribute("href", "/rpg#mercado");
  await expect(signal).toContainText("Linha de corte");
  await fits(page);
});

test("Optimize V3 · recupera o último ponto após falha sem repetir a gravação ao sair", async ({page}) => {
  const events = await fixture(page);
  const writes: { page_anchor: string; progress: number }[] = [];
  await page.route("**/rest/v1/reading_history*", route => {
    if (route.request().method() !== "POST") return route.fallback();
    writes.push(route.request().postDataJSON());
    return route.fulfill(writes.length === 1
      ? { status: 503, json: { message: "Service unavailable" } }
      : { json: [] });
  });
  await page.goto(harness);
  const pages = page.locator("[data-reader-page]");
  await pages.first().waitFor();
  await page.mouse.wheel(0, 180);
  await expect.poll(() => writes.length).toBe(1);
  await pages.nth(3).evaluate(el => el.scrollIntoView());
  await expect.poll(() => writes.length, { timeout: 10000 }).toBe(2);
  expect(writes[1]!.progress).toBeGreaterThan(writes[0]!.progress);
  expect(writes[1]!.page_anchor).toBe(await pages.nth(3).getAttribute("data-reader-page"));
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await page.waitForTimeout(350);
  expect(writes).toHaveLength(2);
  expect(events.reads).toBe(0);
});

test("Live Update aguarda a gravação real do leitor depois de voltar à obra", async ({page}) => {
  await fixture(page);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let writes = 0;
  await page.route("**/rest/v1/reading_history*", async route => {
    if (route.request().method() !== "POST") return route.fallback();
    writes++;
    await gate;
    return route.fulfill({json: []});
  });
  await page.route("**/eternal-version.json*", route => route.fulfill({ json: { version: 101 } }));
  await page.route("**/obra/ceu", route => route.fulfill({ contentType:"text/html; charset=utf-8", body:"Versão nova da obra" }));
  await page.goto(harness + "?live=1");
  await page.locator("[data-reader-page]").first().waitFor();
  await page.mouse.wheel(0, 300);
  await expect.poll(() => writes).toBe(1);
  await page.locator('a[href="/obra/ceu"]').first().evaluate((el: HTMLAnchorElement) => el.click());
  await expect(page.getByRole("heading",{ name: "Obra", exact: true })).toBeVisible();
  await page.waitForTimeout(3100);
  await expect(page.getByRole("heading",{ name: "Obra", exact: true })).toBeVisible();
  release();
  await expect(page.getByText("Versão nova da obra")).toBeVisible({timeout:8000});
  const key = "eternal-reader-v2:" + uid + ":" + chapters[0]!.id;
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)!).pageId, key)).toBeTruthy();
});

for (const version of [5, 6]) {
  test("Optimize V6 · retoma o capítulo na Home com SQL V" + version, async ({ page }) => {
    const events = await fixture(page);
    let history = 0;
    await page.route("**/rest/v1/reading_history*", (r) => {
      history++;
      return r.fallback();
    });
    const common = {
      works: { [id(1)]: { first: 1, total: 2 }, [id(2)]: { first: 1, total: 2 } },
      trending: [],
    };
    const social = { friends: [], sharing: false, crates: 0 };
    await page.route("**/rpc/home_social_v6", (r) =>
      r.fulfill(version === 6 ? { json: social } : { status: 404, json: { code: "PGRST202" } }),
    );
    await page.route("**/rpc/home_public_v5", (r) => r.fulfill({ json: common }));
    await page.route("**/rpc/home_reader_v5", (r) =>
      r.fulfill({ json: { ...social, progress: { [id(1)]: { next: 2, fresh: 1 } } } }),
    );
    await page.route("**/rpc/library_snapshot", (r) =>
      r.fulfill({
        json: {
          ...(version === 6 ? { resume_version: 6 } : {}),
          items: [],
          collections: [],
          works: [
            {
              manga_id: id(1),
              total_chapters: 2,
              completed_chapters: 1,
              favorite: true,
              last_read_at: "2026-02-10T00:00:00Z",
              last_progress: 100,
              last_chapter_number: 1,
              ...(version === 6
                ? { last_chapter_id: id(11), next_chapter_number: 2, fresh_chapters: 1 }
                : {}),
              rating: null,
              reading_status: "reading",
            },
            {
              manga_id: id(2),
              total_chapters: 2,
              completed_chapters: 0,
              favorite: false,
              last_read_at: "2026-02-10T00:00:00Z",
              last_progress: 40,
              last_chapter_number: 2,
              ...(version === 6
                ? { last_chapter_id: id(12), next_chapter_number: null, fresh_chapters: 0 }
                : {}),
              rating: null,
              reading_status: "reading",
            },
          ],
        },
      }),
    );
    await page.addInitScript(
      ({ uid, chapter }) => {
        localStorage.setItem(
          "eternal-reader-v2:" + uid + ":" + chapter,
          JSON.stringify({
            pageId: "local-anchor",
            pageNumber: 4,
            progress: 45,
            offset: 0.2,
            savedAt: Date.now(),
          }),
        );
      },
      { uid, chapter: id(12) },
    );
    await page.goto(harness + "?path=/inicio");
    await expect(page.locator('.premiere-resume[href="/ler/sol/2"]')).toContainText("Página 4");
    await expect(page.locator('.premiere-resume[href="/ler/ceu/2"]')).toContainText(
      "1 novo capítulo",
    );
    await fits(page);
    expect(history).toBe(version === 6 ? 0 : 1);
    expect(events.errors).toEqual([]);
  });
}

for (const kind of ["observe", "skill"]) {
  test("Criador no leitor · " + kind, async ({ page }, info) => {
    await fixture(page);
    const skill = kind === "skill";
    await page.setViewportSize(skill ? { width: 1280, height: 800 } : { width: 360, height: 740 });
    const creator = { id: id(71), kind, amount: 2, body: "Sua história ainda não terminou." };
    await page.route("**/rpc/record_chapter_read_with_rewards", (r) =>
      r.fulfill({
        json: {
          valid: true,
          chapter_added: true,
          divinity: {
            living: { notes: [], creator },
            encounter: { kind: "choose", id: 1, stage: 0, total: 1, guaranteed: true },
          },
        },
      }),
    );
    let claims = 0;
    await page.route("**/rpc/creator_hub", (r) => {
      expect(r.request().postDataJSON()).toEqual({ op: "claim", payload: { id: creator.id } });
      claims++;
      return r.fulfill({ json: { skills: [2] } });
    });
    await page.goto(harness);
    await complete(page);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveCount(1);
    await expect(dialog).toContainText(skill ? "Escrita Celestial" : "O Deus Eterno está observando você");
    await expect(dialog).toContainText(creator.body);
    await expect(dialog.locator(".cr-brand img")).toBeVisible();
    await page.evaluate(({ userId, creator }) => {
      window.dispatchEvent(new CustomEvent("eternal:awakening", { detail: { userId, creator } }));
    }, { userId: uid, creator });
    await dialog.screenshot({ path: info.outputPath(kind + ".png"), animations: "disabled" });
    if (skill) {
      await dialog.getByText("Aceitar habilidade").click();
      await expect(dialog.getByRole("status")).toContainText("Habilidade recebida");
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toContainText("O destino chamou você");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 320, height: 568 });
    await page.getByText("Ver aviso", { exact: true }).click();
    await expect(dialog).toContainText(creator.body);
    await expect(dialog.locator(".cr-emblem")).toHaveCSS("animation-name", "none");
    expect(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    if (skill) await expect(dialog.getByText("Aceitar habilidade")).toHaveCount(0);
    await page.keyboard.press("Escape");
    expect(claims).toBe(skill ? 1 : 0);
  });
}

test("Nêmesis · invasão, pacto, nova leitura e cena da lança", async ({ page }, info) => {
  const events = await fixture(page);
  const boss = {
    id: 33, boss: "Nêmesis, o Devorador Divino", state: "active", supreme: true, season: 1,
    hits: 2, hp: 1, maximum: 30000000, endsAt: "infinity", pending: [], refresh: 45,
  };
  let attempts = 0;
  let won = false;
  const status = () => won
    ? { ...boss, state: "won", hp: 0, spearVictory: boss.id }
    : { ...boss, spear: attempts > 1 ? "armed" : "breach" };
  await page.route("**/rpc/eternal_anomaly", r => r.fulfill({ json: status() }));
  await page.route("**/rpc/accept_creator_spear", r => {
    expect(r.request().postDataJSON()).toEqual({ p_encounter: boss.id });
    return ++attempts === 1
      ? r.fulfill({ status: 503, json: { message: "Falha" } })
      : r.fulfill({ json: status() });
  });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(harness);
  const dialog = page.getByRole("dialog");
  await page.locator("[data-reader-page]").first().waitFor();
  await expect(dialog).toHaveCount(0);
  await complete(page);
  await expect(dialog).toContainText("Hackeando o sistema");
  await expect(dialog).toContainText("vida infinita");
  await dialog.screenshot({ path: info.outputPath("hack.png"), animations: "disabled" });
  await dialog.getByText("Ouvir o Criador").click();
  await expect(dialog).toContainText("força da minha lança");
  await dialog.screenshot({ path: info.outputPath("convite.png"), animations: "disabled" });
  await dialog.getByText("Ver depois no RPG").click();
  expect(attempts).toBe(0);
  await page.goto(harness + "?path=/historico");
  await page.getByRole("button", { name: "Pacto do Criador" }).click();
  await dialog.getByText("Aceitar pacto").click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await dialog.getByText("Aceitar pacto").click();
  await expect(dialog).toContainText("Pacto aceito");
  expect(won).toBe(false);
  await dialog.getByText("Continuar").click();
  await page.route("**/rpc/record_chapter_read_with_rewards", r => {
    won = true;
    return r.fulfill({ json: { valid: true, chapter_added: true,
      anomaly_hit: { ...boss, hp: 0, damage: 1, spear: "victory" } } });
  });
  await page.goto(harness + "?path=/ler/ceu/2");
  await complete(page);
  await expect(dialog).toContainText("Nêmesis caiu");
  await expect(dialog.locator(".spear-blade")).toBeVisible();
  await expect(dialog.getByText("Ver recompensas")).toHaveAttribute("href", "/rpg#anomalia");
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.screenshot({ path: info.outputPath("final-" + width + ".png"), animations: "disabled" });
  }
  await page.keyboard.press("Escape");
  await expect(page.locator(".rift-hit")).toContainText("Sua Lança do Criador");
  await page.goto(harness + "?path=/historico");
  await expect(dialog).toHaveCount(0);
  expect(events.errors).toEqual([]);
});
