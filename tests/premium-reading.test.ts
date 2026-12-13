import { expect, test } from "bun:test";
import { currentReadingMonth, readingMonthSchema, shiftReadingMonth, summarizeReading } from "../src/lib/premium/reading-stats";
import { loadPremiumReadingStats } from "../src/lib/premium/reading-stats.server";

test("reading calendar follows São Paulo, including UTC month boundary and leap years", () => {
  expect(currentReadingMonth(new Date("2026-12-01T02:59:59Z"))).toBe("2026-11");
  expect(currentReadingMonth(new Date("2026-12-01T03:00:00Z"))).toBe("2026-12");
  expect(shiftReadingMonth("2026-01", -1)).toBe("2025-12");
  expect(shiftReadingMonth("2026-12", 1)).toBe("2027-01");
  expect(summarizeReading("2024-02", [], []).days).toHaveLength(29);
  expect(readingMonthSchema.safeParse("2026-13").success).toBe(false);
});

test("retrospective counts unique validated chapters, actual days and genres without multiplying reads", () => {
  const report = summarizeReading("2026-12", [
    { chapter_id: "c1", manga_id: "w1", read_on: "2026-12-01" },
    { chapter_id: "c1", manga_id: "w1", read_on: "2026-12-01" },
    { chapter_id: "c2", manga_id: "w1", read_on: "2026-12-03" },
    { chapter_id: "c3", manga_id: "w2", read_on: "2026-12-03" },
    { chapter_id: "old", manga_id: "w1", read_on: "2026-11-30" },
    { chapter_id: "outside", manga_id: "w1", read_on: "2026-10-30" },
  ], [{ id: "w1", title: "Obra A", slug: "obra-a", genres: ["Fantasia", "Ação", "Fantasia"] }]);
  expect(report.chapters).toBe(3);
  expect(report.previousChapters).toBe(1);
  expect(report.activeDays).toBe(2);
  expect(report.works).toBe(2);
  expect(report.topWorks[0]?.chapters).toBe(2);
  expect(report.topWorks[1]?.slug).toBeNull();
  expect(report.genres).toEqual([{ name: "Ação", chapters: 2 }, { name: "Fantasia", chapters: 2 }]);
  expect(report.days.reduce((sum, d) => sum + d.chapters, 0)).toBe(report.chapters);
});

test("empty months are truthful zeroes without estimated reading time", () => {
  const report = summarizeReading("2026-12", [], []);
  expect(report.chapters).toBe(0);
  expect(report.activeDays).toBe(0);
  expect(report.topWorks).toEqual([]);
  expect(report.genres).toEqual([]);
  expect(report).not.toHaveProperty("readingTime");
});

test("retrospective requires a server entitlement before accessing private reading history", async () => {
  let accessed = false;
  const db = {
    rpc: async () => ({ data: { plan: "free", validUntil: null }, error: null }),
    from: () => { accessed = true; throw new Error("must not read"); },
  };
  await expect(loadPremiumReadingStats(db as never, "reader", currentReadingMonth())).rejects.toThrow("assinatura ativa");
  expect(accessed).toBe(false);
});

test("monthly report includes readers past the API page size and always scopes rows to the authenticated reader", async () => {
  const month = currentReadingMonth();
  const reads = Array.from({ length: 551 }, (_, index) => ({ chapter_id: `chapter-${index}`, manga_id: "work", read_on: `${month}-01` }));
  const filters: unknown[][] = [];
  let pages = 0;
  const db = {
    rpc: async () => ({ data: { plan: "eternal", validUntil: null }, error: null }),
    from: (table: string) => {
      const builder = {
        select: () => builder,
        eq: (...args: unknown[]) => { filters.push([table, ...args]); return builder; },
        gte: () => builder, lt: () => builder, order: () => builder, in: () => builder,
        range: async (start: number, end: number) => { pages++; return { data: reads.slice(start, end + 1), error: null }; },
        is: async () => ({ data: [{ id: "work", title: "A torre", slug: "a-torre", manga_genres: [{ genres: { name: "Fantasia" } }] }], error: null }),
      };
      return builder;
    },
  };
  const report = await loadPremiumReadingStats(db as never, "authenticated-reader", month);
  expect(pages).toBe(2);
  expect(report.chapters).toBe(551);
  expect(report.topWorks[0]?.chapters).toBe(551);
  expect(filters.filter(row => row[0] === "chapter_reads")).toEqual([
    ["chapter_reads", "user_id", "authenticated-reader"], ["chapter_reads", "user_id", "authenticated-reader"],
  ]);
});
