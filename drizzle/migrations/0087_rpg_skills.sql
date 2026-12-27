CREATE FUNCTION public.rpg_boss_bonus(skills text[], chapters bigint)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT (CASE WHEN chapters>=5 AND 'spark'=ANY(skills) THEN 2 ELSE 0 END)
      + (CASE WHEN chapters>=10 AND 'rupture'=ANY(skills) THEN 4 ELSE 0 END)
      + (CASE WHEN chapters>=20 AND 'meteor'=ANY(skills) THEN 8 ELSE 0 END)
$$;
REVOKE ALL ON FUNCTION public.rpg_boss_bonus(text[],bigint) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.rpg_hub(p_action text DEFAULT 'view',p_code text DEFAULT '') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 u uuid:=auth.uid(); d date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
 w date:=date_trunc('week',d::timestamp)::date;
 hero public.rpg_players%ROWTYPE; lifetime int; today int; recent int; variety int; world bigint;
 clan text; rival text; rival_name text; taken int; earned int; available int; reward integer:=0;
 req text; strike int; base int:=0; raid_pct int; extra int;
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

 SELECT m.faction_slug INTO clan FROM public.user_factions m WHERE m.user_id=u;
 IF clan IS NOT NULL THEN
   SELECT a.opponent,b.name INTO rival,rival_name FROM public.guild_war() a
   JOIN public.factions b ON b.slug=a.opponent WHERE a.slug=clan;
   SELECT coalesce(sum(score),0) INTO earned FROM public.guild_weeks WHERE person=u AND slug=clan AND week=w;
   SELECT damage INTO taken FROM public.rpg_raids WHERE player=u AND week=w;
   base:=least(earned, recent*10,300);
 END IF;
 available:=1+least(6,lifetime/5)+coalesce(hero.stars,0)-coalesce(cardinality(hero.skills),0);
 IF p_action='skill' THEN
   req:=CASE p_code WHEN 'aura' THEN 'sigil' WHEN 'halo' THEN 'aura' WHEN 'shine' THEN 'rune' WHEN 'stars' THEN 'shine'
     WHEN 'rupture' THEN 'spark' WHEN 'meteor' THEN 'rupture'
     WHEN 'breach' THEN 'scout' WHEN 'siege' THEN 'breach' END;
   IF available<1 OR p_code IS NULL OR p_code NOT IN ('sigil','aura','halo','rune','shine','stars','spark','rupture','meteor','scout','breach','siege')
      OR p_code=ANY(hero.skills) OR (req IS NOT NULL AND NOT req=ANY(hero.skills))
      THEN RAISE EXCEPTION 'invalid skill'; END IF;
   hero.skills:=array_append(hero.skills,p_code);
   available:=available-1;
   UPDATE public.rpg_players SET skills=hero.skills WHERE player=u;
 END IF;
 -- Each unlocked threshold counts once per reader per week, including earlier reads this week.
 SELECT coalesce(sum(r.n+public.rpg_boss_bonus(p.skills,r.n)),0) INTO world
 FROM (SELECT user_id,count(*) n FROM public.chapter_reads
       WHERE read_on BETWEEN w AND d GROUP BY user_id) r
 LEFT JOIN public.rpg_players p ON p.player=r.user_id;
 extra:=public.rpg_boss_bonus(hero.skills,recent);
 raid_pct:=CASE WHEN 'siege'=ANY(hero.skills) THEN 30 WHEN 'breach'=ANY(hero.skills) THEN 15
                WHEN 'scout'=ANY(hero.skills) THEN 5 ELSE 0 END;
 strike:=least(300,base+base*raid_pct/100);
 IF p_action='claim' THEN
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
 ELSIF p_action NOT IN ('view','class','skill') THEN RAISE EXCEPTION 'unknown action'; END IF;
 IF p_action NOT IN ('view','class','skill') THEN
   UPDATE public.rpg_players SET skills=hero.skills,stars=hero.stars,daily=hero.daily,
   weekly=hero.weekly,boss=hero.boss,secret=hero.secret,honor=hero.honor WHERE player=u;
 END IF;
 RETURN jsonb_build_object('role',hero.role_name,'skills',coalesce(hero.skills,'{}'),'honor',hero.honor,
 'bossBonus',extra,'raidPct',raid_pct,'baseStrike',base,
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
