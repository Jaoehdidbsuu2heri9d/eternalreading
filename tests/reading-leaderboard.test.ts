import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const migration = readFileSync("drizzle/migrations/0047_reading_leaderboard_validated_reads.sql", "utf8");
const reader = readFileSync("src/routes/_authenticated/ler.$obra.$capitulo.tsx", "utf8");
const ranking = readFileSync("src/routes/_authenticated/ranking.tsx", "utf8");
const journal = JSON.parse(readFileSync("drizzle/migrations/meta/_journal.json", "utf8"));

test("ranking conta capítulos validados distintos, não a última posição por obra", () => {
  expect(migration).toContain("FROM public.chapter_reads cr");
  expect(migration).toContain("COUNT(DISTINCT cr.chapter_id)");
  expect(migration).toContain("JOIN public.profiles p ON p.id = cr.user_id");
  expect(migration).not.toMatch(/FROM\s+public\.reading_history/i);
  expect(migration).toContain("ORDER BY chapters_read DESC, p.xp DESC, p.id ASC");
  expect(migration).toContain("LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100)");
  expect(migration).not.toMatch(/\b(INSERT INTO|UPDATE public\.|DELETE FROM|TRUNCATE|DROP TABLE)\b/i);
});

test("ranking mantém acesso autenticado e não expõe o histórico privado", () => {
  expect(migration).toContain("WHERE (SELECT auth.uid()) IS NOT NULL");
  expect(migration).toContain("SET search_path = ''");
  expect(migration).toContain("FROM PUBLIC, anon");
  expect(migration).toContain("TO authenticated");
});

test("confirmação de leitura invalida a consulta correta do ranking", () => {
  const successBlock = reader.match(/if \(data\?\.valid && !error\) \{([\s\S]*?)\} else if/)?.[1] ?? "";
  expect(successBlock).toContain('invalidateQueries({ queryKey: ["reading-leaderboard"] })');
  expect(ranking).toContain('queryKey: ["reading-leaderboard", user?.id]');
  expect(ranking).toMatch(/sharedQuery\(\s*\{ kind: "ranking" \}/);
  expect(ranking).toContain("leitura validada pelo servidor");
});

test("correção é uma migração incremental registrada no Drizzle", () => {
  expect(journal.entries.some((entry: {idx: number; tag: string}) =>
    entry.idx === 47 && entry.tag === "0047_reading_leaderboard_validated_reads")).toBe(true);
});
