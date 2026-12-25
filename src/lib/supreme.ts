import type { CosmeticRow } from "./cosmetics";

export const films = ["ronin", "jade", "chrono", "kitsune", "astral", "ignis"] as const;
export const domains = ["volta", "corvus", "lyra", "tora"] as const;
export const goldNames = { aureon: "Leão do Eclipse", seraphine: "Serafim da Alvorada" };
export type Gold = keyof typeof goldNames;
const goldHouses = Object.keys(goldNames) as Gold[];
export const ballHouses = ["rosal", "glacio", "fenix"] as const;
export function isBallHouse(kind?: string) {
  return kind === "jubileu" || ballHouses.some((h) => h === kind);
}
const allDomains = [...domains, ...goldHouses, "umbra", "jubileu", ...ballHouses] as const;
export type Domain = (typeof allDomains)[number];
export function isGold(kind?: string): kind is Gold {
  return goldHouses.some((house) => house === kind);
}
export function goldFor(slug?: string | null) {
  return goldHouses.find((house) => slug === "supreme-" + house + "-frame");
}
export type Film =
  (typeof films)[number] | Exclude<Domain, "jubileu" | (typeof ballHouses)[number]>;
export function isDomain(kind?: string): kind is Domain {
  return allDomains.some((domain) => domain === kind);
}
export function isFilm(kind?: string): kind is Film {
  return (!isBallHouse(kind) && isDomain(kind)) || films.some((film) => film === kind);
}
const houses = ["sol", "lua", "nox", ...films, ...allDomains] as const;
export type House = (typeof houses)[number];
export const supremeSlots = ["title", "frame", "border", "banner", "effect"] as const;

const domainSlots = [...supremeSlots, "badge", "background", "theme"] as const;
type Slot = (typeof domainSlots)[number];

export function domainFor(slug: string | null | undefined, slot: Slot) {
  return allDomains.find((domain) => slug === "supreme-" + domain + "-" + slot);
}

export function fullDomain(outfit?: Record<string, { slug?: string | null | undefined }>) {
  const domain = domainFor(outfit?.["theme"]?.slug, "theme");
  return domain && domainSlots.every((slot) => domainFor(outfit?.[slot]?.slug, slot) === domain)
    ? domain
    : undefined;
}

export function packSlots(offer: CosmeticRow) {
  return isDomain(packHouse(offer.slug)) ? domainSlots : supremeSlots;
}

export function houseFor(slug: string | null | undefined, slot: (typeof supremeSlots)[number]) {
  return slug?.startsWith("supreme-")
    ? houses.find((h) => slug === "supreme-" + h + "-" + slot)
    : undefined;
}

// The numbered frame carries the offer for EternalGold. Other sets sell the title.
export function packHouse(slug?: string | null) {
  const house = houseFor(slug, "title");
  return isBallHouse(house) || isGold(house) ? undefined : (house ?? goldFor(slug));
}

export function packOffer(item: CosmeticRow) {
  const house = packHouse(item.slug);
  return !!house && item.kind === (isGold(house) ? "frame" : "title");
}

export function packCategory(item: CosmeticRow) {
  if (!packOffer(item)) return;
  if (item.slug === "supreme-umbra-title") return "presence";
  if (goldFor(item.slug)) return "gold";
  if (domainFor(item.slug, "title")) return "domain";
  return isFilm(houseFor(item.slug, "title")) ? "transcendent" : "supreme";
}
export function packLabel(item: CosmeticRow) {
  if (packCategory(item) === "presence") return "Eternal Presence";
  if (packCategory(item) === "gold") return "EternalGold";
  if (packCategory(item) === "domain") return "Domínio";
  return packCategory(item) === "transcendent" ? "Conjunto transcendente" : "Conjunto supremo";
}

export function completePack(offer: CosmeticRow, pieces: CosmeticRow[]) {
  const house = packHouse(offer.slug);
  if (!house || offer.collection_slug !== "supreme-" + house) return;
  const slots = packSlots(offer);
  const outfit = [
    offer,
    ...pieces.filter(
      (p) =>
        p.collection_slug === offer.collection_slug &&
        !p.in_shop &&
        p.active &&
        p.availability === "exclusive" &&
        p.coin_price === null,
    ),
  ];
  if (
    outfit.length === slots.length &&
    slots.every((slot) =>
      outfit.some((p) => p.kind === slot && p.slug === offer.collection_slug + "-" + slot),
    )
  )
    return outfit;
  return undefined;
}
