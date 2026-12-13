import { z } from "zod";

export const readingMonthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "Escolha um mês válido.");
export type ValidatedRead = { chapter_id: string; manga_id: string; read_on: string };
export type ReadingWork = { id: string; title: string; slug: string; genres: string[] };
export type PremiumReadingReport = {
  month: string;
  chapters: number;
  previousChapters: number;
  activeDays: number;
  works: number;
  days: { date: string; chapters: number }[];
  topWorks: { id: string; title: string; slug: string | null; chapters: number }[];
  genres: { name: string; chapters: number }[];
};

export function currentReadingMonth(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).formatToParts(now);
  return `${parts.find(p => p.type === "year")!.value}-${parts.find(p => p.type === "month")!.value}`;
}

export function shiftReadingMonth(month: string, offset: number) {
  readingMonthSchema.parse(month);
  const date = new Date(`${month}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

export function readingMonthLabel(month: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", year: "numeric", month: "long" }).format(new Date(`${month}-01T12:00:00Z`));
}

/** Only server-validated, unique chapter completions count. Reopens never add a second chapter. */
export function summarizeReading(month: string, reads: ValidatedRead[], works: ReadingWork[]): PremiumReadingReport {
  readingMonthSchema.parse(month);
  const daysInMonth = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => ({ date: `${month}-${String(i + 1).padStart(2, "0")}`, chapters: 0 }));
  const dayMap = new Map(days.map(day => [day.date, day]));
  const previousMonth = shiftReadingMonth(month, -1);
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  let previousChapters = 0;
  for (const read of reads) {
    if (seen.has(read.chapter_id)) continue;
    const day = dayMap.get(read.read_on);
    if (!day && !read.read_on.startsWith(previousMonth + "-")) continue;
    seen.add(read.chapter_id);
    if (!day) { previousChapters++; continue; }
    day.chapters++;
    counts.set(read.manga_id, (counts.get(read.manga_id) ?? 0) + 1);
  }
  const byId = new Map(works.map(work => [work.id, work]));
  const genreCounts = new Map<string, number>();
  const topWorks = Array.from(counts, ([id, chapters]) => {
    const work = byId.get(id);
    for (const name of new Set(work?.genres ?? [])) genreCounts.set(name, (genreCounts.get(name) ?? 0) + chapters);
    return { id, title: work?.title ?? "Obra indisponível", slug: work?.slug ?? null, chapters };
  }).sort((a, b) => b.chapters - a.chapters || a.title.localeCompare(b.title, "pt-BR"));
  return {
    month, chapters: days.reduce((sum, d) => sum + d.chapters, 0), previousChapters,
    activeDays: days.filter(d => d.chapters > 0).length, works: counts.size, days,
    topWorks: topWorks.slice(0, 5),
    genres: Array.from(genreCounts, ([name, chapters]) => ({ name, chapters }))
      .sort((a, b) => b.chapters - a.chapters || a.name.localeCompare(b.name, "pt-BR")).slice(0, 5),
  };
}
