-- No row means no launch. Only a future migration should set the São Paulo date.
-- The finale, beta archive and founder eligibility keep the original cutoff.
CREATE TABLE era.launch_calendar (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 starts_on date NOT NULL CHECK (starts_on > date '2026-12-31' AND isfinite(starts_on))
);
ALTER TABLE era.launch_calendar ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON era.launch_calendar FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.eternal_launch(action text DEFAULT 'view') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 u uuid:=auth.uid();
 cutoff constant timestamptz:='2026-12-31 00:00 America/Sao_Paulo';
 launch_day date:=(SELECT starts_on FROM era.launch_calendar);
 opening timestamptz:=launch_day::timestamp AT TIME ZONE 'America/Sao_Paulo';
 stamp timestamptz:=clock_timestamp();
 d int:=(stamp AT TIME ZONE 'America/Sao_Paulo')::date - launch_day + 1;
 serial_no int; reads bigint:=0; prize int; prefix text:='launch-v1:'||u::text||':';
BEGIN
 IF u IS NULL OR NOT EXISTS(SELECT FROM public.profiles WHERE id=u) THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 IF launch_day IS NULL THEN
   IF action IS DISTINCT FROM 'view' THEN RAISE EXCEPTION 'Aguarde o lançamento.'; END IF;
   -- Older clients hide the ribbon for days outside the seven-day window.
   RETURN jsonb_build_object('day',8,'paused',true);
 END IF;
 IF d<1 THEN
   IF action IS DISTINCT FROM 'view' THEN RAISE EXCEPTION 'Aguarde o lançamento.'; END IF;
   RETURN jsonb_build_object('day',0,'seconds',ceil(extract(epoch FROM opening-stamp)));
 END IF;
 IF NOT EXISTS(SELECT FROM public.launch_seal) THEN
   INSERT INTO public.launch_seal VALUES(true) ON CONFLICT DO NOTHING;
   IF FOUND THEN
     IF (SELECT count(*) FROM public.cosmetics WHERE collection_slug='first-dawn' AND active AND NOT in_shop
         AND coin_price IS NULL AND availability='exclusive' AND slug='first-dawn-'||kind)<>8
     THEN RAISE EXCEPTION 'Coleção incompleta.'; END IF;
     WITH founders AS (
       SELECT a.id,row_number() OVER(ORDER BY a.created_at,a.id)::int AS n
       FROM auth.users a JOIN public.profiles p ON p.id=a.id WHERE a.created_at<cutoff
     )
     INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source,edition_no)
       SELECT f.id,c.id,false,'beta_v1',CASE WHEN c.kind='frame' THEN f.n END
       FROM founders f CROSS JOIN public.cosmetics c
       WHERE c.collection_slug='first-dawn' AND c.slug='first-dawn-'||c.kind
       ON CONFLICT(user_id,cosmetic_id) DO UPDATE SET edition_no=excluded.edition_no,source='beta_v1';
   END IF;
 END IF;
 SELECT a.edition_no INTO serial_no FROM public.user_cosmetics a JOIN public.cosmetics c ON c.id=a.cosmetic_id
 WHERE a.user_id=u AND c.slug='first-dawn-frame' AND a.source='beta_v1';
 IF d<=7 THEN
   SELECT count(*) INTO reads FROM (SELECT 1 FROM public.chapter_reads
    WHERE read_on>=launch_day AND read_on<launch_day+7 LIMIT 1000) x;
 END IF;
 IF action IS DISTINCT FROM 'view' THEN
   IF d>7 THEN RAISE EXCEPTION 'Evento encerrado.'; END IF;
   prize:=CASE
     WHEN action='beta' AND serial_no IS NOT NULL THEN 30
     WHEN action='launch' THEN 20
     WHEN action='day-'||d THEN (ARRAY[2,3,4,5,6,7,10])[d]
     WHEN action='goal-100' AND reads>=100 THEN 5
     WHEN action='goal-500' AND reads>=500 THEN 10
     WHEN action='goal-1000' AND reads>=1000 THEN 15 END;
   IF prize IS NULL THEN RAISE EXCEPTION 'Recompensa indisponível.'; END IF;
   PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
   IF EXISTS(SELECT FROM public.coin_transactions WHERE ref=prefix||action) THEN
     RAISE EXCEPTION 'Recompensa já recebida.';
   END IF;
   PERFORM public.coins_apply(u,prize,'event','Eternal 1.0 · '||action,prefix||action,NULL,NULL);
 END IF;
 RETURN jsonb_build_object('day',d,'number',serial_no,'reads',reads,'amount',prize,
   'claimed',ARRAY(SELECT substr(ref,length(prefix)+1) FROM public.coin_transactions
                    WHERE user_id=u AND ref LIKE prefix||'%'));
END $$;
REVOKE ALL ON FUNCTION public.eternal_launch(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_launch(text) TO authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION era.legacy(u uuid, action text, code_in text, term text) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE cutoff constant timestamptz:='2026-12-31 00:00 America/Sao_Paulo';
 launch_day date:=(SELECT starts_on FROM era.launch_calendar);
 opening timestamptz:=launch_day::timestamp AT TIME ZONE 'America/Sao_Paulo';
 age_days int:= (now() AT TIME ZONE 'America/Sao_Paulo')::date-launch_day;
 boss anomaly.events; attacks int; bonus int; chapters int; days int; books int;
 lev int; stars int; chest int; archive jsonb; pioneers jsonb; wall jsonb; winner boolean; unlocked int;
BEGIN
 PERFORM era.seal();
 IF now()>=cutoff-interval '24 hours' AND now()<cutoff THEN PERFORM anomaly.open_event(false); END IF;
 SELECT * INTO boss FROM anomaly.events WHERE finale;
 SELECT hits INTO attacks FROM anomaly.contributions WHERE uid=u AND encounter=boss.id;
 attacks:=coalesce(attacks,0);
 winner:=coalesce(boss.hp=0 AND NOT boss.cancelled,false);
 SELECT level INTO lev FROM public.profiles WHERE id=u;
 IF age_days BETWEEN 0 AND 6 THEN
  SELECT count(*),count(DISTINCT read_on),count(DISTINCT manga_id)
  INTO chapters,days,books FROM public.chapter_reads WHERE user_id=u AND read_on BETWEEN launch_day AND launch_day+6;
 END IF;
 SELECT count(*) INTO unlocked FROM public.chapter_reads WHERE user_id=u;
 stars:=CASE WHEN lev>=100 THEN least(5,1+unlocked/500) ELSE 0 END;
 IF action='prestige' THEN
  IF stars=0 THEN RAISE EXCEPTION 'Nível 100 necessário'; END IF;
  INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
    SELECT u,c.id,false,'era_ascent' FROM public.cosmetics c
    WHERE c.collection_slug='era-ascent' AND c.active AND c.availability='exclusive' AND NOT c.in_shop
      AND c.slug IN (SELECT 'era-star-'||n||'-'||c.kind FROM generate_series(1,stars) n)
    ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
 ELSIF action='claim' THEN
  IF age_days IS NULL OR age_days NOT BETWEEN 0 AND 6 THEN RAISE EXCEPTION 'Fora da semana de lançamento'; END IF;
  bonus:=CASE
   WHEN code_in='victory' AND winner THEN 5
   WHEN code_in='final' AND attacks>0 THEN CASE WHEN attacks>=15 THEN 12 WHEN attacks>=5 THEN 7 ELSE 3 END
   WHEN code_in='welcome' AND EXISTS(SELECT FROM auth.users WHERE id=u AND created_at>=cutoff) THEN 5
   WHEN code_in='first' AND chapters>=1 THEN 2
   WHEN code_in='explore' AND books>=3 THEN 4
   WHEN code_in='return' AND days>=3 THEN 6
   WHEN code_in='marathon' AND chapters>=20 THEN 8 END;
  IF bonus IS NULL THEN RAISE EXCEPTION 'Objetivo pendente'; END IF;
  INSERT INTO era.rewards VALUES(u,code_in) ON CONFLICT DO NOTHING;
  IF FOUND THEN
   IF public.coins_apply(u,bonus,'event','Primeira era · '||code_in,'era:'||code_in||':'||u,NULL,NULL) IS NULL THEN RAISE EXCEPTION 'Crédito indisponível'; END IF;
   chest:=bonus;
  END IF;
 END IF;
 IF age_days>=0 THEN
  SELECT to_jsonb(r)-'uid'||jsonb_build_object('username',p.username,'serial',uc.edition_no)
  INTO archive FROM era.records r JOIN public.profiles p ON p.id=r.uid
  LEFT JOIN public.user_cosmetics uc ON uc.user_id=r.uid AND uc.cosmetic_id=(SELECT id FROM public.cosmetics WHERE slug='first-dawn-frame')
  WHERE r.uid=u;
  SELECT jsonb_agg(t) INTO wall FROM (
    SELECT p.username,r.position,r.chapters FROM era.records r JOIN public.profiles p ON p.id=r.uid
    WHERE term='' OR lower(p.username)=lower(term) ORDER BY r.position,r.joined,r.uid LIMIT 50
  ) t;
  SELECT jsonb_agg(t) INTO pioneers FROM (
   SELECT p.username,min(r.read_at) moment FROM public.chapter_reads r JOIN public.profiles p ON p.id=r.user_id
   WHERE r.read_at>=opening AND r.read_at<opening+interval '7 days' GROUP BY p.id,p.username ORDER BY moment,p.id LIMIT 20
  ) t;
 END IF;
 RETURN jsonb_build_object('day',coalesce(age_days+1,0),'paused',launch_day IS NULL,
 'finalEnded',now()>=cutoff,'finalToday',now()>=cutoff-interval '24 hours' AND now()<cutoff,
 'archive',archive,'wall',coalesce(wall,'[]'),'pioneers',coalesce(pioneers,'[]'),
 'level',lev,'total',unlocked,'stars',stars,'owned',(SELECT count(*) FROM public.user_cosmetics a JOIN public.cosmetics c ON c.id=a.cosmetic_id WHERE a.user_id=u AND c.collection_slug='era-ascent' AND c.kind='frame'),
 'reads',coalesce(chapters,0),'books',coalesce(books,0),'days',coalesce(days,0),'amount',coalesce(chest,0),'claimed',ARRAY(SELECT code FROM era.rewards WHERE uid=u),
 'newcomer',EXISTS(SELECT FROM auth.users WHERE id=u AND created_at>=cutoff),
 'boss',CASE WHEN boss.id IS NOT NULL THEN jsonb_build_object('id',boss.id,'won',winner,'hits',attacks,'fighters',boss.fighters,'hp',boss.hp,'max',boss.maximum,'cancelled',boss.cancelled) END);
END $$;
