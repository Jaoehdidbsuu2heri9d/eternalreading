import { useReign } from "../living/useReign";
import { roman } from "../creator/powers";
import { lazy, Suspense, createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { eternalSupabase } from "@/lib/eternal-database";
import { colors, stages, thrones, gods } from "./data";
import { Familiar } from "./Seal";

const Portrait = lazy(() => import("../creator/Portrait"));
type Mark = {
  creator?: boolean;
  wing?: number | null;
  stage: number;
  patron: number;
  pet: number;
  level: number;
  dark: boolean;
  path: number;
  seat: number | null;
  royal?: string | null;
  until?: string | null;
};
type Marks = Record<string, Mark>;
const Context = createContext<Marks>({});
export function DivineMarks({ users, children }: { users: string[]; children: ReactNode }) {
  const q = useQuery({
    queryKey: ["divine-marks", users],
    enabled: users.length > 0,
    staleTime: 60_000,
    retry: false,
    queryFn: async () => {
      const marks: Marks = {};
      for (let k = 0; k < users.length; k += 200) {
        const { data, error } = await eternalSupabase.rpc("divine_marks", {
          p_users: users.slice(k, k + 200),
        });
        if (error) throw error;
        if (data && typeof data === "object" && !Array.isArray(data)) Object.assign(marks, data);
      }
      return marks;
    },
  });
  return <Context.Provider value={q.data ?? {}}>{children}</Context.Provider>;
}
export function CreatorPortrait({ id, motion }: { id: string; motion: boolean }) {
  const m = useContext(Context)[id];
  if (!m?.creator && !m?.wing) return null;
  return (
    <Suspense fallback={null}>
      <Portrait key={id} motion={motion} wing={!m.creator} />
    </Suspense>
  );
}
export function DivineMark({
  id,
  place,
}: {
  id: string;
  place: "profile" | "ranking" | "aura" | "comment";
}) {
  const m = useContext(Context)[id];
  const { active } = useReign(m?.until);
  if (!m || place === "comment") return null;
  const legacy =
    m.royal && active && place !== "aura" ? (
      <span
        className="dv-mark rounded-full border px-2 py-0.5"
        style={{ color: m.royal === "Rei Demônio" ? "#ff839b" : "#ffdc92" }}
      >
        ♛ {m.royal}
      </span>
    ) : null;
  const title =
    place !== "aura" && (m.creator || m.wing) ? (
      <>
        <span className="dv-mark rounded-full border border-amber-300/50 bg-[#241334] px-2 py-1 text-amber-200">
          {m.creator ? "♛ Criador · EX" : "✧ Asa " + roman[m.wing! - 1] + " do Criador"}
        </span>
        {legacy}
      </>
    ) : (
      legacy
    );
  if (!m.stage && !m.pet && !m.patron && !m.dark) return title;
  const style = { color: m.dark ? "#ff759d" : colors[m.stage] };
  if (place === "aura")
    return (
      <span className="dv-aura" style={style}>
        {m.pet > 0 && <Familiar pet={m.pet} level={m.level} />}
      </span>
    );
  if (place === "ranking" && !m.seat) return title;
  return (
    <>
      {title}
      <span className="dv-mark" style={style}>
        ✦ {m.seat ? "Autoridade · " + thrones[m.seat] : stages[m.stage]}
        {place === "profile" && m.patron > 0 && " · " + gods[m.patron - 1]?.[0]}
        {m.dark && " · Corrompido"}
      </span>
    </>
  );
}
