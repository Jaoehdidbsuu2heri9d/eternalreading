import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requirePremiumEntitlement } from "@/lib/premium/access.server";
import { currentReadingMonth, readingMonthSchema, shiftReadingMonth, summarizeReading, type ReadingWork, type ValidatedRead } from "@/lib/premium/reading-stats";

export async function loadPremiumReadingStats(db: SupabaseClient<Database>, userId: string, month: string) {
  readingMonthSchema.parse(month);
  if (month < "2020-01" || month > currentReadingMonth()) throw new Error("Escolha um mês entre janeiro de 2020 e o mês atual.");
  await requirePremiumEntitlement(db);
  const reads: ValidatedRead[] = [];
  const pageSize = 500;
  // Stable pagination avoids truncating prolific readers at PostgREST's default limit.
  // Both the owner filter and the authenticated client's RLS remain in force.
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db.from("chapter_reads").select("chapter_id, manga_id, read_on")
      .eq("user_id", userId).gte("read_on", `${shiftReadingMonth(month, -1)}-01`)
      .lt("read_on", `${shiftReadingMonth(month, 1)}-01`)
      .order("read_on").order("chapter_id").range(offset, offset + pageSize - 1);
    if (error) throw new Error("Não foi possível consultar suas leituras. Tente novamente.");
    reads.push(...(data ?? []));
    if ((data?.length ?? 0) < pageSize) break;
    if (offset >= 49_500) throw new Error("Este período tem muitas leituras para exibir agora. Tente novamente mais tarde.");
  }
  const ids = [...new Set(reads.filter(read => read.read_on.startsWith(month + "-")).map(read => read.manga_id))];
  const works: ReadingWork[] = [];
  for (let offset = 0; offset < ids.length; offset += 100) {
    const { data, error } = await db.from("manga").select("id, title, slug, manga_genres(genres(name))")
      .in("id", ids.slice(offset, offset + 100)).eq("published", true).is("deleted_at", null);
    if (error) throw new Error("Não foi possível carregar as obras da sua retrospectiva.");
    for (const work of data ?? []) {
      works.push({ id: work.id, title: work.title, slug: work.slug,
        genres: work.manga_genres.flatMap(row => row.genres?.name ? [row.genres.name] : []) });
    }
  }
  return summarizeReading(month, reads, works);
}
