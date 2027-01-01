CREATE OR REPLACE FUNCTION public.library_snapshot()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH me AS (SELECT auth.uid() AS uid),
  -- Reuse the reader's own rows for both the shelf and the resume strip.
  mine AS MATERIALIZED (
    SELECT manga_id,chapter_id FROM public.chapter_reads WHERE user_id=(SELECT uid FROM me)
  ),
  history AS MATERIALIZED (
    SELECT manga_id,chapter_id,read_at,progress FROM public.reading_history WHERE user_id=(SELECT uid FROM me)
  ),
  saved AS MATERIALIZED (
    SELECT manga_id FROM public.favorites WHERE user_id=(SELECT uid FROM me)
  ),
  entries AS MATERIALIZED (
    SELECT manga_id,reading_status,rating FROM public.library_entries WHERE user_id=(SELECT uid FROM me)
  ),
  owned_works AS (
    SELECT manga_id FROM saved UNION SELECT manga_id FROM history
    UNION SELECT manga_id FROM mine UNION SELECT manga_id FROM entries
    UNION SELECT manga_id FROM public.library_collection_items WHERE user_id=(SELECT uid FROM me)
  ),
  available_works AS MATERIALIZED (
    SELECT w.manga_id, f.manga_id IS NOT NULL AS favorite,
      h.read_at AS last_read_at,h.progress AS last_progress,
      c.id AS last_chapter_id,c.number AS last_chapter_number,
      e.reading_status,e.rating
    FROM owned_works w JOIN public.manga m ON m.id=w.manga_id
    LEFT JOIN saved f USING(manga_id)
    LEFT JOIN entries e USING(manga_id)
    LEFT JOIN history h USING(manga_id)
    LEFT JOIN LATERAL (
      SELECT id,number FROM public.chapters WHERE id=h.chapter_id AND manga_id=w.manga_id
        AND status='published' AND deleted_at IS NULL AND published_at<=now() LIMIT 1
    ) c ON true
    WHERE m.published AND m.deleted_at IS NULL
  ),
  stats AS (
    SELECT w.manga_id,count(*)::int AS total_chapters,count(r.chapter_id)::int AS completed_chapters,
      bool_or(c.id=w.last_chapter_id) AS can_resume,
      min(c.number) FILTER (WHERE c.number>w.last_chapter_number) AS next_chapter_number,
      count(*) FILTER (WHERE c.number>w.last_chapter_number AND c.published_at>w.last_read_at)::int AS fresh_chapters
    FROM available_works w JOIN public.chapters c ON c.manga_id=w.manga_id
    JOIN radar_private.page_counts pc ON pc.chapter_id=c.id
    LEFT JOIN mine r ON r.chapter_id=c.id
    WHERE c.status='published' AND c.deleted_at IS NULL AND c.published_at<=now()
    GROUP BY w.manga_id
  ),
  work_rows AS (
    SELECT w.manga_id,w.favorite,w.last_read_at,w.last_progress,w.last_chapter_number,w.last_chapter_id,
      w.reading_status,w.rating,coalesce(s.total_chapters,0) AS total_chapters,
      coalesce(s.completed_chapters,0) AS completed_chapters,
      CASE WHEN s.can_resume THEN s.next_chapter_number END AS next_chapter_number,
      CASE WHEN s.can_resume THEN s.fresh_chapters ELSE 0 END AS fresh_chapters
    FROM available_works w LEFT JOIN stats s USING(manga_id)
  )
  SELECT jsonb_build_object(
    'resume_version',6,
    'works', COALESCE((SELECT jsonb_agg(to_jsonb(w)) FROM work_rows w), '[]'::jsonb),
    'collections', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) ORDER BY c.created_at DESC)
       FROM public.library_collections c WHERE c.user_id = (SELECT uid FROM me)), '[]'::jsonb),
    'items', COALESCE((SELECT jsonb_agg(jsonb_build_object('collection_id', i.collection_id, 'manga_id', i.manga_id))
       FROM public.library_collection_items i WHERE i.user_id = (SELECT uid FROM me)
       AND EXISTS (SELECT 1 FROM available_works w WHERE w.manga_id = i.manga_id)), '[]'::jsonb)
  )
  WHERE (SELECT uid FROM me) IS NOT NULL;
$$;
--> statement-breakpoint
-- Keep the V5 endpoint for older clients. No reader metadata goes to Redis.
CREATE FUNCTION public.home_social_v6() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
WITH me AS (SELECT auth.uid() AS uid),
friends AS (
 SELECT s.reader,greatest(s.since,l.friends_since,now()-interval '7 days') AS start_at
 FROM public.peer_links l CROSS JOIN me JOIN public.home_sharing s ON true
 WHERE me.uid IN(l.a,l.b) AND s.reader=CASE WHEN l.a=me.uid THEN l.b ELSE l.a END
 AND l.thread IS NOT NULL AND l.friends_since IS NOT NULL AND NOT l.block_a AND NOT l.block_b
)
SELECT jsonb_build_object(
 'sharing',EXISTS(SELECT FROM public.home_sharing WHERE reader=me.uid),
 'crates',(SELECT count(*) FROM public.user_loot_crates c WHERE c.user_id=me.uid
   AND NOT EXISTS(SELECT FROM public.loot_openings o WHERE o.crate_id=c.id)),
 'friends',(SELECT coalesce(jsonb_agg(x),'[]') FROM (
   SELECT p.username,latest.manga_id FROM friends f JOIN public.profiles p ON p.id=f.reader
   CROSS JOIN LATERAL (SELECT v.manga_id,r.read_at FROM public.chapter_reads r
     JOIN public.chapters v ON v.id=r.chapter_id JOIN public.manga m ON m.id=v.manga_id
     JOIN radar_private.page_counts pc ON pc.chapter_id=v.id
     WHERE m.published AND m.deleted_at IS NULL AND v.status='published'
       AND v.deleted_at IS NULL AND v.published_at<=now() AND r.user_id=f.reader AND r.read_at>=f.start_at AND r.read_at<=now()
     ORDER BY r.read_at DESC LIMIT 1) latest
   ORDER BY latest.read_at DESC LIMIT 12
 ) x)
) FROM me WHERE me.uid IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.home_social_v6() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.home_social_v6() TO authenticated;
--> statement-breakpoint
-- A chapter confirmation checks one title. Avoid building the global patron
-- leaderboard, ordered arrays and achievement branch on this hot path.
CREATE OR REPLACE FUNCTION system_v2.pact_progress(u uuid,w uuid)
RETURNS TABLE(patron int, progress int[], goals int[], day_count int, sprint_days int)
LANGUAGE plpgsql STABLE SET search_path='' AS $$
BEGIN
 IF w IS NOT NULL THEN
   RETURN QUERY
   WITH daily AS MATERIALIZED (
     SELECT r.read_on,count(*)::int n
     FROM public.chapter_reads r
     WHERE r.user_id=u AND r.manga_id=w
       AND EXISTS (SELECT FROM public.manga WHERE id=w AND published AND deleted_at IS NULL)
     GROUP BY r.read_on
   ), totals AS (
     SELECT coalesce(sum(n),0)::int t,coalesce(max(n),0) s,count(*)::int v,
       count(*) FILTER (WHERE n>=8)::int runs FROM daily
   )
   SELECT system_v2.patron(w),ARRAY[t,s,v,t],ARRAY[3,8,3,30],
     (SELECT n FROM daily ORDER BY read_on DESC LIMIT 1),CASE WHEN v>0 THEN runs END
   FROM totals;
   RETURN;
 END IF;
 RETURN QUERY
 WITH days AS (
   SELECT r.manga_id,r.read_on,count(*)::int n
   FROM public.chapter_reads r JOIN public.manga m ON m.id=r.manga_id
   WHERE r.user_id=u AND (w IS NULL OR r.manga_id=w)
    AND m.published AND m.deleted_at IS NULL
   GROUP BY r.manga_id,r.read_on
 ), books AS (
   SELECT system_v2.patron(manga_id) id,sum(n)::int total,max(n) sprint,count(*)::int visits,
    (array_agg(n ORDER BY read_on DESC))[1] day_n,count(*) FILTER (WHERE n>=8)::int sprint_n
   FROM days GROUP BY manga_id
 ), records AS (
   SELECT id,max(total) t,max(sprint) s,max(visits) v,max(day_n) d,max(sprint_n) runs FROM books GROUP BY id
 )
 SELECT p,ARRAY[coalesce(t,0),coalesce(s,0),coalesce(v,0),coalesce(t,0)],ARRAY[3,8,3,30],d,runs
 FROM generate_series(1,6) p LEFT JOIN records ON id=p
 WHERE w IS NULL OR p=system_v2.patron(w)
 UNION ALL
 SELECT 0,array_fill(n,ARRAY[4]),ARRAY[1,10,25,50],0,0
 FROM (SELECT count(*)::int n FROM public.user_achievements WHERE user_id=u AND w IS NULL) a
 WHERE w IS NULL;
END $$;
REVOKE ALL ON FUNCTION system_v2.pact_progress(uuid,uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Only on explicit admin request. Never return SQL, user identities or paths.
CREATE OR REPLACE FUNCTION public.admin_performance_v5() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE ext_schema text; costs jsonb; faults jsonb; devices jsonb;
BEGIN
 IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN
   RAISE EXCEPTION 'admin only' USING ERRCODE='42501';
 END IF;
 WITH grouped AS (
   SELECT kind,platform,browser,screen,count(*) AS n
   FROM era.health WHERE seen>=now()-interval '24 hours'
   GROUP BY kind,platform,browser,screen
 )
 SELECT (SELECT jsonb_object_agg(f.kind,f.n) FROM
          (SELECT kind,sum(n) AS n FROM grouped GROUP BY kind) f),
        (SELECT jsonb_agg(g ORDER BY g.n DESC,g.kind,g.platform,g.screen,g.browser) FROM grouped g)
 INTO faults,devices;
 SELECT n.nspname INTO ext_schema FROM pg_catalog.pg_extension e
 JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pg_stat_statements';
 IF ext_schema IS NOT NULL THEN
   BEGIN
    EXECUTE format($stats$
     SELECT jsonb_agg(t ORDER BY t.ms DESC) FROM (
       SELECT name,sum(calls) AS calls,round((sum(total_exec_time)/sum(calls))::numeric,1) AS ms
       FROM (SELECT substring(lower(query) from '(home_social_v6|record_chapter_read_with_rewards|home_overview|home_public_v5|home_reader_v5|home_following_v5|library_snapshot|radar_snapshot|radar_sync_notifications|daily_reading_leaders|shared_read_versions)') AS name,
         calls,total_exec_time FROM %I.pg_stat_statements
         WHERE dbid=(SELECT oid FROM pg_catalog.pg_database WHERE datname=current_database())
         AND calls>0 AND query ILIKE '%%pgrst_source%%' AND query NOT ILIKE '%%pg_stat_statements%%'
       ) x WHERE name IS NOT NULL GROUP BY name
     ) t
    $stats$,ext_schema) INTO costs;
   EXCEPTION WHEN insufficient_privilege OR undefined_table OR undefined_column OR object_not_in_prerequisite_state THEN
    costs:=NULL;
   END;
 END IF;
 RETURN jsonb_build_object('costs',costs,'devices',coalesce(devices,'[]'),'faults',coalesce(faults,'{}'),'at',now());
END $$;
REVOKE ALL ON FUNCTION public.admin_performance_v5() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_performance_v5() TO authenticated;
