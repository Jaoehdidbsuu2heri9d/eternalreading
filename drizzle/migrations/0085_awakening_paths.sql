CREATE FUNCTION public.awakening_codes() RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
  SELECT ARRAY[
    'primeiro-capitulo', 'leitor-curioso', 'leitor-frequente',
    'leitor-incansavel', 'mestre-da-leitura', 'lenda-da-leitura',
    'primeira-obra', 'maratonista', 'começo-da-jornada',
    'em-chamas', 'leitor-dedicado', 'determinação',
    'lenda-da-sequencia', 'imparavel', 'primeiro-favorito',
    'colecionador-favoritos', 'grande-acervo', 'biblioteca-particular',
    'curador-eterno', 'sem-preconceito', 'multiverso',
    'explorador-eterno', 'primeiro-comentario', 'conversador',
    'voz-da-comunidade', 'presença', 'influencia-eterna',
    'querido-pela-comunidade', 'primeiro-evento', 'veterano-eventos',
    'competidor', 'campeao', 'cacador-recompensas',
    'lenda-dos-eventos', 'primeiro-estilo', 'personalizado',
    'colecionador-cosmeticos', 'fashionista-eterno', 'cacador-de-raridades',
    'tesouro-mitico', 'arsenal-eterno', 'level-10',
    'level-25', 'level-50', 'explorador-25',
    'colecionador-mundos'
  ]::text[]
$$;
REVOKE ALL ON FUNCTION public.awakening_codes() FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.eternal_system(p_activate text DEFAULT NULL)
RETURNS TABLE(code text,accepted boolean,equipped boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  uid uuid := auth.uid();
  target uuid;
  milestones text[] := public.awakening_codes();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  IF p_activate IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,84));
    IF p_activate <> '' THEN
      SELECT a.id INTO target FROM public.achievements a
      JOIN public.user_achievements u ON u.achievement_id=a.id
      WHERE u.user_id=uid AND a.slug=p_activate AND a.slug=ANY(milestones);
      IF target IS NULL THEN RAISE EXCEPTION 'Condição de despertar não cumprida.'; END IF;
    END IF;
    UPDATE public.reader_awakenings SET active=false WHERE user_id=uid AND active;
    IF target IS NOT NULL THEN
      INSERT INTO public.reader_awakenings(user_id,achievement_id) VALUES(uid,target)
      ON CONFLICT(user_id,achievement_id) DO UPDATE SET active=true;
    END IF;
  END IF;
  RETURN QUERY
    SELECT a.slug::text, r.accepted_at IS NOT NULL, coalesce(r.active,false)
    FROM public.user_achievements u JOIN public.achievements a ON u.achievement_id=a.id
    LEFT JOIN public.reader_awakenings r ON r.user_id=u.user_id AND r.achievement_id=a.id
    WHERE u.user_id=uid AND a.slug=ANY(milestones);
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.eternal_system(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_system(text) TO authenticated;
--> statement-breakpoint
-- Return all milestones awarded in this read, even when Realtime is offline.
CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  result jsonb;
  unlocks text[];
BEGIN
  result := public.record_chapter_read_result(p_chapter);
  IF result->>'chapter_added'='true' THEN
    SELECT array_agg(a.slug ORDER BY a.goal DESC,a.slug) INTO unlocks
    FROM public.user_achievements u JOIN public.achievements a ON a.id=u.achievement_id
    WHERE u.user_id=auth.uid() AND u.unlocked_at>=transaction_timestamp()
      AND a.slug=ANY(public.awakening_codes());
    IF unlocks IS NOT NULL THEN
      result := result || jsonb_build_object('awakening',unlocks[1],'awakenings',unlocks);
    END IF;
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;
