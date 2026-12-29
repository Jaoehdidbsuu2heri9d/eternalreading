import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { atChapterEnd, chooseResume, locatePage, percentFromPosition, positionFromPercent } from "../src/lib/reader-progress";

test("percentual é convertido em posição e nunca confirma leitura sozinho", () => {
  expect(positionFromPercent(50, 10)).toEqual({ index: 5, offset: 0 });
  expect(percentFromPosition({ index: 5, offset: 0.5 }, 10)).toBe(55);
  expect(percentFromPosition({ index: 9, offset: 1 }, 10)).toBe(99);
  expect(positionFromPercent(0, 0)).toEqual({ index: 0, offset: 0 });
});

test("retomada prioriza checkpoint local recente e não reabre capítulo concluído no fim", () => {
  const pages = ["a", "b", "c", "d"];
  const cloud = { chapter_id: "chapter", progress: 25, read_at: new Date(1000).toISOString() };
  expect(chooseResume(pages, { pageId: "c", offset: 0.25, progress: 56, savedAt: 2000 }, cloud)).toEqual({ index: 2, offset: 0.25 });
  expect(chooseResume(pages, { pageId: "c", offset: 0.25, progress: 56, savedAt: 500 }, cloud)).toEqual({ index: 1, offset: 0 });
  expect(chooseResume(pages, null, { ...cloud, progress: 100 })).toEqual({ index: 0, offset: 0 });
  expect(chooseResume(pages, { pageId: "missing", offset: 0.25, progress: 56, savedAt: 2000 }, cloud)).toEqual({ index: 1, offset: 0 });
});

test("fim depende da última imagem carregada e não da altura dos comentários", () => {
  expect(atChapterEnd(false, 400, 800)).toBe(false);
  expect(atChapterEnd(true, 1000, 800)).toBe(false);
  expect(atChapterEnd(true, 810, 800)).toBe(true);
  const bottoms = [300, 900, 1800, 4000];
  expect(locatePage(bottoms.length, (i) => bottoms[i]!, 901)).toBe(2);
});

test("integração conserva RPCs, sincronização e marcações validadas", () => {
  const reader = readFileSync("src/routes/_authenticated/ler.$obra.$capitulo.tsx", "utf8");
  const api = readFileSync("src/lib/api.ts", "utf8");
  const work = readFileSync("src/routes/_authenticated/obra.$slug.tsx", "utf8");
  expect(reader).toContain("record_chapter_read_with_rewards");
  expect(reader).toContain("writeLocalCheckpoint(user.id, chapterId, point)");
  expect(reader).not.toContain("document.documentElement.scrollHeight");
  expect(reader).not.toMatch(/saveProgress\([^\n]+,\s*0\)/);
  expect(reader).toContain("if ((!interacted && !autoReading.current) || xpGiven.current) return");
  expect(reader).toContain("if (atEnd && interacted && !autoReading.current && !reachedEnd)");
  expect(reader).toContain('attributeFilter: ["data-reader-loaded"]');
  expect(reader).toContain("lastPoint.savedAt <= point.savedAt");
  expect(api).toContain('from("chapter_reads").select("chapter_id")');
  expect(api).toContain("progressWrites");
  expect(work).toContain("completedIds={completedIds}");
});

test("A Grande Ruptura recupera a fração exata da página mesmo após reordenação",()=>{
 const cloud={chapter_id:"cap",progress:23,page_anchor:"c",page_offset:.781,read_at:new Date().toISOString()};
 expect(chooseResume(["a","b","c"],null,cloud)).toEqual({index:2,offset:.781});
 expect(chooseResume(["a","b"],null,cloud)).toEqual({index:0,offset:.46});
 expect(chooseResume(["a","b","c"],null,{...cloud,progress:100})).toEqual({index:0,offset:0});
})
