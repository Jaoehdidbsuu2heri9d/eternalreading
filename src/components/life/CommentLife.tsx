import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { life, type Badge, crests, rings } from "./api";
import { useMotion, palette } from "./Visuals";
import type { Comment } from "@/lib/social";
const Context = createContext<{ map: Map<string, Badge>; voices: Set<string> } | null>(null);
export function CommentLife({ items, children }: { items: Comment[]; children: ReactNode }) {
  const comments = items.flatMap((c) => [c, ...(c.replies ?? [])]);
  const ids = comments.map((c) => c.id);
  const { data } = useQuery({
    queryKey: ["life-comments", ids],
    enabled: !!ids.length,
    retry: false,
    staleTime: 30000,
    queryFn: async () => {
      const result = { map: new Map<string, Badge>(), voices: new Set<string>() };
      for (let i = 0; i < ids.length; i += 150) {
        const d = await life<{ authors: Badge[]; voices: string[] }>("comments", {
          comments: ids.slice(i, i + 150),
          authors: [...new Set(comments.slice(i, i + 150).map((c) => c.user_id))],
        });
        d.authors.forEach((a) => result.map.set(a.id, a));
        d.voices.forEach((id) => result.voices.add(id));
      }
      return result;
    },
  });
  return <Context.Provider value={data ?? null}>{children}</Context.Provider>;
}
export function useCommentLife(c: Comment) {
  const ctx = useContext(Context),
    badge = ctx?.map.get(c.user_id),
    a = badge?.art;
  const bond = badge?.bonds.find((b) => ctx?.map.has(b.peer)),
    motion = useMotion();
  const tone = a
    ? palette(a)
    : bond
      ? ({
          "--a": ["#dcbaff", "#ffca50", "#80bdff", "#ff8474"][bond.ring],
          "--b": "#dba56f",
        } as React.CSSProperties)
      : undefined;
  return {
    voice: ctx?.voices.has(c.id),
    tone,
    frame: tone ? "life-frame self-start " + motion : "self-start",
    signature: a?.signature,
    gradient: a ? "life-name" : "",
    tag: (
      <>
        {badge?.house && (
          <small>
            {crests[badge.house.crest]} {badge.house.surname}
          </small>
        )}
        {bond && (
          <small className={"life-pair " + motion}>
            {bond.left ? "◐" : "◑"} {rings[bond.ring]} #{bond.serial} · @{bond.name}
          </small>
        )}
      </>
    ),
  };
}
