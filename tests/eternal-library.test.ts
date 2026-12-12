import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { libraryProgress, libraryStatus, matchesLibraryTab, collectionNameSchema, type LibraryWork } from "../src/lib/library";

const row: LibraryWork = { manga_id: "test", total_chapters: 12, completed_chapters: 8, favorite: true, last_read_at: "2026-12-12", last_progress: 42, last_chapter_number: 9, reading_status: null, rating: null };
test("automatic status distinguishes finished series from ongoing ones", () => {
  expect(libraryStatus(row, { status: "ongoing" })).toBe("reading");
  expect(libraryStatus({ ...row, completed_chapters: 12 }, { status: "completed" })).toBe("completed");
  expect(libraryStatus({ ...row, completed_chapters: 12 }, { status: "ongoing" })).toBe("reading");
  expect(libraryStatus({ ...row, reading_status: "paused" }, { status: "completed" })).toBe("paused");
  expect(matchesLibraryTab("favorites", row, { status: "ongoing" })).toBe(true);
});
test("progress counts distinct server-validated available chapters, not manual labels", () => {
  expect(libraryProgress(row)).toEqual({ total: 12, completed: 8, remaining: 4, percent: 66, caughtUp: false });
  expect(libraryProgress({ total_chapters: 0, completed_chapters: 0 }).caughtUp).toBe(false);
  expect(libraryProgress({ total_chapters: 2, completed_chapters: 3 }).percent).toBe(100);
  expect(collectionNameSchema.parse("  Fantasia  ")).toBe("Fantasia");
  expect(collectionNameSchema.safeParse(" ").success).toBe(false);
});
test("private library migration enforces ownership, isolated collection membership and server progress", () => {
  const sql = readFileSync("drizzle/migrations/0048_eternal_library.sql", "utf8");
  for (const table of ["library_entries", "library_collections", "library_collection_items"]) expect(sql).toContain("ALTER TABLE public." + table + " ENABLE ROW LEVEL SECURITY");
  expect(sql).toContain("FOREIGN KEY (collection_id, user_id) REFERENCES public.library_collections(id, user_id)");
  expect(sql).toContain("USING (user_id = (SELECT auth.uid()))");
  expect(sql).toContain("WITH CHECK (user_id = (SELECT auth.uid())");
  expect(sql).toContain("SECURITY INVOKER");
  expect(sql).toContain("count(DISTINCT r.chapter_id)");
  expect(sql).toContain("UNION SELECT manga_id FROM public.chapter_reads");
  expect(sql).toContain("REVOKE ALL ON FUNCTION public.library_snapshot() FROM PUBLIC, anon, authenticated");
  expect(sql).not.toMatch(/(?:UPDATE|INSERT INTO|DELETE FROM) public\.(?:chapter_reads|profiles|favorites|reading_history|xp_history|user_loot_crates)\b/i);
});
test("library keeps existing favorite route and fails gracefully until migration", () => {
  const page = readFileSync("src/routes/_authenticated/favoritos.tsx", "utf8");
  const work = readFileSync("src/routes/_authenticated/obra.$slug.tsx", "utf8");
  const api = readFileSync("src/lib/library-api.ts", "utf8");
  expect(page).toContain('createFileRoute("/_authenticated/favoritos")');
  expect(page).toContain("fetchFavorites(user!.id)");
  expect(page).toContain("isLibraryMigrationMissing");
  expect(work).toContain("<LibraryWorkEditor");
  expect(work).toContain("toggleFavorite");
  expect(api).toContain('.eq("user_id", userId)');
  expect(api).not.toContain("service_role");
});
