-- Opt-in votes only. library_entries.rating was promised to be private.
CREATE TABLE public.work_votes (
  manga_id uuid NOT NULL REFERENCES public.manga(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stars smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
  PRIMARY KEY (manga_id, user_id)
);
ALTER TABLE public.work_votes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.work_votes FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- NULL reads the summary, zero retracts the caller's vote.
CREATE FUNCTION public.work_rating(p_work uuid, p_stars integer DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  reader uuid := auth.uid();
  eligible boolean;
BEGIN
  IF reader IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  IF NOT EXISTS (SELECT FROM public.manga WHERE id=p_work AND published AND deleted_at IS NULL)
  THEN RAISE EXCEPTION 'Obra indisponível.'; END IF;

  eligible := EXISTS (SELECT FROM public.chapter_reads WHERE user_id=reader AND manga_id=p_work);
  IF p_stars = 0 THEN
    DELETE FROM public.work_votes WHERE manga_id=p_work AND user_id=reader;
  ELSIF p_stars IS NOT NULL THEN
    IF p_stars NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'Nota inválida.'; END IF;
    IF NOT eligible THEN RAISE EXCEPTION 'Conclua um capítulo desta obra para avaliar.'; END IF;
    INSERT INTO public.work_votes(manga_id,user_id,stars) VALUES(p_work,reader,p_stars)
      ON CONFLICT (manga_id,user_id) DO UPDATE SET stars=excluded.stars
      WHERE work_votes.stars<>excluded.stars;
  END IF;

  RETURN (SELECT jsonb_build_object(
    'average',round(avg(stars),1), 'votes',count(*),
    'mine',max(stars) FILTER (WHERE user_id=reader), 'eligible',eligible
  ) FROM public.work_votes WHERE manga_id=p_work);
END $$;
REVOKE ALL ON FUNCTION public.work_rating(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.work_rating(uuid,integer) TO authenticated;
