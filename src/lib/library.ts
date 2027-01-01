import { z } from "zod";
import type { Manga } from "@/lib/types";

export const LIBRARY_STATUS = {
  reading: "Lendo",
  planned: "Quero ler",
  completed: "Concluídos",
  paused: "Pausados",
  dropped: "Abandonados",
} as const;
export type LibraryStatus = keyof typeof LIBRARY_STATUS;
export const LIBRARY_STATUSES = Object.keys(LIBRARY_STATUS) as LibraryStatus[];
const statusSchema = z.enum(["reading", "planned", "completed", "paused", "dropped"]);

export const librarySnapshotSchema = z.object({
  resume_version: z.number().optional(),
  works: z.array(z.object({
    manga_id: z.string().uuid(),
    total_chapters: z.number().int().nonnegative(),
    completed_chapters: z.number().int().nonnegative(),
    favorite: z.boolean(),
    last_read_at: z.string().nullable(),
    last_progress: z.number().nullable(),
    last_chapter_number: z.number().nullable(),
    last_chapter_id: z.string().uuid().nullable().optional(),
    next_chapter_number: z.number().nullable().optional(),
    fresh_chapters: z.number().int().nonnegative().optional(),
    reading_status: statusSchema.nullable(),
    rating: z.number().int().min(1).max(5).nullable(),
  })),
  collections: z.array(z.object({ id: z.string().uuid(), name: z.string() })),
  items: z.array(z.object({ collection_id: z.string().uuid(), manga_id: z.string().uuid() })),
});
export type LibrarySnapshot = z.infer<typeof librarySnapshotSchema>;
export type LibraryWork = LibrarySnapshot["works"][number];
export type LibraryCollection = LibrarySnapshot["collections"][number];
export type LibraryTab = "all" | "favorites" | LibraryStatus;
export const collectionNameSchema = z.string().trim().min(1, "Digite um nome para a coleção.").max(60, "Use até 60 caracteres.");

export function libraryStatus(work: LibraryWork, manga: Pick<Manga, "status">): LibraryStatus {
  if (work.reading_status) return work.reading_status;
  if (manga.status === "completed" && work.total_chapters > 0 && work.completed_chapters >= work.total_chapters) return "completed";
  return work.last_read_at || work.completed_chapters > 0 ? "reading" : "planned";
}
export function libraryProgress(work: Pick<LibraryWork, "total_chapters" | "completed_chapters">) {
  const total = Math.max(0, work.total_chapters);
  const completed = Math.max(0, Math.min(total, work.completed_chapters));
  return { total, completed, remaining: total - completed, percent: total ? Math.floor(completed / total * 100) : 0, caughtUp: total > 0 && completed === total };
}
export function matchesLibraryTab(tab: LibraryTab, work: LibraryWork, manga: Pick<Manga, "status">) {
  return tab === "all" || (tab === "favorites" ? work.favorite : libraryStatus(work, manga) === tab);
}
export function isLibraryMigrationMissing(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String(error.code) : "";
  const message = "message" in error ? String(error.message) : "";
  return ["PGRST202", "PGRST205", "42P01", "42883"].includes(code) && /library_(snapshot|entries|collections|collection_items)/i.test(message);
}
