import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { usePerformance } from "./PerformanceProvider";
import { useVisibleAnim } from "@/lib/cosmetics";
import "./hunters.css";

import { weapons, crowns, secondClasses, legacies, type Weapon, type Path2 } from "@/lib/hunters";
type Mark = {
  weapon: Weapon | "";
  stage: number;
  stars: number;
  second: Path2 | "";
  titles: (keyof typeof crowns)[];
  champion: boolean;
};
const Marks = createContext<Record<string, Mark>>({});
export function HunterMarks({ users, children }: { users: string[]; children: ReactNode }) {
  const query = useQuery({
    queryKey: ["hunter-marks", users],
    enabled: !!users.length,
    staleTime: 60000,
    retry: false,
    queryFn: async () => {
      const result: Record<string, Mark> = {};
      for (let i = 0; i < users.length; i += 200) {
        const { data, error } = await (supabase as SupabaseClient).rpc("hunter_marks", {
          p_users: users.slice(i, i + 200),
        });
        if (error) throw error;
        Object.assign(result, data);
      }
      return result;
    },
  });
  return <Marks.Provider value={query.data ?? {}}>{children}</Marks.Provider>;
}
export function HunterWeapon({ weapon, stage }: { weapon: Weapon; stage: number }) {
  const path = {
    blade: "M0 3L11 21 6 72 0 80 -6 72 -11 21Z",
    daggers: "M0 20L12 42 5 71 0 80 -5 71 -12 42Z",
    katana: "M14 2Q-1 29 4 77H-4Q-8 24 14 2Z",
    scythe: "M-4 16Q25 5 30 52Q18 27 4 31L3 76H-3Z",
    lance: "M0 1L13 39 4 31 2 79H-2L-4 31 -13 39Z",
    book: "M0 35Q-13 25 -28 29V73Q-14 70 0 79Q14 70 28 73V29Q13 25 0 35Z",
  }[weapon];
  return (
    <svg
      viewBox="-42 0 84 110"
      aria-hidden="true"
      style={{ color: weapons[weapon][1] }}
      fill="currentColor"
      strokeLinejoin="round"
    >
      {stage >= 2 && (
        <path d="M-6 75L-33 47 -25 71 -37 65 -16 85ZM6 75L33 47 25 71 37 65 16 85Z" opacity=".65" />
      )}
      {stage >= 3 && (
        <circle
          cy="51"
          r="38"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="24 4 2 4"
          fill="none"
        />
      )}
      {(weapon === "daggers" ? [-1, 1] : [0]).map((i) => (
        <g key={i} transform={`rotate(${i * 23} 0 61)`}>
          <path d={path} stroke="#fff" strokeWidth="1.6" />
          {weapon === "book" ? (
            <g fill="none" stroke="#281744" strokeWidth="1.6">
              <path d="M-25 33Q-11 31 0 38Q11 31 25 33V69Q9 68 0 75Q-9 68-25 69ZM0 36V75M-20 57L-5 60M-20 61L-5 64M5 46L19 43M5 50L20 47M5 54L18 51" />
              <path d="M-14 38L-8 47 -14 54 -20 47Z" fill="#f2cf8c" />
            </g>
          ) : (
            <>
              <path d="M0 36L3 60 0 76 -3 60Z" fill="#271638" />
              <path d="M-3 51L0 57 3 51 0 62Z" fill="#ffefb5" />
              {weapon === "blade" && <path d="M0 4L9 21 4 67 0 40Z" fill="#44266e" opacity=".65" />}
              {weapon === "scythe" && <path d="M1 20Q21 13 28 42Q17 22 1 27Z" fill="#4c2255" />}
            </>
          )}
          {weapon !== "book" && (
            <>
              <path d="M-3 79H3V103H-3Z" fill="#e6c893" />
              <path d="M-3 91L3 88M-3 95L3 92M-3 99L3 96" stroke="#5b2e2b" strokeWidth="2" />
              <path d="M0 99L5 104 0 109 -5 104Z" stroke="#fff4b8" />
              <path d="M-20 71L0 78 20 71 15 82 0 87 -15 82Z" stroke="#fff5cd" />
            </>
          )}
          <path d="M0 72L6 80 0 88 -6 80Z" fill="#261333" stroke="white" />
        </g>
      ))}
    </svg>
  );
}
export function HunterIdentity({ id, portrait = false }: { id: string; portrait?: boolean }) {
  const mark = useContext(Marks)[id];
  const { protectedMode, frameMotion, ready } = usePerformance();
  const { ref, pausedClass } = useVisibleAnim<HTMLSpanElement>(false);
  if (!mark || (portrait && !mark.weapon && !mark.stars)) return null;
  const moving = ready && !protectedMode && frameMotion !== "off" && !pausedClass;
  const weapon = mark.weapon && <HunterWeapon weapon={mark.weapon} stage={mark.stage} />;
  if (portrait)
    return (
      <span
        ref={ref}
        aria-hidden
        className="hunter-portrait"
        data-moving={moving}
        data-stars={mark.stars || undefined}
      >
        {weapon}
      </span>
    );
  return (
    <span ref={ref} className="hunter-mark" data-moving={moving}>
      {weapon && (
        <span className="hunter-mini" title={mark.weapon ? weapons[mark.weapon][0] : ""}>
          {weapon}
        </span>
      )}
      {mark.champion && <span title="Guilda campeã da semana">🛡️ Campeão</span>}
      {mark.second && <span>{secondClasses[mark.second]}</span>}
      {!!mark.stars && (
        <span>
          {"★".repeat(mark.stars)} {legacies[mark.stars]}
        </span>
      )}
      {mark.titles.map((t) => (
        <span className="hunter-crown" key={t}>
          ♛ {crowns[t][0]}
        </span>
      ))}
    </span>
  );
}
