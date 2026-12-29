import { test, expect } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";
import type { Desk } from "../src/lib/publication-desk";

for (const width of [360, 1366])
  test("Guilda de publicação · " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 812 });
    await installCosmeticShopFixture(page);
    const state: Desk = {
      me: "a",
      owner: false,
      admins: [
        { id: "a", name: "lua" },
        { id: "b", name: "sol" },
      ],
      teams: [],
      assignments: { c: { responsible: "b", revision: "old", since: "2026-12-01", team: null } },
    };
    const works = ["Alvorada", "Dragão de Jade", "Vento"].map((title, i) => ({
      title,
      id: ["a", "b", "c"][i],
      chapters: [],
      status: "ongoing",
      type: "manga",
      published: true,
      updated_at: "2026-12-01",
    }));
    await page.route("**/rest/v1/manga?*", (r) => r.fulfill({ json: works }));
    await page.route("**/api/public/media/_status", (r) =>
      r.fulfill({ json: { configured: true, connected: true } }),
    );
    await page.route("**/rpc/publication_desk", (r) => {
      const { op, args } = r.request().postDataJSON();
      if (op === "create")
        state.teams.push({ id: "one", name: args.name, leader: state.me, members: [state.me] });
      if (op === "join") state.teams[0]!.members.push(args.editor);
      if (op === "claim")
        for (const id of args.works)
          state.assignments[id] = {
            responsible: state.me,
            team: args.team,
            revision: "v",
            since: "2026-12-01",
          };
      if (op === "release") delete state.assignments[args.work];
      return r.fulfill({ json: state });
    });
    await page.goto("/tests/cosmetics-harness.html?page=works");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    await expect(page.getByText(/Reservar obras em Guildas editoriais/)).toBeVisible();
    await expect(button("Criar guilda")).toHaveCount(0);
    await page.goto("/tests/cosmetics-harness.html?page=editorial");
    await button("Criar guilda").click();
    await page.getByLabel("Nome da guilda editorial").fill("Guardiões");
    await button("Criar e abrir aba").click();
    await expect(button("Guardiões")).toHaveAttribute("aria-pressed", "true");
    await button("Integrantes").click();
    await page.getByLabel("Novo ADM de Guardiões").selectOption("b");
    await button("Adicionar").click();
    await expect(page.getByText("Remover", { exact: true })).toBeVisible();
    await button("Voltar à guilda").click();
    await button("Pegar obras").click();
    await expect(page.getByLabel("Selecionar Vento")).toHaveCount(0);
    await page.getByLabel("Quantidade", { exact: true }).fill("1");
    await button("Selecionar 1 livre").click();
    await expect(button("Reservar (1)")).toBeEnabled();
    await page.getByLabel("Quantidade", { exact: true }).fill("2");
    await button("Selecionar 2 livres").click();
    await button("Reservar (2)").click();
    await expect(page.getByText("Guardiões · Você", { exact: true })).toHaveCount(2);
    await button("Todas as reservas").click();
    await expect(page.getByText("Vento", { exact: true })).toBeVisible();
    await button("Minhas obras").click();
    await expect(page.getByText("Vento", { exact: true })).toHaveCount(0);
    expect(
      await page
        .locator("section")
        .filter({ hasText: "Equipes de publicação" })
        .first()
        .evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath("equipe.png"), fullPage: true });
    await button("Gerenciar reserva").first().click();
    page.once("dialog", (d) => void d.accept());
    await button("Liberar obra").click();
    await expect(button("Gerenciar reserva")).toHaveCount(1);
    await page.goto("/tests/cosmetics-harness.html?page=queue");
    await expect(page.locator('option[value="c"]').first()).toBeDisabled();
    await expect(page.locator('option[value="b"]').first()).toBeEnabled();
  });
