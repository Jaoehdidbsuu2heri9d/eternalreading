import type { CosmeticRow } from "./cosmetics";

export const films = ["ronin", "jade", "chrono", "kitsune", "astral", "ignis"] as const;
export type Film = (typeof films)[number];
export function isFilm(kind?: string): kind is Film {
  return films.some((film) => film === kind);
}
const houses = ["sol", "lua", "nox", ...films] as const;
export type House = (typeof houses)[number];
export const supremeSlots = ["title", "frame", "border", "banner", "effect"] as const;

export function houseFor(slug: string | null | undefined, slot: (typeof supremeSlots)[number]) {
  return slug?.startsWith("supreme-")
    ? houses.find((h) => slug === "supreme-" + h + "-" + slot)
    : undefined;
}

export function supremeTitle(item: CosmeticRow) {
  return item.kind === "title" && !!houseFor(item.slug, "title");
}

export function packCategory(item: CosmeticRow) {
  if (!supremeTitle(item)) return;
  return isFilm(houseFor(item.slug, "title")) ? "transcendent" : "supreme";
}
export function packLabel(item: CosmeticRow) {
  return packCategory(item) === "transcendent" ? "Conjunto transcendente" : "Conjunto supremo";
}

export function completePack(title: CosmeticRow, pieces: CosmeticRow[]) {
  const house = houseFor(title.slug, "title");
  if (!house || title.collection_slug !== "supreme-" + house) return;
  const outfit = [
    title,
    ...pieces.filter(
      (p) =>
        p.collection_slug === title.collection_slug &&
        !p.in_shop &&
        p.active &&
        p.availability === "exclusive" &&
        p.coin_price === null,
    ),
  ];
  if (
    outfit.length === supremeSlots.length &&
    supremeSlots.every((slot) =>
      outfit.some((p) => p.kind === slot && houseFor(p.slug, slot) === house),
    )
  )
    return outfit;
  return undefined;
}
