/** Small deterministic helpers shared by code-drawn cosmetics and their previews. */
export function finiteArtNumber(value: number | null | undefined, fallback: number, min: number, max: number) {
  return Math.min(max, Math.max(min, typeof value === "number" && Number.isFinite(value) ? value : fallback));
}

export function cosmeticPalette(preview: string | null | undefined, fallback = "#a995d5") {
  const input = preview?.trim() ?? "";
  const acceptable = /^#[\da-f]{3,8}$/i.test(input) || /^(?:linear|radial|conic)-gradient\(/i.test(input);
  // Only literal color tokens enter SVG paints. Never interpolate URL/var/expression values.
  const tokens = acceptable && !/url\s*\(|var\s*\(/i.test(input)
    ? input.match(/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\da-z])/gi) ?? []
    : [];
  const colors = [...new Set(tokens.map((color) => color.toLowerCase()))].slice(0, 5);
  const base = colors[Math.floor(colors.length / 2)] ?? fallback;
  const secondary = colors.at(-1) ?? base;
  return {
    base,
    secondary,
    stops: colors.length > 1 ? colors : [base, base],
    light: `color-mix(in srgb, ${secondary} 34%, #fff9ef)`,
    dark: `color-mix(in srgb, ${colors[0] ?? base} 48%, #10101b)`,
  };
}

export function cosmeticGeometry(avatarSize: number) {
  const size = finiteArtNumber(avatarSize, 56, 12, 1024);
  const compact = size < 48;
  const pad = size * (compact ? .125 : .2);
  const outer = size + pad * 2;
  const portraitRadius = size / outer * 50;
  return { size, compact, pad, outer, portraitRadius, rimRadius: portraitRadius + 1.2 };
}

export function cosmeticMotion(animation: string | null | undefined, fallback = "none") {
  const candidate = animation === undefined ? fallback : animation;
  return candidate && ["pulse", "spin", "shimmer", "glow", "drift"].includes(candidate) ? candidate : "none";
}
