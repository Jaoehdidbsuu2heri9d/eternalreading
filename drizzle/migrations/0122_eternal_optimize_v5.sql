CREATE OR REPLACE FUNCTION public.library_snapshot()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH me AS (SELECT auth.uid() AS uid),
  owned_works AS (
    SELECT manga_id FROM public.favorites WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.reading_history WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.chapter_reads WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.library_entries WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.library_collection_items WHERE user_id = (SELECT uid FROM me)
  ),
  available_works AS MATERIALIZED (
    SELECT w.manga_id FROM owned_works w JOIN public.manga m ON m.id = w.manga_id
    WHERE m.published AND m.deleted_at IS NULL
  ),
  -- Narrow the chapter set before expanding private reads. Keep caller RLS.
  eligible AS MATERIALIZED (
    SELECT c.id,c.manga_id FROM available_works w
    JOIN public.chapters c ON c.manga_id=w.manga_id
    JOIN radar_private.page_counts p ON p.chapter_id=c.id
    WHERE c.status='published' AND c.deleted_at IS NULL AND c.published_at<=now()
  ),
  stats AS (
    SELECT w.manga_id, count(c.id)::integer AS total_chapters,
      count(r.chapter_id)::integer AS completed_chapters
    FROM available_works w LEFT JOIN eligible c USING(manga_id)
    LEFT JOIN public.chapter_reads r ON r.chapter_id=c.id AND r.user_id=(SELECT uid FROM me)
    GROUP BY w.manga_id
  ),
  work_rows AS (
    SELECT s.manga_id, s.total_chapters, s.completed_chapters,
      EXISTS (SELECT 1 FROM public.favorites f WHERE f.user_id = (SELECT uid FROM me) AND f.manga_id = s.manga_id) AS favorite,
      h.read_at AS last_read_at, h.progress AS last_progress,
      c.number AS last_chapter_number,
      e.reading_status, e.rating
    FROM stats s
    LEFT JOIN public.reading_history h ON h.user_id = (SELECT uid FROM me) AND h.manga_id = s.manga_id
    LEFT JOIN public.chapters c ON c.id = h.chapter_id AND c.status = 'published' AND c.deleted_at IS NULL AND c.published_at <= now()
    LEFT JOIN public.library_entries e ON e.user_id = (SELECT uid FROM me) AND e.manga_id = s.manga_id
  )
  SELECT jsonb_build_object(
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
-- Common projection for authenticated readers. Never add viewer data here.
CREATE FUNCTION public.home_public_v5() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
WITH visible AS MATERIALIZED (
 SELECT c.id,c.manga_id,c.number,c.published_at
 FROM public.chapters c JOIN radar_private.page_counts pc ON pc.chapter_id=c.id
 JOIN public.manga m ON m.id=c.manga_id
 WHERE m.published AND m.deleted_at IS NULL AND c.status='published'
 AND c.published_at<=now() AND c.deleted_at IS NULL
), activity AS (
 SELECT v.manga_id,count(*) FILTER(WHERE r.manga_id=v.manga_id) AS reads,
   sum(CASE WHEN r.read_at>=now()-interval '24 hours' THEN 1
     WHEN r.read_at>=now()-interval '48 hours' THEN -1 ELSE 0 END) AS gain
 FROM public.chapter_reads r JOIN visible v ON v.id=r.chapter_id
 WHERE r.read_at BETWEEN now()-interval '7 days' AND now()
 GROUP BY v.manga_id
), ratings AS (
 SELECT manga_id,round(avg(rating),2) AS score FROM public.library_entries
 WHERE rating IS NOT NULL GROUP BY manga_id HAVING count(*)>=3
), totals AS (
 SELECT manga_id,count(*) AS total,min(number) AS first,min(published_at) AS debut
 FROM visible GROUP BY manga_id
), works AS (
 SELECT t.*,a.art,a.trailer,coalesce(a.exclusive,false) AS exclusive,
   coalesce(r.gain,0) AS gain,s.score
 FROM totals t LEFT JOIN public.home_features a USING(manga_id)
 LEFT JOIN activity r USING(manga_id) LEFT JOIN ratings s USING(manga_id)
)
SELECT jsonb_build_object(
 'works',coalesce((SELECT jsonb_object_agg(w.manga_id,to_jsonb(w)-'manga_id') FROM works w),'{}'),
 'trending',coalesce((SELECT jsonb_agg(h ORDER BY h.reads DESC,h.manga_id) FROM
  (SELECT manga_id,reads FROM activity WHERE reads>0 ORDER BY reads DESC,manga_id LIMIT 6) h),'[]')
) WHERE auth.uid() IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.home_public_v5() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.home_public_v5() TO authenticated;
CREATE TRIGGER cache_home_features AFTER INSERT OR UPDATE OR DELETE ON public.home_features
 FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('catalog');
--> statement-breakpoint
-- The reader overlay is always loaded under the caller's identity.
CREATE FUNCTION public.home_reader_v5() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
WITH me AS (SELECT auth.uid() AS uid),
last_read AS (
 SELECT h.manga_id,h.read_at,c.number FROM public.reading_history h
 JOIN public.chapters c ON c.id=h.chapter_id AND c.manga_id=h.manga_id
 JOIN radar_private.page_counts pc ON pc.chapter_id=c.id
 WHERE h.user_id=(SELECT uid FROM me) AND c.status='published'
 AND c.deleted_at IS NULL AND c.published_at<=now()
), personal AS (
 SELECT h.manga_id,min(c.number) AS next,count(*) FILTER(WHERE c.published_at>h.read_at) AS fresh
 FROM last_read h JOIN public.chapters c ON c.manga_id=h.manga_id AND c.number>h.number
 JOIN public.manga m ON m.id=c.manga_id AND m.published AND m.deleted_at IS NULL
 JOIN radar_private.page_counts pc ON pc.chapter_id=c.id
 WHERE c.status='published' AND c.deleted_at IS NULL AND c.published_at<=now()
 GROUP BY h.manga_id
), friends AS (
 SELECT s.reader,greatest(s.since,l.friends_since,now()-interval '7 days') AS start_at
 FROM public.peer_links l CROSS JOIN me JOIN public.home_sharing s ON true
 WHERE me.uid IN(l.a,l.b) AND s.reader=CASE WHEN l.a=me.uid THEN l.b ELSE l.a END
 AND l.thread IS NOT NULL AND l.friends_since IS NOT NULL AND NOT l.block_a AND NOT l.block_b
)
SELECT jsonb_build_object(
 'progress',coalesce((SELECT jsonb_object_agg(p.manga_id,to_jsonb(p)-'manga_id') FROM personal p),'{}'),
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
REVOKE ALL ON FUNCTION public.home_reader_v5() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.home_reader_v5() TO authenticated;
--> statement-breakpoint
-- Same 40-item window as Radar. Omit calendar, totals and gap calculations on Home.
CREATE FUNCTION public.home_following_v5() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
WITH me AS (SELECT auth.uid() AS uid),
watched AS (
 SELECT manga_id FROM public.favorites WHERE user_id=(SELECT uid FROM me)
 UNION SELECT manga_id FROM public.library_entries WHERE user_id=(SELECT uid FROM me) AND reading_status IN ('reading','planned')
 UNION SELECT manga_id FROM public.radar_watch_preferences WHERE user_id=(SELECT uid FROM me) AND enabled
), recent AS MATERIALIZED (
 SELECT c.id,c.manga_id,c.number,c.published_at,m.slug,m.title,m.cover_url
 FROM watched w JOIN public.chapters c USING(manga_id)
 JOIN public.manga m ON m.id=c.manga_id JOIN radar_private.page_counts p ON p.chapter_id=c.id
 WHERE m.published AND m.deleted_at IS NULL AND c.status='published'
 AND c.published_at<=now() AND c.deleted_at IS NULL
 ORDER BY c.published_at DESC,c.id DESC LIMIT 40
)
SELECT coalesce(jsonb_agg(x ORDER BY x.published_at DESC,x.id DESC),'[]')
FROM (SELECT * FROM recent c WHERE NOT EXISTS(
 SELECT FROM public.chapter_reads r WHERE r.user_id=(SELECT uid FROM me) AND r.chapter_id=c.id
) ORDER BY c.published_at DESC,c.id DESC LIMIT 4) x
WHERE EXISTS(SELECT FROM public.profiles WHERE id=(SELECT uid FROM me))
$$;
REVOKE ALL ON FUNCTION public.home_following_v5() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.home_following_v5() TO authenticated;
--> statement-breakpoint
-- Only on explicit admin request. Never return SQL, user identities or paths.
CREATE FUNCTION public.admin_performance_v5() RETURNS jsonb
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
       FROM (SELECT substring(lower(query) from '(home_overview|home_public_v5|home_reader_v5|home_following_v5|library_snapshot|radar_snapshot|radar_sync_notifications|daily_reading_leaders|shared_read_versions)') AS name,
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
