-- A hidden class is a separate distinction. It never changes RPG skills or grants currency.
CREATE TABLE public.reader_awakenings (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY(user_id,achievement_id)
);
CREATE UNIQUE INDEX reader_one_active ON public.reader_awakenings(user_id) WHERE active;
ALTER TABLE public.reader_awakenings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reader_awakenings FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.eternal_system(p_activate text DEFAULT NULL)
RETURNS TABLE(code text,accepted boolean,equipped boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  uid uuid := auth.uid();
  target uuid;
  milestones text[] := ARRAY['primeiro-capitulo','leitor-curioso','leitor-frequente',
    'leitor-incansavel','mestre-da-leitura','lenda-da-leitura'];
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
-- Return the highest milestone awarded in this read, even when Realtime is offline.
CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  result jsonb;
  milestone text;
BEGIN
  result := public.record_chapter_read_result(p_chapter);
  IF result->>'chapter_added'='true' THEN
    SELECT a.slug INTO milestone
    FROM public.user_achievements u JOIN public.achievements a ON a.id=u.achievement_id
    WHERE u.user_id=auth.uid() AND u.unlocked_at>=transaction_timestamp()
      AND a.slug IN ('primeiro-capitulo','leitor-curioso','leitor-frequente',
        'leitor-incansavel','mestre-da-leitura','lenda-da-leitura')
    ORDER BY a.goal DESC LIMIT 1;
    IF milestone IS NOT NULL THEN
      result := result || jsonb_build_object('awakening',milestone);
    END IF;
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;
