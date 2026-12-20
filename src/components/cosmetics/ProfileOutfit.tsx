import { ChevronDown, Layers, Sparkles } from "lucide-react";
import type { EquippedItem } from "@/lib/media";
import { KIND_LABEL, RARITY_LABEL } from "@/lib/cosmetics";
import { cosmeticPalette } from "@/lib/cosmetic-art";

export function ProfileOutfit({
  equipped,
  customBanner,
}: {
  equipped: Record<string, EquippedItem> | undefined;
  customBanner: boolean;
}) {
  const pieces = Object.values(equipped ?? {})
    .filter((item) => !(customBanner && item.kind === "banner"))
    .map((item) => ({
      kind: item.kind,
      name: item.name,
      rarity: RARITY_LABEL[item.rarity],
      tone: cosmeticPalette(item.preview).base,
    }));
  if (customBanner)
    pieces.push({
      kind: "banner",
      name: "Banner personalizado",
      rarity: "",
      tone: "var(--reader-ink)",
    });
  if (!pieces.length) return null;
  return (
    <details className="reader-outfit group">
      <summary>
        <Layers size={16} aria-hidden />
        Visual equipado
        <span className="text-xs font-normal text-muted-foreground">
          {pieces.length} {pieces.length === 1 ? "peça" : "peças"}
        </span>
        <span className="ml-auto flex -space-x-1" aria-hidden>
          {pieces.slice(0, 5).map((piece) => (
            <span
              key={piece.kind}
              className="size-3.5 rounded-full border-2 border-card"
              style={{ backgroundColor: piece.tone }}
            />
          ))}
        </span>
        <ChevronDown size={16} className="group-open:rotate-180" aria-hidden />
      </summary>
      <ul>
        {pieces.map((piece) => (
          <li key={piece.kind}>
            <Sparkles size={16} style={{ color: piece.tone }} aria-hidden />
            <div>
              <p className="text-xs text-muted-foreground">
                {KIND_LABEL[piece.kind] ?? piece.kind}
                {piece.rarity && " · " + piece.rarity}
              </p>
              <p className="text-sm font-semibold">{piece.name}</p>
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
