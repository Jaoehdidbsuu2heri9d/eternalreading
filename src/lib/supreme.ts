import type { CosmeticRow } from "./cosmetics";

const houses = ["sol", "lua", "nox"] as const;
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
