-- More varied, server-verified faction missions and personal seasonal ranking.
-- Existing faction scores, rewards, seasons and memberships remain intact.

INSERT INTO public.faction_missions
  (mission_key, title, description, cadence, target_count, reward_points, sort_order, active)
VALUES
  ('weekly-five-chapters', 'Maratona de capítulos', 'Conclua cinco capítulos distintos nesta semana para fortalecer sua ordem.', 'weekly', 5, 40, 3, true),
  ('weekly-two-worlds', 'Viajante de mundos', 'Leia obras diferentes nesta semana. Descobrir novos universos também fortalece sua ordem.', 'weekly', 2, 30, 4, true),
  ('weekly-four-days', 'Presença de elite', 'Conclua leituras em quatro dias diferentes nesta semana.', 'weekly', 4, 30, 5, true)
ON CONFLICT (mission_key) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  cadence = EXCLUDED.cadence,
  target_count = EXCLUDED.target_count,
  reward_points = EXCLUDED.reward_points,
  sort_order = EXCLUDED.sort_order,
  active = true;

CREATE OR REPLACE FUNCTION public.record_faction_season_chapter()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  season_row public.faction_seasons%ROWTYPE;
  slug text;
  weekly_chapters integer := 0;
  weekly_worlds integer := 0;
  week_start date;
  season_start_day date;
BEGIN
  SELECT * INTO season_row
  FROM public.faction_seasons
  WHERE status = 'active' AND start_at <= now() AND end_at > now()
  ORDER BY start_at DESC LIMIT 1;
  IF NOT FOUND THEN RETURN NEW; END IF;

  SELECT faction_slug INTO slug FROM public.user_factions WHERE user_id = NEW.user_id;
  IF slug IS NULL THEN RETURN NEW; END IF;

  INSERT INTO public.faction_season_members (season_id, user_id, faction_slug)
  VALUES (season_row.id, NEW.user_id, slug)
  ON CONFLICT (season_id, user_id) DO NOTHING;
  INSERT INTO public.faction_season_scores (season_id, faction_slug)
  VALUES (season_row.id, slug)
  ON CONFLICT (season_id, faction_slug) DO NOTHING;

  UPDATE public.faction_season_members
  SET contribution_points = contribution_points + 10,
      chapters_read = chapters_read + 1,
      last_activity_at = now()
  WHERE season_id = season_row.id AND user_id = NEW.user_id AND faction_slug = slug;

  UPDATE public.faction_season_scores
  SET points = points + 10,
      chapters_read = chapters_read + 1,
      updated_at = now()
  WHERE season_id = season_row.id AND faction_slug = slug;

  week_start := date_trunc('week', NEW.read_on::timestamp)::date;
  season_start_day := (season_row.start_at AT TIME ZONE 'America/Sao_Paulo')::date;

  SELECT count(DISTINCT cr.chapter_id)::integer, count(DISTINCT cr.manga_id)::integer
  INTO weekly_chapters, weekly_worlds
  FROM public.chapter_reads cr
  WHERE cr.user_id = NEW.user_id
    AND cr.read_on >= GREATEST(week_start, season_start_day)
    AND cr.read_on <= NEW.read_on
    AND cr.read_at >= season_row.start_at;

  IF weekly_chapters >= 3 THEN
    PERFORM public.award_faction_mission(NEW.user_id, season_row.id, slug, 'weekly-three-chapters', week_start);
  END IF;
  IF weekly_chapters >= 5 THEN
    PERFORM public.award_faction_mission(NEW.user_id, season_row.id, slug, 'weekly-five-chapters', week_start);
  END IF;
  IF weekly_worlds >= 2 THEN
    PERFORM public.award_faction_mission(NEW.user_id, season_row.id, slug, 'weekly-two-worlds', week_start);
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.record_faction_season_chapter() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_faction_daily_mission()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  season_row public.faction_seasons%ROWTYPE;
  slug text;
  week_start date;
  season_start_day date;
  active_days integer := 0;
BEGIN
  SELECT * INTO season_row
  FROM public.faction_seasons
  WHERE status = 'active' AND start_at <= now() AND end_at > now()
  ORDER BY start_at DESC LIMIT 1;
  IF NOT FOUND THEN RETURN NEW; END IF;

  SELECT faction_slug INTO slug FROM public.user_factions WHERE user_id = NEW.user_id;
  IF slug IS NULL THEN RETURN NEW; END IF;

  INSERT INTO public.faction_season_members (season_id, user_id, faction_slug)
  VALUES (season_row.id, NEW.user_id, slug)
  ON CONFLICT (season_id, user_id) DO NOTHING;
  INSERT INTO public.faction_season_scores (season_id, faction_slug)
  VALUES (season_row.id, slug)
  ON CONFLICT (season_id, faction_slug) DO NOTHING;

  PERFORM public.award_faction_mission(NEW.user_id, season_row.id, slug, 'daily-reading', NEW.read_on);

  week_start := date_trunc('week', NEW.read_on::timestamp)::date;
  season_start_day := (season_row.start_at AT TIME ZONE 'America/Sao_Paulo')::date;
  SELECT count(*)::integer INTO active_days
  FROM public.dragon_sequence_days d
  WHERE d.user_id = NEW.user_id
    AND d.read_on >= GREATEST(week_start, season_start_day)
    AND d.read_on <= NEW.read_on
    AND d.created_at >= season_row.start_at;

  IF active_days >= 4 THEN
    PERFORM public.award_faction_mission(NEW.user_id, season_row.id, slug, 'weekly-four-days', week_start);
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.record_faction_daily_mission() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.choose_faction(p_faction_slug text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  inserted_count integer := 0;
  season_row public.faction_seasons%ROWTYPE;
  today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  week_start date := date_trunc('week', (now() AT TIME ZONE 'America/Sao_Paulo'))::date;
  season_start_day date;
  weekly_chapters integer := 0;
  weekly_worlds integer := 0;
  active_days integer := 0;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.factions WHERE slug = p_faction_slug AND active) THEN RETURN false; END IF;

  INSERT INTO public.user_factions (user_id, faction_slug)
  VALUES (uid, p_faction_slug)
  ON CONFLICT (user_id) DO NOTHING;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;

  IF inserted_count = 0 THEN
    RETURN EXISTS (SELECT 1 FROM public.user_factions WHERE user_id = uid AND faction_slug = p_faction_slug);
  END IF;

  SELECT * INTO season_row
  FROM public.faction_seasons
  WHERE status = 'active' AND start_at <= now() AND end_at > now()
  ORDER BY start_at DESC LIMIT 1;

  IF FOUND THEN
    season_start_day := (season_row.start_at AT TIME ZONE 'America/Sao_Paulo')::date;

    INSERT INTO public.faction_season_members (season_id, user_id, faction_slug)
    VALUES (season_row.id, uid, p_faction_slug)
    ON CONFLICT (season_id, user_id) DO NOTHING;
    INSERT INTO public.faction_season_scores (season_id, faction_slug)
    VALUES (season_row.id, p_faction_slug)
    ON CONFLICT (season_id, faction_slug) DO NOTHING;

    IF EXISTS (SELECT 1 FROM public.dragon_sequence_days WHERE user_id = uid AND read_on = today AND created_at >= season_row.start_at) THEN
      PERFORM public.award_faction_mission(uid, season_row.id, p_faction_slug, 'daily-reading', today);
    END IF;

    SELECT count(DISTINCT cr.chapter_id)::integer, count(DISTINCT cr.manga_id)::integer
    INTO weekly_chapters, weekly_worlds
    FROM public.chapter_reads cr
    WHERE cr.user_id = uid
      AND cr.read_on >= GREATEST(week_start, season_start_day)
      AND cr.read_on <= today
      AND cr.read_at >= season_row.start_at;

    IF weekly_chapters >= 3 THEN
      PERFORM public.award_faction_mission(uid, season_row.id, p_faction_slug, 'weekly-three-chapters', week_start);
    END IF;
    IF weekly_chapters >= 5 THEN
      PERFORM public.award_faction_mission(uid, season_row.id, p_faction_slug, 'weekly-five-chapters', week_start);
    END IF;
    IF weekly_worlds >= 2 THEN
      PERFORM public.award_faction_mission(uid, season_row.id, p_faction_slug, 'weekly-two-worlds', week_start);
    END IF;

    SELECT count(*)::integer INTO active_days
    FROM public.dragon_sequence_days d
    WHERE d.user_id = uid
      AND d.read_on >= GREATEST(week_start, season_start_day)
      AND d.read_on <= today
      AND d.created_at >= season_row.start_at;
    IF active_days >= 4 THEN
      PERFORM public.award_faction_mission(uid, season_row.id, p_faction_slug, 'weekly-four-days', week_start);
    END IF;
  END IF;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.choose_faction(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.choose_faction(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.faction_mission_dashboard()
RETURNS TABLE (
  season_id uuid,
  season_name text,
  season_description text,
  season_start_at timestamptz,
  season_end_at timestamptz,
  my_faction_slug text,
  my_faction_name text,
  my_season_points integer,
  mission_key text,
  mission_title text,
  mission_description text,
  cadence text,
  target_count integer,
  reward_points integer,
  current_progress integer,
  completed boolean
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  week_start date := date_trunc('week', (now() AT TIME ZONE 'America/Sao_Paulo'))::date;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  RETURN QUERY
  SELECT
    s.id, s.name, s.description, s.start_at, s.end_at,
    uf.faction_slug, f.name, COALESCE(sm.contribution_points, 0),
    m.mission_key, m.title, m.description, m.cadence, m.target_count, m.reward_points,
    CASE
      WHEN m.cadence = 'daily' THEN
        CASE WHEN EXISTS (
          SELECT 1 FROM public.dragon_sequence_days d
          WHERE d.user_id = uid AND d.read_on = today AND d.created_at >= s.start_at
        ) THEN 1 ELSE 0 END
      WHEN m.mission_key = 'weekly-two-worlds' THEN LEAST(
        m.target_count,
        (SELECT count(DISTINCT cr.manga_id)::integer FROM public.chapter_reads cr
         WHERE cr.user_id = uid
           AND cr.read_on >= GREATEST(week_start, (s.start_at AT TIME ZONE 'America/Sao_Paulo')::date)
           AND cr.read_on <= today AND cr.read_at >= s.start_at)
      )
      WHEN m.mission_key = 'weekly-four-days' THEN LEAST(
        m.target_count,
        (SELECT count(*)::integer FROM public.dragon_sequence_days d
         WHERE d.user_id = uid
           AND d.read_on >= GREATEST(week_start, (s.start_at AT TIME ZONE 'America/Sao_Paulo')::date)
           AND d.read_on <= today AND d.created_at >= s.start_at)
      )
      ELSE LEAST(
        m.target_count,
        (SELECT count(DISTINCT cr.chapter_id)::integer FROM public.chapter_reads cr
         WHERE cr.user_id = uid
           AND cr.read_on >= GREATEST(week_start, (s.start_at AT TIME ZONE 'America/Sao_Paulo')::date)
           AND cr.read_on <= today AND cr.read_at >= s.start_at)
      )
    END,
    EXISTS (
      SELECT 1 FROM public.faction_mission_completions mc
      WHERE mc.season_id = s.id AND mc.user_id = uid AND mc.mission_key = m.mission_key
        AND mc.period_start = CASE WHEN m.cadence = 'daily' THEN today ELSE week_start END
    )
  FROM public.faction_seasons s
  CROSS JOIN public.faction_missions m
  LEFT JOIN public.user_factions uf ON uf.user_id = uid
  LEFT JOIN public.factions f ON f.slug = uf.faction_slug
  LEFT JOIN public.faction_season_members sm ON sm.season_id = s.id AND sm.user_id = uid
  WHERE s.status = 'active' AND s.start_at <= now() AND s.end_at > now() AND m.active
  ORDER BY m.sort_order;
END;
$$;

REVOKE ALL ON FUNCTION public.faction_mission_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.faction_mission_dashboard() TO authenticated;

CREATE OR REPLACE FUNCTION public.faction_my_season_rank()
RETURNS TABLE (
  season_id uuid,
  faction_slug text,
  contribution_points integer,
  faction_rank integer,
  faction_member_count integer,
  chapters_read integer
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  RETURN QUERY
  SELECT mine.season_id, mine.faction_slug, mine.contribution_points,
    (1 + (
      SELECT count(*)::integer
      FROM public.faction_season_members other_member
      WHERE other_member.season_id = mine.season_id
        AND other_member.faction_slug = mine.faction_slug
        AND (
          other_member.contribution_points > mine.contribution_points
          OR (other_member.contribution_points = mine.contribution_points AND other_member.chapters_read > mine.chapters_read)
          OR (other_member.contribution_points = mine.contribution_points
            AND other_member.chapters_read = mine.chapters_read
            AND (other_member.joined_at < mine.joined_at
              OR (other_member.joined_at = mine.joined_at AND other_member.user_id < mine.user_id)))
        )
    ))::integer,
    (SELECT count(*)::integer FROM public.faction_season_members all_members
      WHERE all_members.season_id = mine.season_id AND all_members.faction_slug = mine.faction_slug),
    mine.chapters_read
  FROM public.faction_season_members mine
  JOIN public.faction_seasons season ON season.id = mine.season_id
  WHERE mine.user_id = uid AND season.status = 'active'
    AND season.start_at <= now() AND season.end_at > now()
  ORDER BY season.start_at DESC
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.faction_my_season_rank() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.faction_my_season_rank() TO authenticated;
