-- Gameplay consumes the existing validated chapter ledger. No client-supplied scores.
CREATE TABLE public.rpg_players(
 player uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
 role_name text NOT NULL CHECK(role_name IN ('monarch','mage','assassin','paladin','necromancer')),
 skills text[] NOT NULL DEFAULT '{}', stars integer NOT NULL DEFAULT 0,
 daily date, weekly date, boss date, secret boolean NOT NULL DEFAULT false,
 honor text NOT NULL DEFAULT ''
);
CREATE TABLE public.rpg_raids(
 week date, player uuid REFERENCES auth.users ON DELETE CASCADE,
 attacker text NOT NULL, defender text NOT NULL, damage integer NOT NULL,
 PRIMARY KEY(week,player)
);
CREATE INDEX rpg_world_week ON public.chapter_reads(read_on);
ALTER TABLE public.rpg_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rpg_raids ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rpg_players, public.rpg_raids FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.rpg_card(p_user uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('role',role_name,'skills',skills,'honor',honor,'stage',
 (SELECT count(*) FROM unnest(ARRAY[10,50,200]) n WHERE n<=
 (SELECT count(*) FROM public.chapter_reads WHERE user_id=p_user)))
 FROM public.rpg_players WHERE player=p_user AND auth.uid() IS NOT NULL
$$;
--> statement-breakpoint
CREATE FUNCTION public.rpg_hub(p_action text DEFAULT 'view',p_code text DEFAULT '') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 u uuid:=auth.uid(); d date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
 w date:=date_trunc('week',d::timestamp)::date;
 hero public.rpg_players%ROWTYPE; lifetime int; today int; recent int; variety int; world bigint;
 clan text; rival text; rival_name text; taken int; earned int; available int; reward integer:=0;
 req text; strike int;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'login required'; END IF;
 IF p_action='class' THEN
   INSERT INTO public.rpg_players(player,role_name) VALUES(u,p_code)
   ON CONFLICT(player) DO UPDATE SET role_name=excluded.role_name;
 END IF;
 IF p_action<>'view' THEN PERFORM 1 FROM public.rpg_players WHERE player=u FOR UPDATE; END IF;
 SELECT * INTO hero FROM public.rpg_players WHERE player=u;
 IF hero.player IS NULL AND p_action<>'view' THEN RAISE EXCEPTION 'choose class'; END IF;
 SELECT count(*),count(*) FILTER(WHERE read_on=d),count(*) FILTER(WHERE read_on BETWEEN w AND d),
 count(DISTINCT manga_id) FILTER(WHERE read_on BETWEEN w AND d)
 INTO lifetime,today,recent,variety FROM public.chapter_reads WHERE user_id=u;
 SELECT count(*) INTO world FROM public.chapter_reads WHERE read_on BETWEEN w AND d;
 SELECT m.faction_slug INTO clan FROM public.user_factions m WHERE m.user_id=u;
 IF clan IS NOT NULL THEN
   SELECT a.opponent,b.name INTO rival,rival_name FROM public.guild_war() a
   JOIN public.factions b ON b.slug=a.opponent WHERE a.slug=clan;
   SELECT coalesce(sum(score),0) INTO earned FROM public.guild_weeks WHERE person=u AND slug=clan AND week=w;
   SELECT damage INTO taken FROM public.rpg_raids WHERE player=u AND week=w;
   strike:=least(earned, recent*10,300);
 END IF;
 available:=1+least(6,lifetime/5)+coalesce(hero.stars,0)-coalesce(cardinality(hero.skills),0);
 IF p_action='skill' THEN
   req:=CASE p_code WHEN 'aura' THEN 'sigil' WHEN 'halo' THEN 'aura' WHEN 'shine' THEN 'rune' WHEN 'stars' THEN 'shine' END;
   IF available<1 OR p_code IS NULL OR p_code NOT IN ('sigil','aura','halo','rune','shine','stars')
      OR p_code=ANY(hero.skills) OR (req IS NOT NULL AND NOT req=ANY(hero.skills))
      THEN RAISE EXCEPTION 'invalid skill'; END IF;
   hero.skills:=array_append(hero.skills,p_code);
   available:=available-1;
 ELSIF p_action='claim' THEN
   IF p_code='daily' AND today>=3 AND hero.daily IS DISTINCT FROM d THEN hero.daily:=d; reward:=1;
   ELSIF p_code='weekly' AND recent>=15 AND hero.weekly IS DISTINCT FROM w THEN hero.weekly:=w; reward:=2;
   ELSIF p_code='secret' AND variety>=5 AND NOT hero.secret THEN hero.secret:=true; reward:=2;
   ELSIF p_code='boss' AND world>=500 AND recent>0 AND hero.boss IS DISTINCT FROM w THEN hero.boss:=w; reward:=2;
   ELSE RAISE EXCEPTION 'mission unavailable'; END IF;
   hero.stars:=hero.stars+reward; available:=available+reward;
 ELSIF p_action='raid' THEN
   IF rival IS NULL OR rival<>p_code OR p_code IS NULL OR strike<1 OR taken IS NOT NULL THEN RAISE EXCEPTION 'invasion unavailable'; END IF;
   INSERT INTO public.rpg_raids VALUES(w,u,clan,rival,strike);
   taken:=strike;
 ELSIF p_action='honor' THEN
   IF p_code='' OR (p_code='secret' AND hero.secret) OR (p_code='boss' AND hero.boss IS NOT NULL)
     OR (p_code='weekly' AND hero.weekly IS NOT NULL)
     OR (p_code='raid' AND EXISTS(SELECT FROM public.rpg_raids WHERE player=u))
   THEN hero.honor:=p_code; ELSE RAISE EXCEPTION 'locked title'; END IF;
 ELSIF p_action NOT IN ('view','class') THEN RAISE EXCEPTION 'unknown action'; END IF;
 IF p_action NOT IN ('view','class') THEN
   UPDATE public.rpg_players SET skills=hero.skills,stars=hero.stars,daily=hero.daily,
   weekly=hero.weekly,boss=hero.boss,secret=hero.secret,honor=hero.honor WHERE player=u;
 END IF;
 RETURN jsonb_build_object('role',hero.role_name,'skills',coalesce(hero.skills,'{}'),'honor',hero.honor,
 'points',available,'total',lifetime,'today',today,'week',recent,'variety',variety,'world',world,
 'cycle',w,'daily',hero.daily=d,'weekly',hero.weekly=w,'boss',hero.boss=w,'secret',hero.secret,
 'titles',array_remove(ARRAY[CASE WHEN hero.secret THEN 'secret' END,CASE WHEN hero.boss IS NOT NULL THEN 'boss' END,
 CASE WHEN hero.weekly IS NOT NULL THEN 'weekly' END,CASE WHEN EXISTS(SELECT FROM public.rpg_raids WHERE player=u) THEN 'raid' END],NULL),
 'guild',clan,'opponent',rival,'opponentName',rival_name,'strike',strike,'sent',taken,
 'previous',(SELECT jsonb_build_object('against',f.name,'score',sum(a.damage),
    'defense',(SELECT coalesce(sum(b.damage),0) FROM public.rpg_raids b WHERE b.week=w-7 AND b.attacker=a.defender AND b.defender=clan))
    FROM public.rpg_raids a JOIN public.factions f ON f.slug=a.defender WHERE a.week=w-7 AND a.attacker=clan
    GROUP BY a.defender,f.name ORDER BY sum(a.damage) DESC LIMIT 1),
 'attack',(SELECT coalesce(sum(damage),0) FROM public.rpg_raids WHERE week=w AND attacker=clan AND defender=rival),
 'defense',(SELECT coalesce(sum(damage),0) FROM public.rpg_raids WHERE week=w AND attacker=rival AND defender=clan));
END $$;
--> statement-breakpoint
-- Latest reader activity and rate-limited, classified faults. No URLs, messages or stack traces.
CREATE TABLE public.reader_signals(
 person uuid REFERENCES auth.users ON DELETE CASCADE, kind text, chapter uuid REFERENCES public.chapters ON DELETE CASCADE,
 page_no integer, seen timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(person,kind)
);
CREATE INDEX reader_signals_time ON public.reader_signals(seen);
CREATE TABLE public.upload_totals(day date PRIMARY KEY, original bigint, stored bigint, files bigint);
ALTER TABLE public.reader_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upload_totals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reader_signals,public.upload_totals FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.reader_signal(p_kind text,p_chapter uuid DEFAULT NULL,p_page integer DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR p_kind IS NULL OR p_kind NOT IN ('active','image','sync','script','promise') THEN RETURN; END IF;
 IF p_kind IN ('active','image','sync') AND NOT EXISTS(SELECT FROM public.chapters c WHERE c.id=p_chapter AND c.status='published' AND c.published_at<=now() AND c.deleted_at IS NULL) THEN RETURN; END IF;
 IF p_kind='image' AND NOT EXISTS(SELECT FROM public.chapter_pages WHERE chapter_id=p_chapter AND page_number=p_page) THEN RETURN; END IF;
 INSERT INTO public.reader_signals VALUES(auth.uid(),p_kind,p_chapter,p_page,now())
 ON CONFLICT(person,kind) DO UPDATE SET seen=now(),chapter=excluded.chapter,page_no=excluded.page_no
 WHERE public.reader_signals.seen<now()-interval '10 seconds';
END $$;
--> statement-breakpoint
CREATE FUNCTION public.record_upload(p_original bigint,p_stored bigint,p_files int) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) OR p_stored IS NULL OR p_original IS NULL OR p_files IS NULL
 OR p_stored<=0 OR p_original<p_stored OR p_original>1000000000000 OR p_files NOT BETWEEN 1 AND 100000 THEN RAISE EXCEPTION 'invalid upload'; END IF;
 INSERT INTO public.upload_totals VALUES((now() AT TIME ZONE 'America/Sao_Paulo')::date,p_original,p_stored,p_files)
 ON CONFLICT(day) DO UPDATE SET original=public.upload_totals.original+p_original,stored=public.upload_totals.stored+p_stored,files=public.upload_totals.files+p_files;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.admin_operations(p_live boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'admin only'; END IF;
 SELECT jsonb_build_object(
 'online',count(*) FILTER(WHERE kind='active' AND seen>now()-interval '90 seconds'),
 'errors',(SELECT coalesce(jsonb_agg(x),'[]') FROM (
 SELECT s.kind,m.title,c.number,s.page_no,max(s.seen) AS last_seen,count(*) AS affected
 FROM public.reader_signals s LEFT JOIN public.chapters c ON s.chapter=c.id LEFT JOIN public.manga m ON m.id=c.manga_id
 WHERE s.kind<>'active' AND s.seen>now()-interval '24 hours'
 GROUP BY s.kind,m.id,m.title,c.id,c.number,s.page_no ORDER BY max(s.seen) DESC LIMIT 15) x))
 INTO result FROM public.reader_signals WHERE seen>now()-interval '90 seconds';
 IF p_live THEN RETURN result; END IF;
 RETURN result||jsonb_build_object(
 'storage',(SELECT jsonb_build_object('original',sum(original),'stored',sum(stored),'files',sum(files)) FROM public.upload_totals WHERE day>=(now() AT TIME ZONE 'America/Sao_Paulo')::date-29),
 'scheduled',(SELECT count(*) FROM public.chapters WHERE status='published' AND deleted_at IS NULL AND published_at>now()),
 'dropoff',(SELECT coalesce(jsonb_agg(x),'[]') FROM (
 SELECT m.title,c.number,count(*) AS started,count(*) FILTER(WHERE h.progress<95 AND r.chapter_id IS NULL) AS stopped
 FROM public.reading_history h JOIN public.chapters c ON c.id=h.chapter_id JOIN public.manga m ON m.id=c.manga_id
 LEFT JOIN public.chapter_reads r ON r.user_id=h.user_id AND r.chapter_id=h.chapter_id
 WHERE h.read_at>=now()-interval '30 days' AND h.read_at<now()-interval '24 hours' AND c.deleted_at IS NULL
 GROUP BY c.id,c.number,m.id,m.title ORDER BY stopped DESC,started DESC LIMIT 25) x));
END $$;
REVOKE ALL ON FUNCTION public.rpg_card(uuid),public.rpg_hub(text,text),public.reader_signal(text,uuid,integer),public.record_upload(bigint,bigint,int),public.admin_operations(boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rpg_card(uuid),public.rpg_hub(text,text),public.reader_signal(text,uuid,integer),public.record_upload(bigint,bigint,int),public.admin_operations(boolean) TO authenticated;
