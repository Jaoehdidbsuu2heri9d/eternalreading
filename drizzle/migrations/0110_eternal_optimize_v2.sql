-- A transactional, rebuildable projection. Only chapter IDs are readable, under
-- the same chapter visibility check as chapter_pages. No user data is cached.
CREATE TABLE radar_private.page_counts (
  chapter_id uuid PRIMARY KEY,
  pages bigint NOT NULL CHECK (pages >= 0)
);
ALTER TABLE radar_private.page_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON radar_private.page_counts FROM PUBLIC, anon, authenticated;
GRANT SELECT (chapter_id) ON radar_private.page_counts TO authenticated;
CREATE POLICY visible_chapters ON radar_private.page_counts FOR SELECT TO authenticated
  USING (chapter_id IN (SELECT c.id FROM public.chapters c WHERE c.status='published'
    AND c.deleted_at IS NULL AND c.published_at<=now()));
--> statement-breakpoint
-- A batch of pages changes a single counter per chapter. Deltas commute across
-- transactions. Take locks in chapter order, including moves between chapters.
CREATE FUNCTION radar_private.update_page_counts() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  change record;
  changes text;
  remaining bigint;
BEGIN
  IF TG_OP='TRUNCATE' THEN
    TRUNCATE radar_private.page_counts;
    RETURN NULL;
  END IF;
  changes := CASE TG_OP
    WHEN 'INSERT' THEN 'SELECT chapter_id, 1 AS delta FROM added'
    WHEN 'DELETE' THEN 'SELECT chapter_id, -1 AS delta FROM removed'
    ELSE 'SELECT chapter_id, 1 AS delta FROM added UNION ALL SELECT chapter_id, -1 FROM removed'
  END;
  FOR change IN EXECUTE 'SELECT chapter_id, sum(delta) AS n FROM (' || changes ||
    ') d WHERE chapter_id IS NOT NULL GROUP BY chapter_id HAVING sum(delta)<>0 ORDER BY chapter_id'
  LOOP
    IF change.n>0 THEN
      INSERT INTO radar_private.page_counts AS pc VALUES(change.chapter_id,change.n)
      ON CONFLICT (chapter_id) DO UPDATE SET pages=pc.pages+excluded.pages;
    ELSE
      UPDATE radar_private.page_counts SET pages=pages+change.n
        WHERE chapter_id=change.chapter_id RETURNING pages INTO STRICT remaining;
      IF remaining=0 THEN
        DELETE FROM radar_private.page_counts WHERE chapter_id=change.chapter_id;
      END IF;
    END IF;
  END LOOP;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION radar_private.update_page_counts() FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Serialize the one-time backfill with page writers, never with normal reads.
LOCK TABLE public.chapter_pages IN SHARE ROW EXCLUSIVE MODE;
INSERT INTO radar_private.page_counts
  SELECT chapter_id,count(*) FROM public.chapter_pages WHERE chapter_id IS NOT NULL GROUP BY chapter_id;
CREATE TRIGGER pages_added AFTER INSERT ON public.chapter_pages REFERENCING NEW TABLE AS added
  FOR EACH STATEMENT EXECUTE FUNCTION radar_private.update_page_counts();
CREATE TRIGGER pages_removed AFTER DELETE ON public.chapter_pages REFERENCING OLD TABLE AS removed
  FOR EACH STATEMENT EXECUTE FUNCTION radar_private.update_page_counts();
CREATE TRIGGER pages_moved AFTER UPDATE ON public.chapter_pages REFERENCING OLD TABLE AS removed NEW TABLE AS added
  FOR EACH STATEMENT EXECUTE FUNCTION radar_private.update_page_counts();
CREATE TRIGGER pages_truncated AFTER TRUNCATE ON public.chapter_pages
  FOR EACH STATEMENT EXECUTE FUNCTION radar_private.update_page_counts();
--> statement-breakpoint
-- Seek to the previous release instead of scanning every older chapter per result.
CREATE INDEX optimize_work_releases ON public.chapters(manga_id,published_at DESC,id)
  WHERE status='published' AND deleted_at IS NULL;
--> statement-breakpoint
-- A delayed retry from another tab must not replace a newer checkpoint. A
-- deliberate reread carries a new timestamp even if the page number is lower.
CREATE FUNCTION radar_private.keep_newer_checkpoint() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF NEW.read_at < OLD.read_at AND OLD.read_at <= clock_timestamp() + interval '2 minutes'
    AND NEW.user_id=OLD.user_id AND NEW.manga_id=OLD.manga_id THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION radar_private.keep_newer_checkpoint() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER reading_checkpoint_order BEFORE UPDATE ON public.reading_history
  FOR EACH ROW WHEN (NEW.read_at < OLD.read_at) EXECUTE FUNCTION radar_private.keep_newer_checkpoint();
--> statement-breakpoint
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
  available_works AS (
    SELECT w.manga_id FROM owned_works w JOIN public.manga m ON m.id = w.manga_id
    WHERE m.published AND m.deleted_at IS NULL
  ),
  stats AS (
    SELECT w.manga_id,
      count(c.id)::integer AS total_chapters,
      count(r.chapter_id)::integer AS completed_chapters
    FROM available_works w
    LEFT JOIN public.chapters c ON c.manga_id = w.manga_id
      AND c.status = 'published' AND c.deleted_at IS NULL AND c.published_at <= now()
      AND EXISTS (SELECT 1 FROM radar_private.page_counts p WHERE p.chapter_id = c.id)
    LEFT JOIN public.chapter_reads r ON r.chapter_id = c.id AND r.user_id = (SELECT uid FROM me)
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
CREATE OR REPLACE FUNCTION public.home_overview() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
WITH me AS (SELECT auth.uid() AS uid),
visible AS MATERIALIZED (
 SELECT c.id,c.manga_id,c.number,c.published_at
 FROM public.chapters c JOIN radar_private.page_counts pc ON pc.chapter_id=c.id
 JOIN public.manga m ON m.id=c.manga_id
 WHERE m.published AND m.deleted_at IS NULL AND c.status='published'
   AND c.published_at<=now() AND c.deleted_at IS NULL
), growth AS (
 SELECT v.manga_id, sum(r.gain) AS gain
 FROM (
   SELECT chapter_id, sum(CASE WHEN read_at>=now()-interval '24 hours' THEN 1 ELSE -1 END) AS gain
   FROM public.chapter_reads WHERE read_at>=now()-interval '48 hours' AND read_at<=now()
   GROUP BY chapter_id
 ) r JOIN visible v ON v.id=r.chapter_id GROUP BY v.manga_id
), last_read AS (
 SELECT DISTINCT ON (h.manga_id) h.manga_id,h.read_at,v.number
 FROM public.reading_history h JOIN visible v ON v.id=h.chapter_id
 WHERE h.user_id=(SELECT uid FROM me) ORDER BY h.manga_id,h.read_at DESC
), ratings AS (
 SELECT manga_id,round(avg(rating),2) AS score FROM public.library_entries
 WHERE rating IS NOT NULL GROUP BY manga_id HAVING count(*)>=3
), friends AS (
 SELECT s.reader,greatest(s.since,l.friends_since,now()-interval '7 days') AS start_at
 FROM public.peer_links l CROSS JOIN me JOIN public.home_sharing s ON true
 WHERE me.uid IN(l.a,l.b) AND s.reader=CASE WHEN l.a=me.uid THEN l.b ELSE l.a END
 AND l.thread IS NOT NULL AND l.friends_since IS NOT NULL AND NOT l.block_a AND NOT l.block_b
)
SELECT jsonb_build_object(
 'sharing',EXISTS(SELECT FROM public.home_sharing WHERE reader=me.uid),
 'crates',(SELECT count(*) FROM public.user_loot_crates c WHERE c.user_id=me.uid
   AND NOT EXISTS(SELECT FROM public.loot_openings o WHERE o.crate_id=c.id)),
 'works',(SELECT coalesce(jsonb_object_agg(x.manga_id,to_jsonb(x)-'manga_id'),'{}') FROM (
   SELECT v.manga_id,max(a.art) AS art,max(a.trailer) AS trailer,coalesce(bool_or(a.exclusive),false) AS exclusive,count(*) AS total,min(v.number) AS first,
    min(v.number) FILTER(WHERE v.number>h.number) AS next,
    count(*) FILTER(WHERE v.published_at>h.read_at AND v.number>h.number) AS fresh,
    min(v.published_at) AS debut,coalesce(max(g.gain),0) AS gain,max(t.score) AS score
   FROM visible v LEFT JOIN public.home_features a USING(manga_id) LEFT JOIN last_read h USING(manga_id) LEFT JOIN growth g USING(manga_id)
    LEFT JOIN ratings t USING(manga_id) GROUP BY v.manga_id
 ) x),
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
--> statement-breakpoint
CREATE OR REPLACE FUNCTION radar_private.snapshot(p_month date, p_day date, p_followed boolean, p_unread boolean, p_offset integer)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  uid uuid := auth.uid();
  today date := timezone('America/Sao_Paulo', now())::date;
  month_start date := date_trunc('month', p_month::timestamp)::date;
  month_end date := (month_start + interval '1 month')::date;
  skip_rows integer := greatest(0, least(coalesce(p_offset, 0), 10000));
  result jsonb;
BEGIN
  IF uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = uid) THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501';
  END IF;
  IF month_start IS NULL OR month_start < date_trunc('month', today::timestamp)::date - interval '12 months'
    OR month_start > date_trunc('month', today::timestamp)::date + interval '3 months'
    OR (p_day IS NOT NULL AND (p_day < month_start OR p_day >= month_end)) THEN
    RAISE EXCEPTION 'invalid radar date' USING ERRCODE = '22023';
  END IF;
  WITH followed_works AS (
    SELECT manga_id FROM public.favorites WHERE user_id = uid
    UNION SELECT manga_id FROM public.library_entries WHERE user_id = uid AND reading_status IN ('reading', 'planned')
    UNION SELECT manga_id FROM public.radar_watch_preferences WHERE user_id = uid AND enabled
  ),
  eligible AS (
    SELECT c.id, c.manga_id, c.number, c.published_at,
      timezone('America/Sao_Paulo', c.published_at)::date AS release_day,
      c.published_at > now() AS scheduled,
      m.slug, m.title, m.cover_url,
      EXISTS (SELECT 1 FROM followed_works f WHERE f.manga_id = m.id) AS followed,
      EXISTS (SELECT 1 FROM public.chapter_reads r WHERE r.user_id = uid AND r.chapter_id = c.id) AS is_read
    FROM public.chapters c
    JOIN public.manga m ON m.id = c.manga_id
    WHERE c.status = 'published' AND c.deleted_at IS NULL AND m.published AND m.deleted_at IS NULL
      AND EXISTS (SELECT 1 FROM radar_private.page_counts pg WHERE pg.chapter_id = c.id)
      AND (
        (c.published_at >= (month_start::timestamp AT TIME ZONE 'America/Sao_Paulo')
          AND c.published_at < (month_end::timestamp AT TIME ZONE 'America/Sao_Paulo'))
        OR (p_day IS NULL AND c.published_at <= now())
      )
      AND (NOT coalesce(p_followed, false) OR EXISTS (SELECT 1 FROM followed_works f WHERE f.manga_id = m.id))
      AND (NOT coalesce(p_unread, false) OR (c.published_at <= now() AND NOT EXISTS (
        SELECT 1 FROM public.chapter_reads r WHERE r.user_id = uid AND r.chapter_id = c.id
      )))
  ),
  calendar AS (
    SELECT release_day::text AS day,
      count(*) FILTER (WHERE NOT scheduled)::integer AS released,
      count(*) FILTER (WHERE scheduled)::integer AS scheduled
    FROM eligible WHERE release_day >= month_start AND release_day < month_end
    GROUP BY release_day
  ),
  selected AS (
    SELECT * FROM eligible
    WHERE (p_day IS NULL AND NOT scheduled) OR release_day = p_day
  ),
  paged AS (
    SELECT * FROM selected
    ORDER BY published_at DESC, id DESC LIMIT 40 OFFSET skip_rows
  ),
  rows_with_gap AS (
    SELECT p.*,
      (NOT p.scheduled AND coalesce((
        SELECT p.published_at - c.published_at >= interval '30 days'
        FROM public.chapters c
        WHERE c.manga_id = p.manga_id AND c.status = 'published' AND c.deleted_at IS NULL
          AND c.published_at < p.published_at
          AND EXISTS (SELECT 1 FROM radar_private.page_counts pg WHERE pg.chapter_id = c.id)
        ORDER BY c.published_at DESC LIMIT 1
      ), false)) AS return_after_gap
    FROM paged p
  ),
  hot AS (
    SELECT m.id AS manga_id, m.slug, m.title, m.cover_url,
      sum(r.reads)::integer AS reads
    FROM (
      SELECT chapter_id, manga_id, count(*) AS reads FROM public.chapter_reads
      WHERE read_at >= now() - interval '7 days' AND read_at <= now()
      GROUP BY chapter_id, manga_id
    ) r
    JOIN public.chapters c ON c.id = r.chapter_id AND c.manga_id = r.manga_id
    JOIN public.manga m ON m.id = r.manga_id
    WHERE m.published AND m.deleted_at IS NULL
      AND c.status = 'published' AND c.deleted_at IS NULL AND c.published_at <= now()
      AND EXISTS (SELECT 1 FROM radar_private.page_counts pg WHERE pg.chapter_id = c.id)
    GROUP BY m.id, m.slug, m.title, m.cover_url
    ORDER BY reads DESC, m.id LIMIT 6
  )
  SELECT jsonb_build_object(
    'days', coalesce((SELECT jsonb_agg(to_jsonb(d) ORDER BY d.day) FROM calendar d), '[]'::jsonb),
    'releases', coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.published_at DESC, p.id DESC) FROM rows_with_gap p), '[]'::jsonb),
    'total', (SELECT count(*) FROM selected),
    'trending', coalesce((SELECT jsonb_agg(to_jsonb(h) ORDER BY h.reads DESC, h.manga_id) FROM hot h), '[]'::jsonb)
  ) INTO result;
  RETURN result;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION radar_private.sync_notifications()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  uid uuid := auth.uid();
  inserted integer := 0;
BEGIN
  IF uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = uid) THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501';
  END IF;
  -- Concurrent tabs cannot deliver overlapping batches.
  IF NOT pg_try_advisory_xact_lock(hashtextextended('eternal-radar:' || uid::text, 0)) THEN
    RETURN 0;
  END IF;
  WITH watches AS (
    SELECT f.manga_id, f.created_at AS since
    FROM public.favorites f
    WHERE f.user_id = uid
      AND NOT EXISTS (SELECT 1 FROM public.radar_watch_preferences w WHERE w.user_id = uid AND w.manga_id = f.manga_id)
    UNION ALL
    SELECT w.manga_id, w.updated_at AS since
    FROM public.radar_watch_preferences w WHERE w.user_id = uid AND w.enabled
  ),
  candidates AS (
    SELECT c.id, c.manga_id
    FROM watches w
    JOIN public.chapters c ON c.manga_id = w.manga_id
    JOIN public.manga m ON m.id = c.manga_id
    WHERE m.published AND m.deleted_at IS NULL
      AND c.status = 'published' AND c.deleted_at IS NULL
      AND c.published_at <= now() AND c.published_at >= greatest(w.since, now() - interval '30 days')
      AND EXISTS (SELECT 1 FROM radar_private.page_counts pg WHERE pg.chapter_id = c.id)
      AND NOT EXISTS (SELECT 1 FROM public.chapter_reads r WHERE r.user_id = uid AND r.chapter_id = c.id)
      AND NOT EXISTS (SELECT 1 FROM radar_private.deliveries d WHERE d.user_id = uid AND d.chapter_id = c.id)
    ORDER BY c.published_at DESC, c.id LIMIT 200
  ),
  delivered AS (
    INSERT INTO radar_private.deliveries(user_id, chapter_id)
    SELECT uid, id FROM candidates
    ON CONFLICT (user_id, chapter_id) DO NOTHING
    RETURNING chapter_id
  ),
  grouped AS (
    SELECT c.manga_id, count(*) AS amount, max(c.number) AS last_number
    FROM delivered d JOIN public.chapters c ON c.id = d.chapter_id
    GROUP BY c.manga_id
  )
  INSERT INTO public.notifications(user_id, title, body, link)
  SELECT uid,
    CASE WHEN g.amount = 1 THEN 'Novo capítulo de ' || m.title ELSE 'Novos capítulos de ' || m.title END,
    CASE WHEN g.amount = 1 THEN 'Capítulo ' || g.last_number::text || ' disponível na Eternal.'
      ELSE g.amount::text || ' capítulos novos disponíveis.' END,
    '/obra/' || m.slug
  FROM grouped g JOIN public.manga m ON m.id = g.manga_id;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END;
$$;
--> statement-breakpoint
-- The chapter_reads primary key already enforces (user_id,chapter_id).
CREATE OR REPLACE FUNCTION public.reading_leaderboard(p_limit integer DEFAULT 50)
RETURNS TABLE(user_id uuid, username text, display_name text, avatar_path text, avatar_url text, level integer, xp integer, chapters_read bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT p.id, p.username, p.display_name, p.avatar_path, p.avatar_url, p.level, p.xp,
         totals.chapters_read
    FROM (SELECT cr.user_id, count(*) AS chapters_read FROM public.chapter_reads cr
          GROUP BY cr.user_id) totals
    JOIN public.profiles p ON p.id=totals.user_id
   WHERE (SELECT auth.uid()) IS NOT NULL
   ORDER BY totals.chapters_read DESC, p.xp DESC, p.id ASC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
$$;
