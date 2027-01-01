import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { buildTaste, EMPTY_PREFERENCES, hiddenDiscoveries, historyMangaIds, makeResumeItems, rankRecommendations } from "../src/lib/recommendations";
import type { Manga } from "../src/lib/types";
import type { LibraryWork } from "../src/lib/library";

const manga = (id: string, genres: string[], views = 10): Manga => ({
  id, slug: id, title: id, alt_title: null, synopsis: "Obra", author: null, artist: null, cover_url: null, banner_url: null, status: "ongoing", type: "manhwa", featured: false, views, updated_at: "2026-12-12T12:00:00Z", genres: genres.map((slug) => ({ id: slug, slug, name: slug })),
});
const known = manga("known", ["fantasia"]);
const similar = manga("similar", ["fantasia"], 100);
const different = manga("different", ["romance"], 2);
const empty = manga("empty", ["fantasia"], 1);
const dropped = manga("dropped", ["fantasia"]);
const rejected = manga("rejected", ["fantasia"]);
const catalog = [known, similar, different, empty, dropped, rejected];
const row = (id: string, overrides: Partial<LibraryWork> = {}): LibraryWork => ({
  manga_id: id, total_chapters: 10, completed_chapters: 2, favorite: false, last_read_at: "2026-12-12T12:00:00Z", last_progress: 42, last_chapter_number: 3, reading_status: null, rating: null, ...overrides,
});

test("learns real tastes and never recommends known, empty or dismissed works", () => {
  const taste = buildTaste({ catalog, favoriteIds: ["known"], historyIds: [], preferences: EMPTY_PREFERENCES,
    feedback: [{ manga_id: "rejected", feedback: "dismissed", reason: "genre", created_at: "2025-01-01" }], library: [row("dropped", { reading_status: "dropped" })] });
  const results = rankRecommendations(catalog, new Set(["known", "similar", "different", "dropped", "rejected"]), taste, EMPTY_PREFERENCES);
  expect(results.map((item) => item.manga.id)).toEqual(["similar", "different"]);
  expect(results[0]!.reasons[0]).toContain("fantasia");
  expect(results[0]!.compatibility).toBeNull();
});
test("explicit preferences, positive ratings and feedback are shared, not invented compatibility", () => {
  const pref = { genre_slugs: ["fantasia", "romance"], reference_manga_ids: [] };
  const taste = buildTaste({ catalog, favoriteIds: [], historyIds: [], preferences: pref, feedback: [], library: [row("known", { rating: 5 })] });
  const result = rankRecommendations(catalog, new Set(["similar", "different"]), taste, pref);
  expect(taste.weights.get("fantasia")).toBeGreaterThan(taste.weights.get("romance")!);
  expect(result[0]!.manga.id).toBe("similar");
  expect(result[0]!.compatibility).toBe(50);
  expect(hiddenDiscoveries(result, new Set(["similar"])).map((item) => item.manga.id)).toEqual(["different"]);
});
test("resume respects validated progress and paused, dropped and completed shelves", () => {
  const rows = [row("known"), row("similar", { reading_status: "paused" }), row("different", { completed_chapters: 10 }), row("empty", { total_chapters: 0 }), row("dropped", { reading_status: "dropped" })];
  expect(makeResumeItems(catalog, rows).map((item) => item.manga.id)).toEqual(["known"]);
  expect(makeResumeItems(catalog, rows)[0]!.partial).toBe(true);
  expect(makeResumeItems(catalog, [row("known", { last_progress: 100 })])[0]!.partial).toBe(false);
  expect(historyMangaIds([{ manga: { id: "known" } }, { manga: null }, { manga: { id: "known" } }])).toEqual(["known"]);
});
test("home and surprise reuse the same preferences, availability and ranking without database writes", () => {
  const home = readFileSync("src/routes/_authenticated/inicio.tsx", "utf8");
  const surprise = readFileSync("src/routes/_authenticated/me-surpreenda.tsx", "utf8");
  const api = readFileSync("src/lib/recommendation-api.ts", "utf8");
  for (const page of [home, surprise]) {
    expect(page).toContain("useRecommendationSignals(user?.id");
    expect(page).toContain("rankRecommendations(");
  }
  expect(home).toContain("useRecommendationSignals(user?.id, tools.overviewQuery)");
  expect(api).toContain("new Set(Object.keys(works))");
  expect(api).toContain("(!overview || (overview.isError && !works))");
  expect(api).toContain('sharedRows<string>({ kind: "readable" }, signal)');
  expect(api).toContain("return new Set(Object.keys(cached.data.works))");
  expect(api).toContain("chapters!inner(id, chapter_pages!inner(id))");
  expect(api).toContain('.lte("chapters.published_at", now)');
  expect(api).toContain('.eq("user_id", userId)');
  expect(api).not.toMatch(/\.insert\(|\.upsert\(|\.update\(|\.delete\(/);
  expect(home).toContain("DragonSequenceWidget compact");
  const lite = readFileSync("src/lib/home-lite.ts", "utf8");
  expect(home).toContain("enabled: readyForNews");
  expect(lite).toContain("home_following_v5");
  expect(lite).toContain("fetchRadar(month, null, true, false, 0, request)");
  expect(home).toContain("leituras validadas em 7 dias");
  expect(home).toContain("makeResumeItems");
});

test("a home prioriza leitura e reúne lançamentos, descoberta e jornada sem duplicar sistemas", () => {
  const screen = readFileSync("src/components/home/HomeScreen.tsx", "utf8");
  const route = readFileSync("src/routes/_authenticated/inicio.tsx", "utf8");
  const sections = ["spotlight", "resume", "updates", "trending", "discover", "journey"];
  for (let i = 1; i < sections.length; i++) expect(screen.indexOf('data-home-section="' + sections[i] + '"')).toBeGreaterThan(screen.indexOf('data-home-section="' + sections[i-1] + '"'));
  expect(screen).toContain("fetchPriority=\"high\"");
  expect(screen).toContain('loading="lazy"');
  expect(screen).toContain('aria-pressed={value === option.key}');
  expect(route).toContain("<FactionHomeCard userId={user?.id}");
  expect(route).toContain("<DragonSequenceWidget compact />");
  expect(route).toContain("<InstallAppCard />");
  expect(route).not.toMatch(/\.insert\(|\.upsert\(|\.update\(|\.delete\(/);
});

test("discovery preserves the three real selections without fixed empty slots or tab switching", () => {
  const screen = readFileSync("src/components/home/HomeScreen.tsx", "utf8");
  expect(screen).toContain("data-recommendation-count={count}");
  expect(screen).toContain("recommendations={p.recommendations}");
  expect(screen).toContain("planned={p.planned}");
  expect(screen).toContain("discoveries={p.discoveries}");
  expect(screen).not.toContain("setDiscoveryTab");
  expect(screen).toContain('state === "ready" && !items.length');
  expect(screen).toContain("Sua lista para depois");
  expect(screen).toContain("Joias escondidas");
});

test("ranking reel preserves order and respects visibility and device preferences", () => {
  const reel = readFileSync("src/components/home/TrendingCarousel.tsx", "utf8");
  const screen = readFileSync("src/components/home/HomeScreen.tsx", "utf8");
  expect(screen).toContain("<TrendingCarousel items={p.trends.items}");
  expect(reel).toContain("animationDuration: count * SLIDE_MS");
  expect(reel).toContain("items[(index + 1)");
  expect(reel).toContain("window.clearTimeout(timer)");
  expect(reel).toContain('useNearViewport<HTMLDivElement>("0px", false)');
  expect(reel).toContain("!focused && !hidden && near");
  expect(reel).toContain('playback === "playing" || (playback === "auto" && !reducedMotion)');
  expect(reel).toContain('e.target.matches(":focus-visible")');
  expect(reel).toContain("ready && count > 1 && playbackEnabled");
  expect(reel).toContain('const rolling = ready && count > 1 && !reducedMotion');
  expect(reel).toContain("count > 1");
  expect(reel).not.toContain(".sort(");
  expect(reel).not.toContain("supabase");
});

test("ranking uses full-bleed cover art, readable scrim and no decorative extra requests", () => {
  const reel = readFileSync("src/components/home/TrendingCarousel.tsx", "utf8");
  const css = readFileSync("src/styles.css", "utf8");
  expect(reel).toContain("<TrendArtwork");
  expect(reel).toContain("manga.cover_url || manga.banner_url");
  expect(reel).toContain('aria-hidden="true"');
  expect(css).toContain(".eternal-trending-artwork, .eternal-trending-scrim");
  expect(css).toContain("object-fit: cover");
  expect(css).toContain(".eternal-trending-strip > .eternal-trending-slide");
  expect(css).toContain('.eternal-trending-segment[data-active="true"] .eternal-trending-segment-fill');
});

test("recent taste explains the suggestion but ignores discarded and poorly rated works", () => {
  const romance = manga("anterior", ["romance"]);
  const taste = buildTaste({
    catalog: [...catalog, romance],
    favoriteIds: [], historyIds: ["known", "anterior", "dropped", "rejected"],
    preferences: EMPTY_PREFERENCES,
    feedback: [{ manga_id: "rejected", feedback: "dismissed", reason: "genre", created_at: "2026-01-01" }],
    library: [row("dropped", { rating: 1, completed_chapters: 10 })],
  });
  const results = rankRecommendations(catalog, new Set(["similar", "different"]), taste, EMPTY_PREFERENCES);
  expect(results[0]!.manga.id).toBe("similar");
  expect(results[0]!.reasons[0]).toBe("Porque você leu known · fantasia");
  expect(taste.weights.get("fantasia")).toBe(5);
});
