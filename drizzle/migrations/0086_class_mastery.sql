ALTER TABLE public.reader_awakenings
  ADD COLUMN branch text NOT NULL DEFAULT '' CHECK(branch IN ('','sage','fortune')),
  ADD COLUMN chapters integer NOT NULL DEFAULT 0,
  ADD COLUMN works integer NOT NULL DEFAULT 0,
  ADD COLUMN mastery integer NOT NULL DEFAULT 0 CHECK(mastery BETWEEN 0 AND 2);
--> statement-breakpoint
CREATE TABLE public.class_read_receipts(
  person uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chapter uuid NOT NULL, work uuid NOT NULL, badge uuid NOT NULL,
  day date NOT NULL, PRIMARY KEY(person,chapter)
);
CREATE INDEX class_daily ON public.class_read_receipts(person,day);
CREATE INDEX class_works ON public.class_read_receipts(person,badge,work);
ALTER TABLE public.class_read_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.class_read_receipts FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Stable per-class mission targets, independent of the display order.
CREATE FUNCTION public.class_targets(p_code text)
RETURNS TABLE(books int,pages int,skill int) LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT 1+n/8,5+n%8,n%3 FROM (SELECT array_position(public.awakening_codes(),p_code)-1 n) s
$$;
REVOKE ALL ON FUNCTION public.class_targets(text) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.class_progress(p_branch text DEFAULT NULL,p_code text DEFAULT NULL)
RETURNS TABLE(code text,branch text,mastery int,chapters int,works int,books int,pages int,skill int,used int)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 IF p_branch IS NOT NULL THEN
   IF p_branch NOT IN ('sage','fortune') THEN RAISE EXCEPTION 'Subclasse inválida.'; END IF;
   PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,84));
   UPDATE public.reader_awakenings r SET branch=p_branch
   FROM public.achievements a JOIN public.user_achievements u ON u.achievement_id=a.id
   WHERE r.user_id=uid AND u.user_id=uid AND r.achievement_id=a.id AND a.slug=p_code
     AND r.active AND r.mastery>=1;
   IF NOT FOUND THEN RAISE EXCEPTION 'Confira a classe ativa e conclua a primeira missão.'; END IF;
 END IF;
 RETURN QUERY SELECT a.slug::text,r.branch,r.mastery,r.chapters,r.works,t.books,t.pages,t.skill,
   (SELECT least(10,count(*))::int FROM public.class_read_receipts
    WHERE person=uid AND day=(now() AT TIME ZONE 'America/Sao_Paulo')::date)
 FROM public.reader_awakenings r JOIN public.achievements a ON a.id=r.achievement_id
 JOIN public.user_achievements u ON u.achievement_id=a.id AND u.user_id=r.user_id
 CROSS JOIN LATERAL public.class_targets(a.slug) t
 WHERE r.user_id=uid AND r.active;
END $$;
REVOKE ALL ON FUNCTION public.class_progress(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.class_progress(text,text) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.class_badges(p_users uuid[])
RETURNS TABLE(person uuid,code text,branch text,mastery int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.user_id,a.slug::text,r.branch,r.mastery
 FROM public.reader_awakenings r JOIN public.achievements a ON a.id=r.achievement_id
 JOIN public.user_achievements u ON u.achievement_id=a.id AND u.user_id=r.user_id
 WHERE auth.uid() IS NOT NULL AND r.active AND r.user_id=ANY(p_users[1:200])
$$;
REVOKE ALL ON FUNCTION public.class_badges(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.class_badges(uuid[]) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.class_read_bonus(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); item record; title_id uuid; fresh boolean; today date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
 n int; w int; tier int; dx int:=0; dc int:=0; balance int;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,84));
 SELECT r.*,a.slug,t.* INTO item FROM public.reader_awakenings r
 JOIN public.achievements a ON a.id=r.achievement_id
 JOIN public.user_achievements u ON u.user_id=r.user_id AND u.achievement_id=a.id
 CROSS JOIN LATERAL public.class_targets(a.slug) t
 WHERE r.user_id=uid AND r.active FOR UPDATE OF r;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT manga_id INTO title_id FROM public.chapter_reads WHERE user_id=uid AND chapter_id=p_chapter;
 IF title_id IS NULL THEN RETURN NULL; END IF;
 fresh:=NOT EXISTS(SELECT FROM public.class_read_receipts WHERE person=uid AND badge=item.achievement_id AND work=title_id);
 INSERT INTO public.class_read_receipts VALUES(uid,p_chapter,title_id,item.achievement_id,today)
 ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN NULL; END IF;
 n:=item.chapters+1; w:=item.works+fresh::int;
 tier:=CASE WHEN n>=item.pages*3 AND w>=item.books*2 THEN 2
            WHEN n>=item.pages AND w>=item.books THEN 1 ELSE 0 END;
 UPDATE public.reader_awakenings SET chapters=n,works=w,mastery=tier
 WHERE user_id=uid AND achievement_id=item.achievement_id;
 IF NOT EXISTS(SELECT FROM public.class_read_receipts WHERE person=uid AND day=today OFFSET 10) THEN
   dx:=1+item.mastery+2*(item.branch='sage')::int;
   dc:=1+(item.branch='fortune')::int;
   IF item.skill=0 AND n%3=0 THEN dx:=dx+3;
   ELSIF item.skill=1 AND n%5=0 THEN dc:=dc+2;
   ELSIF item.skill=2 AND fresh THEN dx:=dx+2;
   END IF;
   IF public.coins_apply(uid,dc,'event','Eternal System · '||item.slug,
      'class:'||uid||':'||p_chapter,NULL,NULL) IS NULL THEN RAISE EXCEPTION 'Crédito duplicado.'; END IF;
   UPDATE public.profiles SET xp=xp+dx,level=greatest(level,floor(sqrt((xp+dx)/100.0))::int+1)
    WHERE id=uid RETURNING xp INTO STRICT balance;
   INSERT INTO public.xp_history(user_id,amount,balance_after,source,reason)
    VALUES(uid,dx,balance,'reading','Eternal System · '||item.slug);
 END IF;
 RETURN jsonb_build_object('xp',dx,'coins',dc,'tier',tier,'evolved',tier>item.mastery,'code',item.slug);
END $$;
REVOKE ALL ON FUNCTION public.class_read_bonus(uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  result jsonb;
  unlocks text[];
  bonus jsonb;
BEGIN
  result := public.record_chapter_read_result(p_chapter);
  IF result->>'chapter_added'='true' THEN
    bonus:=public.class_read_bonus(p_chapter);
    IF bonus IS NOT NULL THEN result:=result||jsonb_build_object('class_bonus',bonus); END IF;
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
