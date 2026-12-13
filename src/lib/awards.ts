import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { eternalSupabase as supabase } from "@/lib/eternal-database";
import { signMediaUrls } from "@/lib/api";

const edition = z.string().regex(/^\d{4}-\d{2}-01$/);
const count = z.number().int().nonnegative();
const work = z.object({ title: z.string(), slug: z.string() });
const score = z.object({
  work_id: z.string().uuid(),
  readers: count,
  staff: count,
  points: count,
  place: count.positive(),
});
const snapshot = z.object({
  edition,
  closes_at: z.string(),
  team: z.boolean(),
  votes: count,
  mine: work.extend({ id: z.string().uuid(), team: z.boolean() }).nullable(),
  work: score.nullable(),
  leaders: z.array(score.merge(work).extend({ cover_url: z.string().nullable() })),
  history: z.array(score.merge(work).extend({ edition })),
});
export type AwardBoard = z.infer<typeof snapshot>;
export const medals = ["Ouro", "Prata", "Bronze"] as const;
export function awardMonth(month: string) {
  return new Date(month + "T12:00:00Z").toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
}
export function awardEnd(instant: string) {
  return new Date(Date.parse(instant) - 1).toLocaleString("pt-BR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}
export const points = (n: number) => (n === 1 ? "1 ponto" : n.toLocaleString("pt-BR") + " pontos");
export const awardsKey = (uid: string | undefined) => ["eternal-awards", uid] as const;

export function useAwards(uid: string | undefined, workId?: string) {
  return useQuery({
    queryKey: [...awardsKey(uid), workId ?? "board"],
    enabled: !!uid,
    staleTime: 30_000,
    retry: 1,
    refetchInterval: (query) => {
      const end = query.state.data?.closes_at;
      if (!end) return false;
      const delta = Date.parse(end) - Date.now();
      return delta > 0 ? Math.min(delta + 1000, 120_000) : 60_000;
    },
    queryFn: async (): Promise<AwardBoard | null> => {
      const { data, error } = await supabase.rpc(
        "eternal_awards",
        workId ? { p_work: workId } : {},
      );
      if (error?.code === "PGRST202" || error?.code === "42883") return null;
      if (error) throw error;
      if (data == null) return null;
      return snapshot.parse(data);
    },
  });
}

// Only the dedicated ranking displays covers. Do not block voting if artwork is unavailable.
export function useAwardCovers(uid: string | undefined, board: AwardBoard | null | undefined) {
  const sources = board?.leaders.map((w) => w.cover_url) ?? [];
  return useQuery({
    queryKey: ["award-covers", uid, sources],
    enabled: !!uid && sources.length > 0,
    queryFn: () => signMediaUrls(sources),
    staleTime: 240_000,
    retry: 1,
  });
}
export async function nominate(workId: string, month: string) {
  const { error } = await supabase.rpc("nominate_eternal_work", {
    p_work: workId,
    p_edition: month,
  });
  if (error) {
    if (error.message.includes("edition_closed"))
      throw new Error("O mês mudou. Confira a nova edição antes de votar.");
    if (error.message.includes("work_unavailable"))
      throw new Error("Esta obra não está disponível para indicação.");
    throw new Error(
      "Não foi possível confirmar a indicação. Confira sua escolha antes de tentar novamente.",
    );
  }
}
