import { sharedRows } from "@/lib/cache/client";
import { snapshot, recoverRead } from "@/lib/optimized-reads";
import { useMemo } from "react";
import type { Overview } from "@/lib/home-v3";
import { useQueryClient, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Feedback, Preferences } from "@/lib/recommendations";

/** Only metadata: one published chapter with at least one page per visible work. */
export async function fetchReadableWorkIds(signal?: AbortSignal): Promise<Set<string>> {
  const cached = await sharedRows<string>({ kind: "readable" }, signal);
  if (cached) return new Set(cached);
  const ids = new Set<string>();
  const now = new Date().toISOString();
  const size = 100;
  for (let start = 0; ; start += size) {
    const query = supabase.from("manga")
      .select("id, chapters!inner(id, chapter_pages!inner(id))")
      .eq("published", true).is("deleted_at", null)
      .eq("chapters.status", "published").is("chapters.deleted_at", null)
      .lte("chapters.published_at", now)
      .limit(1, { referencedTable: "chapters" })
      .limit(1, { referencedTable: "chapters.chapter_pages" })
      .order("id").range(start, start + size - 1);
    const { data, error } = await (signal ? query.abortSignal(signal) : query);
    if (error) throw error;
    for (const row of data ?? []) ids.add(row.id);
    if (!data || data.length < size) return ids;
  }
}

export async function fetchRecommendationPreferences(userId: string): Promise<Preferences> {
  const { data, error } = await supabase.from("recommendation_preferences")
    .select("genre_slugs, reference_manga_ids").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return { genre_slugs: data?.genre_slugs ?? [], reference_manga_ids: data?.reference_manga_ids ?? [] };
}

export async function fetchRecommendationFeedback(userId: string): Promise<Feedback[]> {
  const rows: Feedback[] = [];
  const size = 100;
  for (let start = 0; ; start += size) {
    const { data, error } = await supabase.from("recommendation_feedback")
      .select("manga_id, feedback, reason, created_at").eq("user_id", userId)
      .order("created_at", { ascending: false }).order("manga_id")
      .range(start, start + size - 1);
    if (error) throw error;
    for (const row of data ?? []) {
      if (row.feedback === "liked" || row.feedback === "dismissed") rows.push({ ...row, feedback: row.feedback });
    }
    if (!data || data.length < size) return rows;
  }
}

export function useRecommendationSignals(userId?: string, overview?: UseQueryResult<Overview, unknown>) {
  // home_overview already excludes scheduled, empty and hidden chapters.
  const client = useQueryClient();
  const works = overview?.data?.works;
  const readable = useMemo(() => works && new Set(Object.keys(works)), [works]);
  const fallback = useQuery({
    queryKey: ["recommendation-published-chapters", userId],
    enabled: !!userId && (!overview || (overview.isError && !works)),
    queryFn: ({ signal }) => {
      const cached = client.getQueryState<Overview>(["home-overview", userId]);
      if (cached?.data?.works && !cached.isInvalidated && Date.now() - cached.dataUpdatedAt < 60000)
        return new Set(Object.keys(cached.data.works));
      return snapshot(fetchReadableWorkIds, signal);
    },
    ...recoverRead, staleTime: 60_000,
  });
  const publishedChapters = overview && (!overview.isError || works) ? {
    data: readable,
    isPending: overview.isPending,
    isSuccess: !!works,
    isError: !works && overview.isError,
    refetch: overview.refetch,
  } : fallback;
  const preferences = useQuery({
    queryKey: ["recommendation-preferences", userId],
    enabled: !!userId, queryFn: () => fetchRecommendationPreferences(userId!), staleTime: 30_000,
  });
  const feedback = useQuery({
    queryKey: ["recommendation-feedback", userId],
    enabled: !!userId, queryFn: () => fetchRecommendationFeedback(userId!), staleTime: 30_000,
  });
  return { publishedChapters, preferences, feedback };
}
