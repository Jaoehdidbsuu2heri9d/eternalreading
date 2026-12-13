import { expect, test } from "bun:test";
import { PREMIUM_THEMES, canUsePremiumVisual, hasCurrentVisualEntitlement, resolvePremiumAppearance } from "../src/lib/premium/presentation";

const current = {
  available: true,
  plan: "eternal_sunshine",
  validUntil: "2027-01-13T03:00:00.000Z",
  themeId: "sunshine",
  skinId: "eclipse",
};
const now = Date.parse("2026-12-13T15:00:00.000Z");

test("premium appearance is revoked at expiry and unavailable schema never enables it", () => {
  expect(resolvePremiumAppearance(current, now).theme?.id).toBe("sunshine");
  expect(resolvePremiumAppearance(current, Date.parse(current.validUntil))).toEqual({ theme: null, skin: null });
  expect(resolvePremiumAppearance({ ...current, available: false }, now)).toEqual({ theme: null, skin: null });
  expect(resolvePremiumAppearance({ ...current, plan: "free" }, now)).toEqual({ theme: null, skin: null });
  expect(resolvePremiumAppearance({ ...current, validUntil: "invalid" }, now)).toEqual({ theme: null, skin: null });
});

test("a downgrade preserves allowed preferences but suspends Sunshine-only ones", () => {
  expect(resolvePremiumAppearance({ ...current, plan: "eternal", themeId: "royal" }, now)).toMatchObject({ theme: { id: "royal" }, skin: null });
  expect(resolvePremiumAppearance({ ...current, plan: "eternal", skinId: "celestial" }, now)).toMatchObject({ theme: null, skin: { id: "celestial" } });
  expect(canUsePremiumVisual("unknown", "eternal")).toBe(false);
});

test("server-authorized manual access can be indefinite, and unknown presentation ids never become CSS values", () => {
  expect(hasCurrentVisualEntitlement(true, "eternal", null, now)).toBe(true);
  expect(resolvePremiumAppearance({ ...current, themeId: "url(https://example.com)", skinId: "not-a-skin" }, now)).toEqual({ theme: null, skin: null });
  expect(resolvePremiumAppearance({ ...current, themeId: null, skinId: null }, now)).toEqual({ theme: null, skin: null });
});

function luminance(hex: string) {
  const components = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((value) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return .2126 * components[0]! + .7152 * components[1]! + .0722 * components[2]!;
}
function contrast(first: string, second: string) {
  const one = luminance(first);
  const two = luminance(second);
  return (Math.max(one, two) + .05) / (Math.min(one, two) + .05);
}

test("every personal palette keeps readable primary buttons, secondary text, and focus color", () => {
  for (const theme of PREMIUM_THEMES) {
    expect(contrast(theme.primary, "#15111c")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.accent, "#15111c")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#c3bdce", theme.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.primary, theme.background)).toBeGreaterThanOrEqual(4.5);
  }
});
