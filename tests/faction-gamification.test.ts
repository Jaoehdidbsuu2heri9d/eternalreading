import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const migration = readFileSync("drizzle/migrations/0040_faction_gamification.sql", "utf8");
const board = readFileSync("src/components/FactionWarBoard.tsx", "utf8");
const types = readFileSync("src/integrations/supabase/types.ts", "utf8");
const workflow = readFileSync(".github/workflows/achievements-ci.yml", "utf8");
const reader = readFileSync("src/routes/_authenticated/ler.$obra.$capitulo.tsx", "utf8");

test("a temporada recebe missões semanais variadas sem substituir as missões existentes", () => {
  expect(migration).toContain("'weekly-five-chapters', 'Maratona de capítulos'");
  expect(migration).toContain("'weekly-two-worlds', 'Viajante de mundos'");
  expect(migration).toContain("'weekly-four-days', 'Presença de elite'");
  expect(migration).toContain("ON CONFLICT (mission_key) DO UPDATE");
});

test("missões novas usam somente leituras verificadas e dias de sequência do servidor", () => {
  expect(migration).toContain("count(DISTINCT cr.chapter_id)");
  expect(migration).toContain("count(DISTINCT cr.manga_id)");
  expect(migration).toContain("FROM public.dragon_sequence_days d");
  expect(migration).toContain("public.award_faction_mission");
  expect(migration).toContain("REVOKE ALL ON FUNCTION public.record_faction_season_chapter()");
  expect(migration).toContain("REVOKE ALL ON FUNCTION public.record_faction_daily_mission()");
});

test("painel mostra posição pessoal e patente coletiva a partir do placar confirmado", () => {
  expect(migration).toContain("CREATE OR REPLACE FUNCTION public.faction_my_season_rank()");
  expect(migration).toContain("GRANT EXECUTE ON FUNCTION public.faction_my_season_rank() TO authenticated");
  expect(board).toContain('supabase.rpc("faction_my_season_rank")');
  expect(board).toContain("Sua posição na guilda");
  expect(board).toContain("Patente coletiva");
  expect(reader).toContain('invalidateQueries({ queryKey: ["faction-my-season-rank"] })');
  expect(types).toContain("faction_my_season_rank:");
  expect(workflow).toContain("tests/faction-gamification.test.ts");
  expect(workflow).toContain("drizzle/migrations/0040_faction_gamification.sql");
});
