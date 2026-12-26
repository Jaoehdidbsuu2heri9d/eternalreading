import { test, expect } from "@playwright/test";
for (const width of [320, 1280]) {
  test("Despertar e troca de classe em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 670 });
    const code = "lenda-da-leitura";
    let accepted = false,
      equipped = false;
    await page.route("**/rpc/eternal_system", (r) => {
      const { p_activate } = r.request().postDataJSON();
      if (p_activate !== undefined) {
        equipped = p_activate === code;
        accepted ||= equipped;
      }
      return r.fulfill({ json: [{ code, accepted, equipped }] });
    });
    await page.goto("/tests/ui-harness.html?page=system");
    await page.locator(".es-log summary").click();
    await expect(page.locator(".es-item:disabled")).toHaveCount(45);
    const item = page.locator(".es-item:enabled");
    await item.click();
    const modal = page.getByRole("dialog");
    await expect(modal).toContainText("Monarca das Mil Histórias");
    expect(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await page.getByText("Depois · Ver em Conquistas").click();
    expect(accepted).toBe(false);
    await item.click();
    await page.getByText("Aceitar despertar").click();
    await expect(modal).toContainText("Despertar concluído");
    await page.getByText("Continuar").click();
    await page.goto("/tests/ui-harness.html?page=system");
    await expect(page.locator("summary")).toContainText("Monarca das Mil Histórias");
    await page.locator("summary").click();
    await item.click();
    await page.getByText("Desequipar classe").click();
    await expect(item).toContainText("Equipar");
  });
}

test("a confirmação do capítulo abre o despertar uma vez", async ({ page }) => {
  const code = "primeiro-capitulo";
  await page.route("**/rpc/eternal_system", (r) =>
    r.fulfill({ json: [{ code, accepted: false, equipped: false }] }),
  );
  await page.goto("/tests/ui-harness.html?page=system");
  await expect(page.locator(".es-item:enabled")).toHaveCount(1);
  const notify = () =>
    page.evaluate((code) => {
      window.dispatchEvent(
        new CustomEvent("eternal:awakening", {
          detail: { userId: "fixture-reader", code },
        }),
      );
    }, code);
  await notify();
  await expect(page.getByRole("dialog")).toContainText("Portador da Centelha");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await notify();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("progresso, fila e repetição sem nova ativação", async ({ page }) => {
  const codes = ["primeiro-capitulo", "leitor-curioso"];
  let writes = 0;
  await page.route("**/rpc/eternal_system", (r) => {
    if (r.request().postDataJSON().p_activate !== undefined) writes++;
    return r.fulfill({ json: [{ code: codes[0], accepted: true, equipped: true }] });
  });
  await page.goto("/tests/ui-harness.html?page=system");
  await expect(page.getByText("Falta 1 capítulo", { exact: true })).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "9");
  await page.evaluate(
    (codes) =>
      codes.forEach((code) =>
        window.dispatchEvent(
          new CustomEvent("eternal:awakening", { detail: { code, userId: "fixture-reader" } }),
        ),
      ),
    codes,
  );
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Portador da Centelha");
  await dialog.getByText("Rever animação").click();
  await page.keyboard.press("Escape");
  await expect(dialog).toContainText("Batedor do Véu");
  expect(writes).toBe(0);
});

test("filtra classes por trilha e mantém as bloqueadas ocultas", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 670 });
  await page.route("**/rpc/eternal_system", (r) =>
    r.fulfill({ json: [{ code: "imparavel", accepted: false, equipped: false }] }),
  );
  await page.goto("/tests/ui-harness.html?page=system");
  await page.locator("summary").click();
  const filter = page.getByLabel("Filtrar classes");
  await filter.selectOption("Sequência");
  await expect(page.locator(".es-item")).toHaveCount(6);
  await expect(page.locator(".es-item:disabled")).toHaveCount(5);
  await expect(page.locator(".es-log")).not.toContainText("Fênix dos Cem Dias");
  await filter.selectOption("Disponíveis");
  await expect(page.locator(".es-item")).toHaveCount(1);
  await page.getByText("Soberano das Estações").click();
  await expect(page.getByRole("dialog")).toContainText("365 dias");
  await expect(page.locator(".es-wings g").first().locator("path")).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const width of [320, 1280]) {
  test("missão, passiva e subclasse pública em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const code = "primeiro-capitulo";
    let branch = "";
    await page.route("**/rpc/eternal_system", (r) =>
      r.fulfill({ json: [{ code, accepted: true, equipped: true }] }),
    );
    await page.route("**/rpc/class_progress", (r) => {
      const args = r.request().postDataJSON();
      if (args.p_branch) {
        expect(args.p_code).toBe(code);
        branch = args.p_branch;
      }
      return r.fulfill({
        json: [
          {
            code,
            branch,
            mastery: 1,
            chapters: 8,
            works: 2,
            books: 1,
            pages: 5,
            skill: 0,
            used: 8,
          },
        ],
      });
    });
    await page.route("**/rpc/class_badges", (r) =>
      r.fulfill({ json: [{ person: "fixture-reader", code, branch, mastery: 1 }] }),
    );
    await page.goto("/tests/ui-harness.html?page=mastery");
    await expect(page.locator(".class-orbit")).toBeVisible();
    await page.locator("summary").click();
    await expect(page.getByText(/Ritmo ·/)).toBeVisible();
    await page.getByRole("button", { name: /Sábio/ }).click();
    await expect(page.getByText(/\+4 XP · \+1 moeda/)).toBeVisible();
    await expect(page.locator(".class-emblem")).toHaveText([/Sábio/, /Sábio/, /Sábio/]);
    await page.getByRole("button", { name: /Caçador ·/ }).click();
    await expect(page.getByText(/\+2 XP · \+2 moedas/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}
