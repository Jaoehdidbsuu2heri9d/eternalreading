-- Hunters uses only validated reads, RPG skills and existing weekly guild totals.
CREATE SCHEMA hunters;
REVOKE ALL ON SCHEMA hunters FROM PUBLIC,anon,authenticated;
CREATE TABLE hunters.loadouts(
 uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
 weapon text NOT NULL DEFAULT '', second_class text NOT NULL DEFAULT '',
 awakened_at timestamptz, stars integer NOT NULL DEFAULT 0 CHECK(stars BETWEEN 0 AND 5)
);
CREATE TABLE hunters.legacy(
 uid uuid REFERENCES auth.users ON DELETE CASCADE, star int, chapters bigint NOT NULL,
 earned_at timestamptz DEFAULT now(), PRIMARY KEY(uid,star)
);
CREATE TABLE hunters.seasons(week date PRIMARY KEY);
CREATE TABLE hunters.crowns(
 week date REFERENCES hunters.seasons, title text, holder uuid REFERENCES auth.users ON DELETE SET NULL,
 score bigint NOT NULL, PRIMARY KEY(week,title)
);
CREATE INDEX hunter_holder ON hunters.crowns(holder,week);
REVOKE ALL ON ALL TABLES IN SCHEMA hunters FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE VIEW hunters.wars AS
WITH totals AS (
 SELECT g.week,g.slug,sum(g.score) points FROM public.guild_weeks g JOIN public.factions f ON f.slug=g.slug AND f.active GROUP BY g.week,g.slug HAVING sum(g.score)>0
)
SELECT t.week,t.slug,t.points,row_number() OVER(PARTITION BY t.week ORDER BY t.points DESC,t.slug) pos,
 t.points + coalesce(a.hit,0) damage
FROM totals t LEFT JOIN (SELECT week,attacker,sum(damage) hit FROM public.rpg_raids GROUP BY week,attacker) a
ON a.week=t.week AND a.attacker=t.slug;
--> statement-breakpoint
-- Freeze one winner per throne at the first visit after Monday midnight in São Paulo.
CREATE FUNCTION hunters.settle(w date) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF EXISTS(SELECT FROM hunters.seasons WHERE week=w) THEN RETURN; END IF;
 INSERT INTO hunters.seasons VALUES(w) ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN; END IF;
 INSERT INTO hunters.crowns
 WITH reads AS (
   SELECT user_id,count(*) n,count(DISTINCT manga_id) variety,count(DISTINCT read_on) days,
    count(*) FILTER(WHERE (read_at AT TIME ZONE 'America/Sao_Paulo')::time < time '06:00') night
   FROM public.chapter_reads WHERE read_on>=w-7 AND read_on<w GROUP BY user_id
 ), candidates AS (
   SELECT r.user_id uid,c.title,c.score FROM reads r CROSS JOIN LATERAL
    (VALUES ('king',r.n),('shadow',r.night),('emperor',r.variety),('immortal',r.days)) c(title,score)
   UNION ALL SELECT player,'war',damage FROM public.rpg_raids WHERE week=w-7
   UNION ALL SELECT g.person,'guild',g.score FROM public.guild_weeks g JOIN hunters.wars v
    ON v.week=g.week AND v.slug=g.slug WHERE g.week=w-7 AND v.pos=1
 )
 SELECT DISTINCT ON(title) w,title,uid,score FROM candidates WHERE score>0 ORDER BY title,score DESC,uid;
END $$;
--> statement-breakpoint
CREATE VIEW hunters.stats AS
SELECT p.player, p.role_name, r.n, coalesce(l.stars,0) stars,coalesce(l.weapon,'') weapon,
 coalesce(l.second_class,'') second_class,coalesce(a.mastery,0) mastery,
 (r.n*10 + cardinality(p.skills)*75 + coalesce(a.mastery,0)*150 + coalesce(l.stars,0)*500 +
 CASE WHEN l.awakened_at IS NULL THEN 0 ELSE 350 END +
 CASE l.second_class WHEN 'sentinel' THEN least(200,cardinality(p.skills)*20)
 WHEN 'reaper' THEN least(200,r.n/2) WHEN 'oracle' THEN 200 ELSE 0 END +
 CASE WHEN r.n>=150 THEN 200 WHEN r.n>=50 THEN 80 ELSE 0 END) power
FROM public.rpg_players p
CROSS JOIN LATERAL (SELECT count(*) n FROM public.chapter_reads c WHERE c.user_id=p.player) r
LEFT JOIN hunters.loadouts l ON l.uid=p.player
LEFT JOIN public.reader_awakenings a ON a.user_id=p.player AND a.active;
--> statement-breakpoint
CREATE FUNCTION public.hunter_marks(p_users uuid[]) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE w date:=date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 IF auth.uid() IS NULL OR cardinality(p_users)>200 THEN RAISE EXCEPTION 'Acesso inválido'; END IF;
 PERFORM hunters.settle(w);
 RETURN (SELECT coalesce(jsonb_object_agg(x.id,jsonb_build_object('weapon',s.weapon,'stage',
 CASE WHEN s.weapon<>'' THEN
  (SELECT CASE WHEN count(*)>=250 THEN 3 WHEN count(*)>=75 THEN 2 ELSE 1 END
    FROM (SELECT 1 FROM public.chapter_reads c WHERE c.user_id=x.id LIMIT 250) r) ELSE 1 END,'stars',s.stars,'second',s.second_class,
 'titles',coalesce(t.names,'{}'::text[]),'champion',g.won)), '{}'::jsonb)
 FROM (SELECT DISTINCT unnest(p_users) id) x
 LEFT JOIN hunters.loadouts s ON s.uid=x.id
 LEFT JOIN LATERAL (SELECT array_agg(title ORDER BY title) names FROM hunters.crowns WHERE holder=x.id AND week=w) t ON true
 LEFT JOIN (SELECT m.person,true won FROM public.guild_weeks m
 WHERE m.week=w-7 AND m.score>0 AND m.slug=(SELECT v.slug FROM hunters.wars v WHERE v.week=w-7 AND v.pos=1)) g ON g.person=x.id
 WHERE s.weapon<>'' OR s.stars>0 OR s.second_class<>'' OR t.names IS NOT NULL OR g.won);
END $$;
--> statement-breakpoint
CREATE FUNCTION public.hunters_hub(p_action text DEFAULT 'view',p_code text DEFAULT '') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); w date:=date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date;
 h hunters.stats%ROWTYPE; clan text; arsenal text[]:='{}'; last_count bigint;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre para continuar'; END IF;
 PERFORM hunters.settle(w);
 IF p_action='ranking' THEN
   RETURN (SELECT coalesce(jsonb_agg(x),'[]') FROM (SELECT p.username,s.power FROM hunters.stats s
    JOIN public.profiles p ON p.id=s.player WHERE s.power>0 ORDER BY s.power DESC,s.player LIMIT 20) x);
 END IF;
 IF p_action='war' THEN
   RETURN jsonb_build_object('wars',(SELECT coalesce(jsonb_agg(x),'[]') FROM (
    SELECT v.week,f.name,v.points,v.damage,v.pos,v.slug=(SELECT faction_slug FROM public.user_factions WHERE user_id=u) AS mine FROM hunters.wars v JOIN public.factions f ON f.slug=v.slug
    WHERE v.week BETWEEN w-56 AND w AND (v.pos<=3 OR v.slug=(SELECT faction_slug FROM public.user_factions WHERE user_id=u))
    ORDER BY v.week DESC,v.pos) x),'crowns',(SELECT coalesce(jsonb_agg(x),'[]') FROM (
    SELECT c.week,c.title,p.username,c.score FROM hunters.crowns c JOIN public.profiles p ON p.id=c.holder
    WHERE c.week BETWEEN w-28 AND w ORDER BY c.week DESC,c.title) x));
 END IF;
 IF p_action NOT IN ('view','weapon','awaken','rebirth') THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 IF p_action<>'view' THEN
   PERFORM 1 FROM public.rpg_players WHERE player=u FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Escolha sua classe no RPG'; END IF;
   INSERT INTO hunters.loadouts(uid) VALUES(u) ON CONFLICT DO NOTHING;
 END IF;
 SELECT * INTO h FROM hunters.stats WHERE player=u;
 IF NOT FOUND THEN RETURN jsonb_build_object('week',w,'role',NULL); END IF;
 SELECT coalesce(max(chapters),0) INTO last_count FROM hunters.legacy WHERE uid=u;
 SELECT faction_slug INTO clan FROM public.user_factions WHERE user_id=u;
 arsenal:=ARRAY['blade'];
 IF h.n>=20 THEN arsenal:=array_append(arsenal,'daggers'); END IF;
 IF h.n>=50 THEN arsenal:=array_append(arsenal,'book'); END IF;
 IF h.n>=100 THEN arsenal:=array_append(arsenal,'katana'); END IF;
 IF h.n>=200 THEN arsenal:=array_append(arsenal,'scythe'); END IF;
 IF EXISTS(SELECT FROM public.guild_weeks m WHERE m.person=u AND m.score>0 AND m.week<w
   AND (SELECT sum(g.score) FROM public.guild_weeks g WHERE g.week=m.week AND g.slug=m.slug)
      + coalesce((SELECT sum(r.damage) FROM public.rpg_raids r WHERE r.week=m.week AND r.attacker=m.slug),0)>=500) THEN arsenal:=array_append(arsenal,'lance'); END IF;
 IF p_action='weapon' THEN
   IF p_code IS NULL OR (p_code<>'' AND NOT p_code=ANY(arsenal)) THEN RAISE EXCEPTION 'Arma bloqueada'; END IF;
   UPDATE hunters.loadouts SET weapon=p_code WHERE uid=u;
 ELSIF p_action='awaken' THEN
   IF h.n<100 OR h.second_class<>'' OR p_code IS NULL OR (p_code NOT IN ('sentinel','reaper','oracle') OR (p_code='oracle' AND h.mastery<2)) THEN RAISE EXCEPTION 'Despertar indisponível'; END IF;
   UPDATE hunters.loadouts SET second_class=p_code,awakened_at=now() WHERE uid=u;
   RETURN public.hunters_hub();
 ELSIF p_action='rebirth' THEN
   IF h.stars>=5 OR h.n-last_count<250 OR p_code IS DISTINCT FROM (h.stars+1)::text THEN RAISE EXCEPTION 'Prestígio indisponível'; END IF;
   UPDATE hunters.loadouts SET stars=stars+1 WHERE uid=u;
   INSERT INTO hunters.legacy(uid,star,chapters) VALUES(u,h.stars+1,h.n);
   RETURN public.hunters_hub();
 END IF;
 RETURN jsonb_build_object('week',w,'role',h.role_name,'power',h.power,'mastery',h.mastery,'second',h.second_class,'stars',h.stars,
 'weapon',CASE WHEN p_action='weapon' THEN p_code ELSE h.weapon END,'weapons',arsenal,'reads',h.n,'cycle',greatest(0,h.n-last_count),
 'clan',clan,'history',(SELECT coalesce(jsonb_agg(jsonb_build_object('star',star,'reads',chapters,'date',earned_at) ORDER BY star DESC),'[]') FROM hunters.legacy WHERE uid=u));
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION hunters.settle(date), public.hunter_marks(uuid[]),public.hunters_hub(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hunter_marks(uuid[]),public.hunters_hub(text,text) TO authenticated;
