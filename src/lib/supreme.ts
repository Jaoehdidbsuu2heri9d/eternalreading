import type { CosmeticRow } from "./cosmetics";

export const films = ["ronin", "jade", "chrono", "kitsune", "astral", "ignis"] as const;
export const domains = ["volta", "corvus", "lyra", "tora"] as const;
export type Domain = (typeof domains)[number];
export type Film = (typeof films)[number] | Domain;
export function isDomain(kind?: string): kind is Domain {
  return domains.some((domain) => domain === kind);
}
export function isFilm(kind?: string): kind is Film {
  return isDomain(kind) || films.some((film) => film === kind);
}
const houses = ["sol", "lua", "nox", ...films, ...domains] as const;
export type House = (typeof houses)[number];
export const supremeSlots = ["title", "frame", "border", "banner", "effect"] as const;

const domainSlots = [...supremeSlots, "badge", "background", "theme"] as const;
type Slot = (typeof domainSlots)[number];

export function domainFor(slug: string | null | undefined, slot: Slot) {
  return domains.find((domain) => slug === "supreme-" + domain + "-" + slot);
}

export function fullDomain(outfit?: Record<string, { slug?: string | null | undefined }>) {
  const domain = domainFor(outfit?.["theme"]?.slug, "theme");
  return domain && domainSlots.every((slot) => domainFor(outfit?.[slot]?.slug, slot) === domain)
    ? domain
    : undefined;
}

export function packSlots(title: CosmeticRow) {
  return domainFor(title.slug, "title") ? domainSlots : supremeSlots;
}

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
  if (domainFor(item.slug, "title")) return "domain";
  return isFilm(houseFor(item.slug, "title")) ? "transcendent" : "supreme";
}
export function packLabel(item: CosmeticRow) {
  if (packCategory(item) === "domain") return "Domínio";
  return packCategory(item) === "transcendent" ? "Conjunto transcendente" : "Conjunto supremo";
}

export function completePack(title: CosmeticRow, pieces: CosmeticRow[]) {
  const house = houseFor(title.slug, "title");
  if (!house || title.collection_slug !== "supreme-" + house) return;
  const slots = packSlots(title);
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
    outfit.length === slots.length &&
    slots.every((slot) =>
      outfit.some((p) => p.kind === slot && p.slug === title.collection_slug + "-" + slot),
    )
  )
    return outfit;
  return undefined;
}
