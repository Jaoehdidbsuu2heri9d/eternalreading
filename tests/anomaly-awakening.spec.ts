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
