import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { eventParticleCount, parsePerformancePreference, resolvePerformance } from "../src/lib/performance";

test("automatic mode preserves desktop and adapts to actual device signals", () => {
  const desktop = { mobile: false, saveData: false, reducedMotion: false };
  expect(resolvePerformance("auto", desktop)).toBe("full");
  expect(resolvePerformance("auto", { ...desktop, mobile: true })).toBe("balanced");
  expect(resolvePerformance("auto", { ...desktop, mobile: true, memory: 2 })).toBe("light");
  expect(resolvePerformance("auto", { ...desktop, saveData: true })).toBe("light");
  expect(resolvePerformance("full", { ...desktop, mobile: true, saveData: true })).toBe("full");
  expect(parsePerformancePreference("invalid")).toBe("auto");
  expect(eventParticleCount(3, "full", false)).toBe(24);
  expect(eventParticleCount(3, "balanced", false)).toBe(8);
  expect(eventParticleCount(3, "light", false)).toBe(3);
  expect(eventParticleCount(3, "full", true)).toBe(0);
});
test("reader keeps stable page wrappers and uses the same secured original media", () => {
  const page = readFileSync("src/components/ReaderImage.tsx", "utf8");
  const reader = readFileSync("src/routes/_authenticated/ler.$obra.$capitulo.tsx", "utf8");
  expect(page).toContain('useNearViewport<HTMLDivElement>(economy ? "100px 0px 280px" : light ? "520px 0px" : "1200px 0px", false, compactMemory)');
  expect(page).toContain("const mounted = !compactMemory || near || eager");
  expect(page).toContain("aspectRatio: ratio");
  expect(page).toContain('data-reader-loaded={status === "loaded"');
  expect(page).toContain("refreshPage(page.id)");
  expect(page).toContain("naturalWidth");
  expect(reader).toContain('mode !== "full"');
  expect(reader).toContain("record_chapter_read_with_rewards");
  expect(reader).toContain('["work-reading-history", user.id, manga.id]');
});
test("opening a work no longer signs the entire history; comments load near viewport", () => {
  const work = readFileSync("src/routes/_authenticated/obra.$slug.tsx", "utf8");
  const api = readFileSync("src/lib/api.ts", "utf8");
  const comments = readFileSync("src/components/social/Comments.tsx", "utf8");
  const chapters = readFileSync("src/components/ChapterList.tsx", "utf8");
  expect(work).toContain('media="(min-width: 640px)"');
  expect(work).toContain("fetchWorkReadingHistory(user!.id, m!.id)");
  expect(work).not.toContain("fetchHistory(");
  expect(api).toContain('.eq("user_id", userId).eq("manga_id", mangaId).maybeSingle()');
  expect(comments).toContain('mode === "full" || near || requested');
  expect(comments).toContain("Carregar comentários");
  expect(chapters).toContain("filtered.slice(0, limit)");
  expect(chapters).toContain("Mostrar mais capítulos");
});

test("decorative video lifecycle and shared observer avoid permanent work offscreen", () => {
  const video = readFileSync("src/components/cosmetics/BannerVideo.tsx", "utf8");
  const observers = readFileSync("src/hooks/use-near-viewport.ts", "utf8");
  const avatar = readFileSync("src/components/UserAvatar.tsx", "utf8");
  const preview = readFileSync("src/components/cosmetics/CosmeticPreview.tsx", "utf8");
  expect(video).toContain("near && !hidden && !reducedMotion");
  expect(video).toContain('video.removeAttribute("src"); video.load()');
  expect(observers).toContain("pools.get(margin)");
  expect(observers).toContain("pool.observer.disconnect()");
  const frame = readFileSync("src/components/cosmetics/FrameLayer.tsx", "utf8");
  const media = readFileSync("src/components/cosmetics/CosmeticImage.tsx", "utf8");
  expect(avatar).toContain("<FrameLayer");
  expect(preview).toContain("<FrameLayer");
  expect(frame).toContain("<FrameMedia");
  expect(media).toContain("<BannerVideo");
  expect(preview).toContain("<BannerVideo");
});
