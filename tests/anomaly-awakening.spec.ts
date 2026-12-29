import { test, expect } from "@playwright/test";
import { installAwards } from "./awards.fixtures";

const harness = "/tests/cosmetics-harness.html?page=";
const bosses = ["Varkhos", "Névara", "Orun", "Nix"];
for (const [index, boss] of bosses.entries()) {
  const width = [320, 390, 768, 1440][index]!;
  test("Olhar de " + boss + " na obra em " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 940 });
    await installAwards(page);
    await page.route("**/rpc/eternal_anomaly", (route) =>
      route.fulfill({
        json: {
          id: 2,
          boss: boss + ", a anomalia",
          state: "active",
          hp: 40,
          maximum: 80,
          hits: 0,
          refresh: 360,
          pending: [],
        },
      }),
    );
    await page.goto(harness + "work");
    const omen = page.getByRole("region", { name: "Anomalia na obra" });
    await expect(omen).toHaveAttribute("data-boss", boss);
    await expect(omen).toContainText("50% de vida");
    await expect(omen.locator(".omen-lid")).toHaveCount(2);
    const link = omen.getByRole("link", { name: /Comece a leitura/ });
    await expect(link).toHaveAttribute("href", "/ler/regressor/2");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await omen.screenshot({ path: info.outputPath("eyes-" + width + ".png") });
    await link.click();
    await expect(page.getByRole("heading", { name: "Leitor" })).toBeVisible();
  });
}
test("Sem evento esconde o convite. Obra completa aponta para o catálogo", async ({ page }) => {
  await installAwards(page);
  let active = false;
  await page.route("**/rest/v1/chapter_reads?*", (route) =>
    route.fulfill({ json: [1, 2, 3, 4].map((n) => ({ chapter_id: "ch" + n })) }),
  );
  await page.route("**/rpc/eternal_anomaly", (route) =>
    route.fulfill({
      json: {
        id: 4,
        boss: "Nix",
        state: active ? "active" : "won",
        hp: 30,
        maximum: 80,
        hits: 1,
        refresh: 360,
        pending: [],
      },
    }),
  );
  await page.goto(harness + "work");
  await expect(page.getByText("4 de 4 lidos")).toBeVisible();
  await expect(page.locator(".work-omen")).toHaveCount(0);
  active = true;
  await page.goto(harness + "work");
  await expect(page.locator(".work-omen a")).toHaveAttribute("href", "/explorar");
});

test("Equipe configura a agenda e confirma início manual apenas uma vez", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 360, height: 900 });
  let starts = 0,
    mode = "weekly";
  await page.route("**/rpc/admin_anomaly", (route) => {
    const { p_action, p_value } = route.request().postDataJSON();
    if (p_action === "schedule") mode = p_value;
    if (p_action === "start") {
      expect(p_value).toContain("Nix");
      starts++;
    }
    return route.fulfill({
      json: {
        mode,
        active: !!starts,
        hp: 900,
        boss: p_value ?? null,
        availableAt: starts ? "2027-01-12T14:00:00Z" : null,
        endsAt: starts ? "2027-01-12T14:00:00Z" : null,
        nextAt: null,
      },
    });
  });
  await page.goto(harness + "anomaly");
  await expect(page.getByRole("radio", { name: /Semanal/ })).toBeChecked();
  await page.getByRole("radio", { name: /Somente manual/ }).check();
  await page.getByRole("button", { name: "Salvar frequência" }).click();
  await expect(page.getByText("Frequência salva.")).toBeVisible();
  expect(mode).toBe("manual");
  await page
    .getByRole("combobox", { name: "Início manual" })
    .selectOption({ label: "Nix, a Senhora do Eclipse" });
  const start = page.getByRole("button", { name: "Iniciar anomalia" });
  await start.click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  expect(starts).toBe(0);
  await start.click();
  await page.getByRole("button", { name: "Confirmar início" }).click();
  await expect(start).toBeDisabled();
  expect(starts).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("control.png") });
});

const idle = {
  mode: "weekly",
  active: false,
  boss: null,
  availableAt: null,
  endsAt: null,
  nextAt: null,
  hp: null,
};

test("Painel explica a falha e recarrega a agenda quando a função volta", async ({ page }) => {
  let calls = 0;
  await page.route("**/rpc/admin_anomaly", (route) =>
    ++calls === 1
      ? route.fulfill({ status: 404, json: { code: "PGRST202", message: "not found" } })
      : route.fulfill({ json: idle }),
  );
  await page.goto(harness + "anomaly");
  await expect(page.getByRole("alert")).toContainText("0096");
  await page.getByRole("button", { name: /Recarregar agenda/ }).click();
  await expect(page.getByRole("button", { name: "Iniciar anomalia" })).toBeEnabled();
});

test("Painel atualiza a disponibilidade sem permitir dois inícios no intervalo", async ({
  page,
}) => {
  let locked = true;
  const calls: string[] = [];
  await page.route("**/rpc/admin_anomaly", (route) => {
    calls.push(route.request().postDataJSON().p_action);
    return route.fulfill({
      json: {
        ...idle,
        availableAt: locked ? new Date(Date.now() + 60000).toISOString() : null,
      },
    });
  });
  await page.goto(harness + "anomaly");
  await expect(page.getByText(/Início manual liberado em/)).toBeVisible();
  locked = false;
  await page.getByRole("button", { name: "Atualizar agenda" }).click({ timeout: 3000 });
  await expect(page.getByRole("button", { name: "Iniciar anomalia" })).toBeEnabled();
  expect(calls).toEqual(["view", "view"]);
});

test("Trocar a frequência sem salvar não bloqueia o chefe nem muda a agenda ao iniciar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  const writes: string[] = [];
  await page.route("**/rpc/admin_anomaly", (route) => {
    const { p_action, p_value } = route.request().postDataJSON();
    if (p_action !== "view") writes.push(p_action);
    return route.fulfill({
      json: p_action === "start" ? { ...idle, active: true, boss: p_value } : idle,
    });
  });
  await page.goto(harness + "anomaly");
  await page.getByRole("radio", { name: /Diária/ }).check();
  await page
    .getByRole("combobox", { name: "Início manual" })
    .selectOption({ label: "Orun, o Último Carrasco" });
  await page.getByRole("button", { name: "Iniciar anomalia" }).click();
  await expect(page.getByRole("group", { name: "Confirmação" })).toContainText("Semanal");
  await expect(page.getByRole("button", { name: "Confirmar início" })).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Confirmar início" }).click();
  await expect(page.getByText("Anomalia iniciada.")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Diária/ })).toBeChecked();
  await expect(page.getByRole("button", { name: "Iniciar anomalia" })).toBeDisabled();
  expect(writes).toEqual(["start"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("Ruptura · agenda Vorath, cancela o plano e encerra somente o evento atual", async ({
  page,
}) => {
  let data = { ...idle, id: 11, season: 1 } as Record<string, unknown>;
  await page.route("**/rpc/admin_anomaly", (route) => {
    const { p_action: action, p_value: v } = route.request().postDataJSON();
    if (action === "plan") {
      const plan = JSON.parse(v);
      data = { ...data, appointment: plan.at, chosen: plan.boss };
    }
    if (action === "unplan") data = { ...data, appointment: null };
    if (action === "start") data = { ...data, active: true, boss: v };
    if (action === "end" && v === "11") data = { ...data, active: false };
    return route.fulfill({ json: data });
  });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(harness + "anomaly");
  await page.locator("#anomaly-boss").selectOption({ label: "Vorath, o Devorador de Mundos" });
  await page.locator("input[type=datetime-local]").fill("2030-02-01T14:55");
  await page.getByText("Agendar invasão").click();
  await expect(page.getByText(/Agendada para/)).toContainText("Vorath");
  await page.getByText("Cancelar agendamento").click();
  await page.getByText("Iniciar anomalia").click();
  await page.getByText("Confirmar início").click();
  page.once("dialog", (d) => d.accept());
  await page.getByText("Encerrar invasão").click();
  await expect(page.getByText("Invasão encerrada.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
