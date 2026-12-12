-- reading_history stores the last chapter per user/work, not every completed chapter.
-- Count the existing server-validated chapter_reads ledger; do not award rewards again.
CREATE OR REPLACE FUNCTION public.reading_leaderboard(p_limit integer DEFAULT 50)
RETURNS TABLE(user_id uuid, username text, display_name text, avatar_path text, avatar_url text, level integer, xp integer, chapters_read bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT p.id, p.username, p.display_name, p.avatar_path, p.avatar_url, p.level, p.xp,
         COUNT(DISTINCT cr.chapter_id) AS chapters_read
    FROM public.chapter_reads cr
    JOIN public.profiles p ON p.id = cr.user_id
   WHERE (SELECT auth.uid()) IS NOT NULL
   GROUP BY p.id
   ORDER BY chapters_read DESC, p.xp DESC, p.id ASC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.reading_leaderboard(integer) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.reading_leaderboard(integer) TO authenticated;
