import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { isEventThemeVisible, pickDisplayEventTheme } from "../src/hooks/useGlobalEventTheme";

const campaign = (overrides: Record<string, unknown> = {}) => ({
  id: "event",
  name: "Festival",
  description: "Uma experiência especial",
  event_type: "sakura",
  primary_color: "#ec80b8",
  secondary_color: "#63375f",
  accent_color: "#ffd6e7",
  background_color: "#170d19",
  banner_url: null,
  decoration: "petals",
  effects_intensity: 2,
  animations_enabled: true,
  starts_at: "2026-12-10T17:00:00.000Z",
  ends_at: "2026-12-12T17:00:00.000Z",
  status: "scheduled",
  priority: 10,
  brand_name: "Eternal: Festival Sakura",
  brand_tagline: "Pétalas caem. Lendas permanecem.",
  announcement_text: "O Festival Sakura floresceu",
  ...overrides,
});

test("eventos programados entram no ar apenas na janela de datas", () => {
  const event = campaign();
  expect(isEventThemeVisible(event, Date.parse("2026-12-10T16:59:59.000Z"))).toBe(false);
  expect(isEventThemeVisible(event, Date.parse("2026-12-10T17:00:00.000Z"))).toBe(true);
  expect(isEventThemeVisible(event, Date.parse("2026-12-12T17:00:00.000Z"))).toBe(false);
});

test("rascunhos e eventos arquivados nunca são exibidos", () => {
  expect(isEventThemeVisible(campaign({ status: "draft" }), Date.parse("2026-12-11T12:00:00.000Z"))).toBe(false);
  expect(isEventThemeVisible(campaign({ status: "archived" }), Date.parse("2026-12-11T12:00:00.000Z"))).toBe(false);
});

test("a campanha de maior prioridade é escolhida quando duas janelas coincidem", () => {
  const current = campaign({ priority: 10 });
  const featured = campaign({ id: "featured", priority: 40, brand_name: "Eternal: Evento Principal" });
  expect(pickDisplayEventTheme([current, featured], Date.parse("2026-12-11T12:00:00.000Z"))?.id).toBe("featured");
});

test("a camada global aplica marca temporária, banner, paleta e efeitos sazonais", () => {
  const root = readFileSync("src/components/GlobalEventTheme.tsx", "utf8");
  const hook = readFileSync("src/hooks/useGlobalEventTheme.ts", "utf8");
  const logo = readFileSync("src/components/Logo.tsx", "utf8");
  const footer = readFileSync("src/components/Footer.tsx", "utf8");
  const css = readFileSync("src/styles.css", "utf8");
  expect(root).toContain("EventAtmosphere");
  expect(root).toContain("brand_name");
  expect(root).toContain("banner_url");
  expect(root).toContain("--surface-2");
  expect(hook).toContain("refetchInterval: 30_000");
  expect(logo).toContain("useGlobalEventTheme");
  expect(footer).toContain("brandTagline");
  for (const effect of ["snow", "petals", "hearts", "confetti", "fireworks", "embers", "aurora", "lanterns"]) {
    expect(css).toContain('data-event-decoration="' + effect + '"');
  }
  expect(css).toContain("prefers-reduced-motion: reduce");
});

test("migration adiciona identidade de campanha e novos festivais sem remover tipos antigos", () => {
  const sql = readFileSync("drizzle/migrations/0041_event_theme_global_identity.sql", "utf8");
  expect(sql).toContain("ADD COLUMN IF NOT EXISTS brand_name");
  expect(sql).toContain("ADD COLUMN IF NOT EXISTS brand_tagline");
  expect(sql).toContain("ADD COLUMN IF NOT EXISTS announcement_text");
  expect(sql).toContain("'halloween'");
  expect(sql).toContain("'christmas'");
  expect(sql).toContain("'sakura'");
  expect(sql).toContain("'fireworks'");
});

test("o lacre só ativa as estrelas nas seis noites do baile", async () => {
  const { ballTheme } = await import("../src/components/anniversary/useBallTheme");
  const start = "2026-12-26";
  expect(ballTheme(true, 0, start, true)).toBeNull();
  expect(ballTheme(true, 1, start, false)).toBeNull();
  expect(ballTheme(false, 1, start, true)).toBeNull();
  expect(ballTheme(true, 1, start, true)?.decoration).toBe("stars");
  expect(ballTheme(true, 6, start, true)?.ends_at).toBe("2027-01-01T03:00:00.000Z");
  expect(ballTheme(true, 7, start, true)).toBeNull();
});
