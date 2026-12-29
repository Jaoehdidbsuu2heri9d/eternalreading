import {motionSurface} from "@/hooks/use-near-viewport";
import { useQuery } from "@tanstack/react-query";
import { classes, honors, stages, rpg, type Hero } from "@/lib/rpg";
import type { CSSProperties } from "react";
import "./rpg.css";
export function RpgBadge({ hero }: { hero: Hero }) {
  const { Icon, tone, name } = classes[hero.role];
  return (
    <span
      ref={motionSurface} className="rpg-crest"
      data-skills={hero.skills.join(" ")}
      style={{ "--rune": tone } as CSSProperties}
    >
      <span>
        <Icon size={16 + hero.stage * 3} />
        {Array.from({ length: hero.stage }, (_, i) => (
          <i key={i}>◆</i>
        ))}
      </span>
      <span>
        {name} · {stages[hero.stage]}
        {hero.honor && <small>{honors[hero.honor]}</small>}
      </span>
    </span>
  );
}
export function RpgCrest({ id }: { id: string }) {
  const { data } = useQuery({
    queryKey: ["rpg-card", id],
    queryFn: () => rpg<Hero | null>("rpg_card", { p_user: id }),
    retry: false,
    staleTime: 60000,
  });
  return data?.role && classes[data.role] ? <RpgBadge hero={data} /> : null;
}
