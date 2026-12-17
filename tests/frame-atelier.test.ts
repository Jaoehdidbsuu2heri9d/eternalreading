import { test, expect } from "bun:test";
import { stageFor, styleFor, setStatus, serial } from "../src/lib/frame-style";

test("evolution follows the selected validated chapter thresholds", () => {
  expect([0, 9, 10, 99, 100, 499, 500, 999, 1000, 2103].map(stageFor)).toEqual([
    0, 0, 1, 1, 2, 2, 3, 3, 4, 4,
  ]);
  expect(serial(4, 500)).toBe("Nº 004 / 500");
});
test("completing a collection requires one of each distinct kind from the same collection", () => {
  const set = {
    slug: "baile",
    name: "Baile",
    accent: "#ffaaff",
    kinds: ["frame", "banner", "effect"],
  };
  const frame = { kind: "frame", collection_slug: "baile" };
  const banner = { kind: "banner", collection_slug: "baile" };
  const other = { kind: "effect", collection_slug: "lua" };
  expect(setStatus([set], [frame, banner, frame, other])?.missing).toEqual(["effect"]);
  expect(
    setStatus([set], [frame, banner, { ...other, collection_slug: "baile" }])?.missing,
  ).toEqual([]);
  expect(setStatus([set], [other])).toBeUndefined();
});
test("invalid motion preferences and paint values do not reach the frame", () => {
  expect(styleFor({ color: "url(test)", speed: Infinity, intensity: -5 })).toEqual({
    speed: 1,
    intensity: 1,
    color: null,
  });
});
