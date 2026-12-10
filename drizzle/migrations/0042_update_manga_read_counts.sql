WITH read_counts AS (
  SELECT manga_id, count(*)::integer AS reads
  FROM public.chapter_reads
  GROUP BY manga_id
)
UPDATE public.manga AS m
SET views = GREATEST(m.views, rc.reads)
FROM read_counts AS rc
WHERE rc.manga_id = m.id;

CREATE OR REPLACE FUNCTION public.record_chapter_read(p_chapter uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  m uuid;
  chapter_added integer := 0;
  day_added integer := 0;
  session_consumed integer := 0;
  v_xp integer;
  h integer;
  today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  SELECT c.manga_id INTO m
  FROM public.chapters c
  JOIN public.manga g ON g.id = c.manga_id
  WHERE c.id = p_chapter
    AND c.deleted_at IS NULL
    AND c.status = 'published'
    AND g.published
    AND g.deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM public.chapter_pages pg WHERE pg.chapter_id = c.id);
  IF m IS NULL THEN RETURN false; END IF;

  -- Consumir atomicamente uma sessão iniciada há pelo menos 8 segundos.
  DELETE FROM public.chapter_read_sessions s
  WHERE s.user_id = uid
    AND s.chapter_id = p_chapter
    AND s.started_at <= now() - interval '8 seconds';
  GET DIAGNOSTICS session_consumed = ROW_COUNT;
  IF session_consumed = 0 THEN RETURN false; END IF;

  -- Cada data brasileira rende 10 pontos, inclusive quando o capítulo já foi lido.
  INSERT INTO public.dragon_sequence_days (user_id, read_on, points_awarded)
  VALUES (uid, today, 10)
  ON CONFLICT (user_id, read_on) DO NOTHING;
  GET DIAGNOSTICS day_added = ROW_COUNT;

  -- XP, visualização e contagem vitalícia ocorrem uma única vez por capítulo.
  INSERT INTO public.chapter_reads (user_id, chapter_id, manga_id)
  VALUES (uid, p_chapter, m)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS chapter_added = ROW_COUNT;

  IF chapter_added > 0 THEN
    UPDATE public.manga
    SET views = views + 1
    WHERE id = m;

    UPDATE public.profiles
    SET xp = xp + 10,
        level = GREATEST(1, floor(sqrt((xp + 10) / 100.0))::int + 1)
    WHERE id = uid
    RETURNING xp INTO v_xp;

    IF v_xp IS NOT NULL THEN
      INSERT INTO public.xp_history (user_id, amount, balance_after, source, reason)
      VALUES (uid, 10, v_xp, 'reading', 'Capítulo lido');
    END IF;
  END IF;

  IF day_added > 0 THEN
    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (
      uid,
      'Fagulha ganhou 10 pontos!',
      'Você concluiu uma leitura hoje e ajudou seu Dragãozinho a evoluir.',
      '/sequencia'
    );
  END IF;

  h := extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo')::int;
  IF chapter_added > 0 AND h = 3 THEN
    INSERT INTO public.secret_discoveries (user_id, key)
    VALUES (uid, 'madrugada')
    ON CONFLICT DO NOTHING;
  END IF;

  IF chapter_added > 0 OR day_added > 0 THEN
    PERFORM public.evaluate_achievements(uid, ARRAY['leitura','sequencia','exploracao','secreta']);
  END IF;

  -- true significa que a leitura foi validada; XP continua protegido pelo chapter_added.
  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.record_chapter_read(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read(uuid) TO authenticated;