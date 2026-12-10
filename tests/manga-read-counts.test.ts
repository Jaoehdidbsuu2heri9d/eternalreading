import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const migration = readFileSync("drizzle/migrations/0042_update_manga_read_counts.sql", "utf8");
const reader = readFileSync("src/routes/_authenticated/ler.$obra.$capitulo.tsx", "utf8");

test("o contador da obra aumenta somente após uma leitura validada e inédita", () => {
  const guardedBlock = migration.match(/IF chapter_added > 0 THEN([\s\S]*?)END IF;/)?.[1] ?? "";
  expect(guardedBlock).toContain("UPDATE public.manga");
  expect(guardedBlock).toContain("SET views = views + 1");
  expect(migration).toContain("ON CONFLICT DO NOTHING");
  expect(migration).toContain("interval '8 seconds'");
});

test("a sincronização inicial nunca reduz contadores já existentes", () => {
  expect(migration).toContain("SET views = GREATEST(m.views, rc.reads)");
  expect(migration).toContain("FROM public.chapter_reads");
});

test("concluir um capítulo atualiza os números do catálogo e da obra", () => {
  expect(reader).toContain("supabase.rpc.bind(supabase)");
  const successBlock = reader.match(/if \(data\?\.valid && !error\) \{([\s\S]*?)\} else if/)?.[1] ?? "";
  expect(successBlock).toContain('invalidateQueries({ queryKey: ["catalog"] })');
  expect(successBlock).toContain('invalidateQueries({ queryKey: ["manga"] })');
});
