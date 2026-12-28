import type { Genre, Manga } from "@/lib/types";
import type { LibraryWork } from "@/lib/library";

export type Feedback = { manga_id: string; feedback: "liked" | "dismissed"; reason: string | null; created_at: string };
export type Preferences = { genre_slugs: string[]; reference_manga_ids: string[] };
export type Candidate = { manga: Manga; score: number; reasons: string[]; compatibility: number | null };
export const EMPTY_PREFERENCES: Preferences = { genre_slugs: [], reference_manga_ids: [] };

export function historyMangaIds(rows: readonly { manga: unknown }[]): string[] {
  return [...new Set(rows.flatMap(({ manga }) => {
    if (manga && typeof manga === "object" && "id" in manga && typeof manga.id === "string") return [manga.id];
    return [];
  }))];
}

export function buildTaste({
  catalog, favoriteIds, historyIds, preferences, feedback, library,
}: {
  catalog: readonly Manga[]; favoriteIds: readonly string[]; historyIds: readonly string[];
  preferences: Preferences; feedback: readonly Feedback[]; library: readonly LibraryWork[];
}) {
  const byId = new Map(catalog.map((m) => [m.id, m]));
  const weights = new Map<string, number>();
  const names = new Map<string, string>();
  for (const manga of catalog) for (const genre of manga.genres ?? []) names.set(genre.slug, genre.name);
  const add = (id: string, weight: number) => {
    for (const slug of new Set((byId.get(id)?.genres ?? []).map((g) => g.slug))) {
      weights.set(slug, (weights.get(slug) ?? 0) + weight);
    }
  };
  const favorites = new Set([...favoriteIds, ...library.filter((row) => row.favorite).map((row) => row.manga_id)]);
  const read = new Set([...historyIds, ...library.filter((row) => row.last_read_at || row.completed_chapters > 0).map((row) => row.manga_id)]);
  const rejected = new Set(feedback.filter((f) => f.feedback === "dismissed").map((f) => f.manga_id));
  const disliked = new Set(library.filter((row) => row.reading_status === "dropped" || (row.rating !== null && row.rating <= 2)).map((row) => row.manga_id));
  const addPositive = (id: string, weight: number) => { if (!rejected.has(id) && !disliked.has(id)) add(id, weight); };
  favorites.forEach((id) => addPositive(id, 5));
  read.forEach((id) => addPositive(id, 2));
  // History arrives newest first. Limit the extra influence of a recent binge.
  const recent = new Map<string, string>();
  for (const [index, id] of historyIds.slice(0, 5).entries()) {
    if (rejected.has(id) || disliked.has(id)) continue;
    const work = byId.get(id);
    if (!work) continue;
    add(id, (5 - index) * 0.6);
    for (const genre of work.genres ?? []) if (!recent.has(genre.slug)) recent.set(genre.slug, work.title);
  }
  for (const id of new Set(preferences.reference_manga_ids)) addPositive(id, 4);
  for (const slug of new Set(preferences.genre_slugs)) weights.set(slug, (weights.get(slug) ?? 0) + 6);
  for (const id of new Set(feedback.filter((f) => f.feedback === "liked").map((f) => f.manga_id))) addPositive(id, 3);
  for (const row of library) {
    if (row.rating !== null && row.rating >= 4) addPositive(row.manga_id, row.rating === 5 ? 4 : 3);
    if (row.reading_status === "completed" || (row.total_chapters > 0 && row.completed_chapters >= row.total_chapters))
      addPositive(row.manga_id, 2);
  }
  const known = new Set([...favorites, ...read, ...preferences.reference_manga_ids, ...library.map((row) => row.manga_id), ...feedback.map((f) => f.manga_id)]);
  const topGenres = [...weights].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3)
    .map(([slug]) => ({ slug, name: names.get(slug) ?? slug }));
  return { weights, recent, known, rejected, disliked, topGenres };
}

export type Taste = ReturnType<typeof buildTaste>;
export function rankRecommendations(catalog: readonly Manga[], available: ReadonlySet<string>, taste: Taste, preferences: Preferences): Candidate[] {
  const selected = new Set(preferences.genre_slugs);
  return catalog.filter((m) => available.has(m.id) && !!m.slug && !!m.title && !taste.known.has(m.id))
    .map((m): Candidate => {
      const genres = m.genres ?? [];
      const matching = genres.filter((g) => taste.weights.has(g.slug))
        .sort((a, b) => (taste.weights.get(b.slug) ?? 0) - (taste.weights.get(a.slug) ?? 0));
      const weighted = matching.reduce((sum, g) => sum + (taste.weights.get(g.slug) ?? 0), 0) / Math.sqrt(Math.max(1, genres.length));
      const selectedCount = new Set(genres.filter((g) => selected.has(g.slug)).map((g) => g.slug)).size;
      const reasons = matching.length ? ["Combina com " + matching.slice(0, 3).map((g) => g.name).join(", ")] : ["Uma história disponível para ampliar seu repertório"];
      const closest = matching.find(g => taste.recent.has(g.slug));
      if (closest) reasons[0] = "Porque você leu " + taste.recent.get(closest.slug) + " · " + closest.name;
      if (selectedCount) reasons.push("Inclui gêneros que você escolheu");
      return { manga: m, score: weighted + (selectedCount ? 3 : 0) + (m.featured ? 0.5 : 0) + (m.status === "ongoing" ? 0.25 : 0),
        reasons, compatibility: selected.size ? Math.round(100 * selectedCount / selected.size) : null };
    }).sort((a, b) => b.score - a.score || b.manga.updated_at.localeCompare(a.manga.updated_at) || a.manga.id.localeCompare(b.manga.id));
}

/** Fewer views than the rest of the available pool, not a quality rating. */
export function hiddenDiscoveries(candidates: readonly Candidate[], excluded: ReadonlySet<string>, limit = 4) {
  return candidates.filter(({ manga }) => !excluded.has(manga.id)).sort((a, b) => a.manga.views - b.manga.views || b.score - a.score || a.manga.id.localeCompare(b.manga.id)).slice(0, limit);
}

export function makeResumeItems(catalog: readonly Manga[], library: readonly LibraryWork[], available?: ReadonlySet<string>) {
  const byId = new Map(catalog.map((m) => [m.id, m]));
  return library.flatMap((row) => {
    const manga = byId.get(row.manga_id);
    if (!manga || (available && !available.has(manga.id)) || ["paused", "dropped", "completed"].includes(row.reading_status ?? "")) return [];
    if (!row.last_read_at && !row.completed_chapters) return [];
    if (!row.total_chapters || row.completed_chapters >= row.total_chapters) return [];
    const partial = row.last_chapter_number !== null && row.last_progress !== null && row.last_progress < 100;
    return [{ manga, row, partial }];
  }).sort((a, b) => (b.row.last_read_at ?? "").localeCompare(a.row.last_read_at ?? "") || a.manga.id.localeCompare(b.manga.id));
}

export function matchingGenres(manga: Manga, taste: Taste): Genre[] {
  return (manga.genres ?? []).filter((g) => taste.weights.has(g.slug));
}
