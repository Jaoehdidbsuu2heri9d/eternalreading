import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AuraEffect } from "../src/components/cosmetics/AuraEffect";
import { FrameArtwork } from "../src/components/cosmetics/FrameArtwork";
import { ProfileEffect } from "../src/components/cosmetics/ProfileEffect";
import { PerformanceProvider } from "../src/components/PerformanceProvider";
import {
  cosmeticGeometry,
  cosmeticMotion,
  cosmeticPalette,
  finiteArtNumber,
} from "../src/lib/cosmetic-art";
import { cosmeticText } from "../src/lib/cosmetics";

test("titles and badges show their name for color artwork and preserve literal labels", () => {
  expect(cosmeticText({ preview: "#fcd34d", name: "Luz do Amanhecer" })).toBe("Luz do Amanhecer");
  expect(cosmeticText({ preview: "linear-gradient(90deg,#abc,#fff)", name: "Aurora" })).toBe(
    "Aurora",
  );
  expect(cosmeticText({ preview: "#1 leitor", name: "Título" })).toBe("#1 leitor");
  expect(cosmeticText({ preview: "Monarca Eterno", name: "Título" })).toBe("Monarca Eterno");
  expect(cosmeticText(undefined)).toBe("");
});
import { PROFILE_EFFECT_STYLES, profileEffectStyle } from "../src/lib/profile-effects";

test("gradient palettes retain each authored color without accepting external paint sources", () => {
  const palette = cosmeticPalette("linear-gradient(135deg,#6d5c9f 0%,#c4b5fd 48%,#f1ddad 100%)");
  expect(palette.stops).toEqual(["#6d5c9f", "#c4b5fd", "#f1ddad"]);
  expect(palette.base).toBe("#c4b5fd");
  expect(cosmeticPalette("#ABC").stops).toEqual(["#abc", "#abc"]);
  for (const unsafe of [
    "url(https://example.com/image.svg#paint)",
    "linear-gradient(#fff,url(https://example.com/x))",
    "linear-gradient(var(--paint),#fff)",
    "#12345",
    "not-a-color",
  ]) {
    expect(cosmeticPalette(unsafe, "#aabbcc").stops).toEqual(["#aabbcc", "#aabbcc"]);
  }
});

test("avatar geometry stays centered, finite, and leaves a transparent portrait at every supported size", () => {
  for (const input of [
    12,
    24,
    32,
    40,
    48,
    56,
    96,
    1024,
    -8,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ]) {
    const result = cosmeticGeometry(input);
    expect(Number.isFinite(result.outer)).toBe(true);
    expect(result.size).toBeGreaterThanOrEqual(12);
    expect(result.size).toBeLessThanOrEqual(1024);
    expect(result.outer - result.pad * 2).toBeCloseTo(result.size);
    expect((result.portraitRadius / 100) * result.outer).toBeCloseTo(result.size / 2);
    expect(result.rimRadius).toBeGreaterThan(result.portraitRadius);
    expect(result.compact).toBe(result.size < 48);
  }
});

test("malformed effect values cannot produce NaN coordinates, uncontrolled sizes or invalid durations", () => {
  expect(finiteArtNumber(Number.NaN, 1, 0.3, 3)).toBe(1);
  expect(finiteArtNumber(Number.POSITIVE_INFINITY, 1, 0.3, 3)).toBe(1);
  expect(finiteArtNumber(undefined, 1, 0.3, 3)).toBe(1);
  expect(finiteArtNumber(-10, 1, 0.3, 3)).toBe(0.3);
  expect(finiteArtNumber(99, 1, 0.3, 3)).toBe(3);
});

test("explicit static preferences override legacy animated fallbacks", () => {
  expect(cosmeticMotion("none", "drift")).toBe("none");
  expect(cosmeticMotion(null, "drift")).toBe("none");
  expect(cosmeticMotion("unknown", "drift")).toBe("none");
  expect(cosmeticMotion(undefined, "drift")).toBe("drift");
  expect(cosmeticMotion("shimmer")).toBe("shimmer");
});

test("server artwork is deterministic and keeps SVG IDs isolated between avatars and profile effects", () => {
  const tree = createElement(
    PerformanceProvider,
    null,
    createElement(AuraEffect, {
      effect: { style: "lightning", size: Number.NaN, speed: Number.POSITIVE_INFINITY },
      color: "#c4b5fd",
      avatarSize: 96,
    }),
    createElement(AuraEffect, { effect: { style: "ice" }, color: "#b8e2ea", avatarSize: 32 }),
    createElement(FrameArtwork, { size: 96, slug: "galaxy-sovereign", animation: "none" }),
    createElement(FrameArtwork, { size: 96, slug: "midnight-cat", animation: "drift" }),
    ...PROFILE_EFFECT_STYLES.map((style) =>
      createElement(ProfileEffect, { key: style, effect: { style } }),
    ),
  );
  const first = renderToStaticMarkup(tree);
  expect(renderToStaticMarkup(tree)).toBe(first);
  expect(first).not.toMatch(/NaN|Infinity/);
  const ids = Array.from(first.matchAll(/\bid="([^"]+)"/g), (match) => match[1]);
  expect(ids.length).toBeGreaterThan(10);
  expect(new Set(ids).size).toBe(ids.length);
  expect(first).not.toContain('data-motion="active"');
  expect((first.match(/data-profile-effect=/g) ?? []).length).toBe(15);
  expect((first.match(/data-effect-static="true"/g) ?? []).length).toBe(15);
});

test("legacy profile effects remain renderable while unknown and prototype names fail closed", () => {
  expect(profileEffectStyle("magic")).toBe("aurora");
  expect(profileEffectStyle("butterflies")).toBe("butterflies");
  expect(profileEffectStyle("galaxy")).toBe("starfall");
  expect(profileEffectStyle("dark")).toBe("eclipse");
  expect(profileEffectStyle("fire")).toBe("embers");
  expect(profileEffectStyle("ice")).toBe("prism");
  expect(profileEffectStyle("sakura")).toBe("sakura");
  for (const value of [
    null,
    undefined,
    "",
    "unknown",
    "__proto__",
    "constructor",
    "toString",
    "url(https://example.com/x)",
  ]) {
    expect(profileEffectStyle(value)).toBeNull();
  }
});
