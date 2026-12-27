import { SupremeInsignia } from "./SupremeArt";
import { useEquipped } from "@/lib/media";
import { useVisibleAnim } from "@/lib/cosmetics";
import { houseFor, type House } from "@/lib/supreme";
import { usePerformance } from "@/components/PerformanceProvider";
import "./supreme.css";

type Surface = "comment" | "rank";

// Observe the same cached inventory as UserAvatar. Replies use their own author.
export function EquippedTrace({ userId, surface }: { userId: string; surface: Surface }) {
  const { ref, near } = useVisibleAnim<HTMLSpanElement>(false);
  const { data } = useEquipped(near ? userId : undefined);
  const slot = surface === "comment" ? "border" : "title";
  const house = houseFor(data?.[slot]?.slug, slot);
  return (
    <>
      <span ref={ref} aria-hidden className="pointer-events-none absolute size-px" />
      {house && <SupremeTrace surface={surface} house={house} />}
    </>
  );
}

export function SupremeTrace({
  house,
  surface,
  paused = false,
}: {
  house: House;
  surface: Surface;
  paused?: boolean;
}) {
  const { mode, protectedMode, frameMotion, ready, reducedMotion } = usePerformance();
  const { ref, pausedClass } = useVisibleAnim<HTMLSpanElement>();
  return (
    <span
      aria-hidden="true"
      ref={ref}
      className={"supreme-trace " + pausedClass}
      data-surface={surface}
      data-house={house}
      data-compact={mode === "light"}
      data-running={ready && !protectedMode && !pausedClass && frameMotion !== "off" && !reducedMotion && !paused}
    >
      <span className="supreme-vista" />
      <SupremeInsignia house={house} />
      <i />
      <b />
      <b />
      <b />
    </span>
  );
}
