import { DivineMark, DivineMarks } from "./divinity/Marks";
import { HunterMarks, HunterIdentity } from "./HunterIdentity";
import { createContext, useContext, type ReactNode, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { awakening, paths } from "@/lib/awakenings";
import { usePerformance } from "./PerformanceProvider";
import "./class-identity.css";

type Mark = { code: string; branch: string; mastery: number };
const Marks = createContext<Record<string, Mark>>({});
export function ClassIdentities({ ids, children, divine = false }: { ids: string[]; children: ReactNode; divine?:boolean }) {
  const users = [...new Set(ids)].sort();
  const query = useQuery({
    queryKey: ["class-badges", users],
    enabled: !!users.length,
    staleTime: 60000,
    retry: false,
    queryFn: async () => {
      const marks: Record<string, Mark> = {};
      for (let i = 0; i < users.length; i += 200) {
        const { data, error } = await supabase.rpc("class_badges", {
          p_users: users.slice(i, i + 200),
        });
        if (error) throw error;
        for (const item of data ?? []) marks[item.person] = item;
      }
      return marks;
    },
  });
  return (
    <Marks.Provider value={query.data ?? {}}>
      <HunterMarks users={users}>{divine ? <DivineMarks users={users}>{children}</DivineMarks> : children}</HunterMarks>
    </Marks.Provider>
  );
}

type IdentityProps = { id: string; place: "profile" | "comment" | "ranking" | "aura" };
export function ClassIdentity(props: IdentityProps) {
  return (
    <>
      {props.place !== "aura" && <HunterIdentity id={props.id} />}
      <AwakeningMark {...props} />
      {props.place !== "aura" && <DivineMark {...props} />}
    </>
  );
}

function AwakeningMark({ id, place }: IdentityProps) {
  const mark = useContext(Marks)[id];
  const { mode, reducedMotion, hidden } = usePerformance();
  const spec = awakening(mark?.code ?? "");
  if (!mark || !spec) return null;
  const style = {
    "--class-tone": spec.tone,
    "--class-accent": "hsl(" + paths.indexOf(spec) * 137.508 + " 95% 74%)",
    "--step": 12 + mark.mastery * 3 + "deg",
  } as CSSProperties;
  const motion = !hidden && !reducedMotion && mode === "full";
  if (place === "aura")
    return (
      <span aria-hidden className="class-orbit" style={style} data-moving={motion}>
        <spec.Icon size={21} />
      </span>
    );
  const title =
    spec.name +
    (mark.branch === "sage" ? " · Sábio" : mark.branch === "fortune" ? " · Caçador" : "");
  return (
    <span
      style={style}
      className="class-emblem"
      data-place={place}
      data-moving={motion}
      title={title}
    >
      <spec.Icon size={14} className="shrink-0" aria-hidden />
      <span className="truncate">{title}</span>
      {mark.mastery > 0 && (
        <span aria-label={mark.mastery === 2 ? "Mestre" : "Ascendente"}>
          {mark.mastery === 2 ? "◆◆" : "◆"}
        </span>
      )}
    </span>
  );
}
