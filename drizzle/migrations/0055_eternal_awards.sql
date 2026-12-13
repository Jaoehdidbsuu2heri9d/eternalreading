-- The Eternal Awards. The server owns identity, edition, ballot weight and closing.
CREATE TABLE public.eternal_award_votes (
  edition date NOT NULL CHECK (extract(day FROM edition) = 1),
  voter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  manga_id uuid NOT NULL REFERENCES public.manga(id) ON DELETE CASCADE,
  team boolean NOT NULL,
  cast_at timestamptz NOT NULL,
  PRIMARY KEY (edition, voter_id)
);
CREATE INDEX eternal_award_votes_work_idx ON public.eternal_award_votes(manga_id, edition);
CREATE TABLE public.eternal_award_results (
  edition date PRIMARY KEY CHECK (extract(day FROM edition) = 1),
  closed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  podium jsonb NOT NULL CHECK (jsonb_array_length(podium) <= 3)
);
ALTER TABLE public.eternal_award_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eternal_award_results ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.eternal_award_votes, public.eternal_award_results FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- Never expose individual votes. A work must still be available to be displayed.
CREATE FUNCTION public.eternal_award_standings(p_edition date)
RETURNS TABLE (work_id uuid, readers bigint, staff bigint, points bigint, place bigint)
LANGUAGE sql STABLE SET search_path = ''
AS $$
  WITH scores AS (
    SELECT v.manga_id, count(*) FILTER (WHERE NOT v.team) AS readers,
      count(*) FILTER (WHERE v.team) AS staff, max(v.cast_at) AS reached,
      sum(CASE WHEN v.team THEN 2 ELSE 1 END) AS points
    FROM public.eternal_award_votes v
    JOIN public.manga m ON m.id = v.manga_id AND m.published AND m.deleted_at IS NULL
    WHERE v.edition = p_edition
    GROUP BY v.manga_id
  )
  SELECT manga_id, readers, staff, points,
    row_number() OVER (ORDER BY points DESC, readers DESC, reached ASC, manga_id ASC)
  FROM scores
$$;
REVOKE ALL ON FUNCTION public.eternal_award_standings(date) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE FUNCTION public.nominate_eternal_work(p_work uuid, p_edition date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  viewer uuid := auth.uid();
  is_team boolean;
  submitted timestamptz;
BEGIN
  IF viewer IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  IF p_edition IS DISTINCT FROM date_trunc('month', clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
    THEN RAISE EXCEPTION 'edition_closed'; END IF;
  -- Many concurrent voters may proceed, but a closing summary waits for their commits.
  PERFORM pg_catalog.pg_advisory_xact_lock_shared(550055, p_edition - DATE '2000-01-01');
  PERFORM 1 FROM public.manga WHERE id=p_work AND published AND deleted_at IS NULL FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'work_unavailable'; END IF;
  is_team := coalesce(public.has_role(viewer, 'admin'),false) OR coalesce(public.has_role(viewer, 'owner'),false);
  submitted := clock_timestamp();
  IF p_edition <> date_trunc('month', submitted AT TIME ZONE 'America/Sao_Paulo')::date
    THEN RAISE EXCEPTION 'edition_closed'; END IF;
  INSERT INTO public.eternal_award_votes AS old (edition,voter_id,manga_id,team,cast_at)
  VALUES (p_edition,viewer,p_work,is_team,submitted)
  ON CONFLICT (edition,voter_id) DO UPDATE
    SET manga_id=EXCLUDED.manga_id, team=EXCLUDED.team, cast_at=EXCLUDED.cast_at
    WHERE old.manga_id <> EXCLUDED.manga_id;
END;
$$;
REVOKE ALL ON FUNCTION public.nominate_eternal_work(uuid,date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nominate_eternal_work(uuid,date) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.eternal_awards(p_work uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  viewer uuid := auth.uid();
  current_edition date := date_trunc('month',clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
  pending date;
  payload jsonb;
BEGIN
  IF viewer IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  -- Seal on the first visit after rollover. Never recalculate a closed podium.
  FOR pending IN
    SELECT DISTINCT v.edition FROM public.eternal_award_votes v
    WHERE v.edition < current_edition AND NOT EXISTS
      (SELECT 1 FROM public.eternal_award_results r WHERE r.edition = v.edition)
    ORDER BY v.edition
  LOOP
    PERFORM pg_catalog.pg_advisory_xact_lock(550055, pending - DATE '2000-01-01');
    INSERT INTO public.eternal_award_results(edition,podium)
      SELECT pending, coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.place),'[]'::jsonb)
        FROM public.eternal_award_standings(pending) s WHERE place <= 3
    ON CONFLICT (edition) DO NOTHING;
  END LOOP;
  -- Do not miss an uncommitted first ballot from the final instant of last month.
  -- It becomes visible on the following request, always under its original edition.
  WITH live AS MATERIALIZED (SELECT * FROM public.eternal_award_standings(current_edition)),
  mine AS (
    SELECT m.id, m.title, m.slug, v.team FROM public.eternal_award_votes v
    JOIN public.manga m ON m.id=v.manga_id AND m.published AND m.deleted_at IS NULL
    WHERE v.edition=current_edition AND v.voter_id=viewer
  ),
  history AS (
    SELECT r.edition, s.*, m.slug, m.title
    FROM public.eternal_award_results r
    CROSS JOIN LATERAL jsonb_to_recordset(r.podium)
      AS s(work_id uuid, readers bigint, staff bigint, points bigint, place bigint)
    JOIN public.manga m ON m.id=s.work_id AND m.published AND m.deleted_at IS NULL
  )
  SELECT jsonb_build_object(
    'edition',current_edition,
    'closes_at',(current_edition + interval '1 month') AT TIME ZONE 'America/Sao_Paulo',
    'team',coalesce(public.has_role(viewer,'admin'),false) OR coalesce(public.has_role(viewer,'owner'),false),
    'mine',(SELECT to_jsonb(mine) FROM mine),
    'work',(SELECT to_jsonb(s) FROM live s WHERE s.work_id=p_work),
    'votes',(SELECT coalesce(sum(readers + staff),0) FROM live),
    'leaders',coalesce((SELECT jsonb_agg(to_jsonb(s) || jsonb_build_object(
        'title',m.title,'slug',m.slug,'cover_url',m.cover_url) ORDER BY s.place)
      FROM live s JOIN public.manga m ON m.id=s.work_id WHERE s.place<=10),'[]'::jsonb),
    'history',coalesce((SELECT jsonb_agg(to_jsonb(h) ORDER BY h.edition DESC,h.place)
      FROM history h WHERE p_work IS NULL OR h.work_id=p_work),'[]'::jsonb)
  ) INTO payload;
  RETURN payload;
END;
$$;
REVOKE ALL ON FUNCTION public.eternal_awards(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.eternal_awards(uuid) TO authenticated;
