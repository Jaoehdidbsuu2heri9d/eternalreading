-- Eternal Radar. Only scheduled published chapters with pages may expose metadata.
CREATE TABLE public.radar_watch_preferences (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  manga_id uuid NOT NULL REFERENCES public.manga(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, manga_id)
);
--> statement-breakpoint
ALTER TABLE public.radar_watch_preferences ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE public.radar_watch_preferences FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_watch_preferences TO authenticated;
--> statement-breakpoint
CREATE POLICY radar_watch_own ON public.radar_watch_preferences FOR ALL TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (
  user_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.manga m
    WHERE m.id = radar_watch_preferences.manga_id AND m.published AND m.deleted_at IS NULL
  )
);
--> statement-breakpoint
-- Internal functions/ledger are not in the exposed public API schema.
CREATE SCHEMA radar_private;
--> statement-breakpoint
REVOKE ALL ON SCHEMA radar_private FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT USAGE ON SCHEMA radar_private TO authenticated;
--> statement-breakpoint
CREATE TABLE radar_private.deliveries (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  delivered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, chapter_id)
);
--> statement-breakpoint
ALTER TABLE radar_private.deliveries ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE radar_private.deliveries FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE INDEX radar_chapters_publication_idx ON public.chapters(published_at DESC, id)
WHERE status = 'published' AND deleted_at IS NULL;
--> statement-breakpoint
CREATE INDEX radar_reads_recent_idx ON public.chapter_reads(read_at DESC, manga_id);
--> statement-breakpoint
CREATE FUNCTION radar_private.snapshot(p_month date, p_day date, p_followed boolean, p_unread boolean, p_offset integer)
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
      AND EXISTS (SELECT 1 FROM public.chapter_pages pg WHERE pg.chapter_id = c.id)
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
        SELECT p.published_at - max(c.published_at) >= interval '30 days'
        FROM public.chapters c
        WHERE c.manga_id = p.manga_id AND c.status = 'published' AND c.deleted_at IS NULL
          AND c.published_at < p.published_at
          AND EXISTS (SELECT 1 FROM public.chapter_pages pg WHERE pg.chapter_id = c.id)
      ), false)) AS return_after_gap
    FROM paged p
  ),
  hot AS (
    SELECT m.id AS manga_id, m.slug, m.title, m.cover_url,
      count(*)::integer AS reads
    FROM public.chapter_reads r
    JOIN public.chapters c ON c.id = r.chapter_id AND c.manga_id = r.manga_id
    JOIN public.manga m ON m.id = r.manga_id
    WHERE r.read_at >= now() - interval '7 days' AND r.read_at <= now()
      AND m.published AND m.deleted_at IS NULL
      AND c.status = 'published' AND c.deleted_at IS NULL AND c.published_at <= now()
      AND EXISTS (SELECT 1 FROM public.chapter_pages pg WHERE pg.chapter_id = c.id)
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
REVOKE ALL ON FUNCTION radar_private.snapshot(date, date, boolean, boolean, integer) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION radar_private.snapshot(date, date, boolean, boolean, integer) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.radar_snapshot(p_month date, p_day date DEFAULT NULL, p_followed boolean DEFAULT false, p_unread boolean DEFAULT false, p_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  SELECT radar_private.snapshot(p_month, p_day, p_followed, p_unread, p_offset);
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.radar_snapshot(date, date, boolean, boolean, integer) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.radar_snapshot(date, date, boolean, boolean, integer) TO authenticated;
--> statement-breakpoint
-- Pull-based inbox sync: no cron, no notification before publication, no duplicate
-- delivery even if the notification is removed. Only the current user can receive.
CREATE FUNCTION radar_private.sync_notifications()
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
      AND EXISTS (SELECT 1 FROM public.chapter_pages pg WHERE pg.chapter_id = c.id)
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
REVOKE ALL ON FUNCTION radar_private.sync_notifications() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION radar_private.sync_notifications() TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.radar_sync_notifications()
RETURNS integer LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path = ''
AS $$
  SELECT radar_private.sync_notifications();
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.radar_sync_notifications() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.radar_sync_notifications() TO authenticated;
