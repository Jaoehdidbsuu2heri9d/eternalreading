-- Eternal System V3. Keep beta records authoritative and add only new state.
CREATE SCHEMA divinity;
REVOKE ALL ON SCHEMA divinity FROM PUBLIC,anon,authenticated;
CREATE TABLE divinity.souls (
 uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
 total int NOT NULL, stage int NOT NULL DEFAULT 0, patron int NOT NULL DEFAULT 0,
 declined int[] NOT NULL DEFAULT '{}', pledged int NOT NULL DEFAULT 0, mastered boolean NOT NULL DEFAULT false,
 choices int[] NOT NULL DEFAULT '{}', affinity int NOT NULL DEFAULT 0,
 taint int NOT NULL DEFAULT 0 CHECK(taint BETWEEN 0 AND 100), forbidden boolean NOT NULL DEFAULT false,
 cleanse int, shards int NOT NULL DEFAULT 0 CHECK(shards>=0),
 pets int[] NOT NULL DEFAULT '{}', companion int NOT NULL DEFAULT 0,
 bond int[] NOT NULL DEFAULT '{0,0,0,0,0}'
);
CREATE TABLE divinity.book(
 uid uuid REFERENCES auth.users ON DELETE CASCADE, entry text, label text NOT NULL,
 moment timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(uid,entry)
);
CREATE TABLE divinity.thrones(
 week date, throne int CHECK(throne BETWEEN 1 AND 5), uid uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 PRIMARY KEY(week,throne), UNIQUE(week,uid)
);
CREATE TABLE divinity.flags(
 week date, genre uuid, guild text, score bigint NOT NULL DEFAULT 1, PRIMARY KEY(week,genre,guild)
);
CREATE TABLE divinity.siege (
 day date, uid uuid REFERENCES auth.users ON DELETE CASCADE, damage int NOT NULL, PRIMARY KEY(day,uid)
);
ALTER TABLE divinity.souls ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.book ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.thrones ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.siege ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA divinity FROM PUBLIC,anon,authenticated;
CREATE INDEX divinity_reads ON public.chapter_reads(manga_id, read_on, user_id);
--> statement-breakpoint
CREATE FUNCTION divinity.today() RETURNS date LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date
$$;
CREATE FUNCTION divinity.week() RETURNS date LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date
$$;
CREATE FUNCTION divinity.territories() RETURNS TABLE(genre uuid,guild text,score bigint)
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT DISTINCT ON (f.genre) f.genre,f.guild,f.score FROM divinity.flags f
 JOIN public.factions g ON g.slug=f.guild
 WHERE f.week=divinity.week() ORDER BY f.genre,f.score DESC,f.guild
$$;
CREATE FUNCTION divinity.sovereignty(u uuid) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT least(3,count(*))::int FROM divinity.territories() t
 JOIN public.user_factions f ON f.faction_slug=t.guild WHERE f.user_id=u
$$;
CREATE FUNCTION divinity.init(u uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT EXISTS(SELECT FROM divinity.souls WHERE uid=u) THEN
   INSERT INTO divinity.souls(uid,total) SELECT u,greatest(count(*),coalesce((SELECT peak FROM system_v2.heroes WHERE owner_id=u),0))
   FROM public.chapter_reads WHERE user_id=u ON CONFLICT DO NOTHING;
 END IF;
END $$;
CREATE FUNCTION divinity.seat(u uuid) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT coalesce((SELECT throne FROM divinity.thrones WHERE uid=u AND week=divinity.week()),0)
$$;
CREATE FUNCTION divinity.power(s divinity.souls) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT s.stage + CASE WHEN s.mastered THEN 3 ELSE 0 END
 + CASE WHEN s.companion>0 THEN least(5,1+s.bond[s.companion]/10) ELSE 0 END
 + CASE WHEN s.forbidden AND s.taint<100 THEN 6 ELSE 0 END
 + CASE WHEN abs(s.affinity)>=2 THEN 2 ELSE 0 END
 + CASE WHEN s.patron=1 THEN 2 WHEN s.patron=2 AND s.taint>=30 THEN 5
        WHEN s.patron=3 AND s.taint=0 THEN 3 WHEN s.patron=4 THEN 1 WHEN s.patron=5 THEN 4 ELSE 0 END
 + coalesce((SELECT CASE throne WHEN 1 THEN 3 WHEN 2 THEN 5 WHEN 3 THEN 2 WHEN 4 THEN 4 ELSE 6 END
    FROM divinity.thrones WHERE uid=s.uid AND week=divinity.week()),0)
 + divinity.sovereignty(s.uid)
$$;
-- Add to the existing combat roll. Never manufacture a read or replace skills.
ALTER FUNCTION anomaly.roll_hit(uuid,int) RENAME TO roll_before_divinity;
CREATE FUNCTION anomaly.roll_hit(u uuid,previous int) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; bonus int;
BEGIN
 result:=anomaly.roll_before_divinity(u,previous);
 BEGIN
   SELECT divinity.power(s) INTO bonus FROM divinity.souls s WHERE uid=u;
   IF bonus>0 AND (result->>'critical')::boolean AND divinity.seat(u)=2 THEN bonus:=bonus+2; END IF;
   IF bonus>0 THEN result:=result||jsonb_build_object('raw',(result->>'raw')::int+bonus,'celestial',bonus); END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Divinity bonus deferred (%)',SQLSTATE;
 END;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION anomaly.roll_hit(uuid,int) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION divinity.portal(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE wk date:=divinity.week(); tier int; goal int; amount int; personal int; visit int; prize int;
BEGIN
 IF NOT EXISTS(SELECT FROM public.manga WHERE id=w AND published AND deleted_at IS NULL) THEN RETURN NULL; END IF;
 tier:=1+((get_byte(uuid_send(w),15)+(wk-date '2020-01-06')/7)%5);
 goal:=(ARRAY[3,15,30,50,3])[tier]; prize:=(ARRAY[1,3,5,4,5])[tier];
 IF divinity.seat(u)=3 THEN prize:=prize+2; END IF;
 IF tier=4 THEN
   SELECT count(*), count(*) FILTER(WHERE user_id=u) INTO amount,personal
     FROM public.chapter_reads WHERE manga_id=w AND read_on>=wk AND read_on<wk+7;
 ELSE
   SELECT count(*),count(DISTINCT read_on) INTO personal,visit FROM public.chapter_reads
     WHERE manga_id=w AND user_id=u AND read_on>=wk AND read_on<wk+7;
   amount:=CASE WHEN tier=5 THEN visit ELSE personal END;
 END IF;
 RETURN jsonb_build_object('tier',tier,'goal',goal,'progress',amount,'mine',personal,'reward',prize,
 'claimed',EXISTS(SELECT FROM divinity.book WHERE uid=u AND entry='portal:'||wk||':'||w));
END $$;
CREATE FUNCTION divinity.invasion(u uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT jsonb_build_object('live',extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo') BETWEEN 20 AND 21,
 'boss',1+(divinity.today()-date '2020-01-01')%3,'hp',greatest(0,150-coalesce(sum(damage),0)),
 'mine',coalesce(max(damage) FILTER(WHERE uid=u),0),
 'claimed',EXISTS(SELECT FROM divinity.book WHERE uid=u AND entry='siege:'||divinity.today()))
 FROM divinity.siege WHERE day=divinity.today()
$$;
CREATE FUNCTION divinity.gifts(s divinity.souls) RETURNS boolean[] LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT ARRAY[s.total>=3, s.total>=12 AND (s.affinity<0 OR s.taint>0 OR s.total>=35),
 count(DISTINCT read_on)>=2 OR s.affinity>0, count(DISTINCT manga_id)>=3,
 s.total>=50 AND cardinality(s.choices)>=3]
 FROM public.chapter_reads WHERE user_id=s.uid
$$;
--> statement-breakpoint
-- Only a newly validated chapter in the existing transaction advances V3.
CREATE FUNCTION divinity.advance(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE s divinity.souls; g text; day_key date:=divinity.today(); dmg int:=0; left_hp int; cost int:=CASE WHEN divinity.seat(u)=4 THEN 2 ELSE 5 END;
BEGIN
 UPDATE divinity.souls SET total=total+1 WHERE uid=u;
 IF NOT FOUND THEN PERFORM divinity.init(u); END IF;
 SELECT * INTO s FROM divinity.souls WHERE uid=u FOR UPDATE;
 IF s.companion>0 THEN
   UPDATE divinity.souls SET bond[s.companion]=bond[s.companion]+CASE WHEN divinity.seat(u)=1 THEN 2 ELSE 1 END WHERE uid=u;
 END IF;
 IF s.forbidden THEN
   UPDATE divinity.souls SET taint=least(100,taint+cost),forbidden=taint+cost<100 WHERE uid=u;
 END IF;
 SELECT faction_slug INTO g FROM public.user_factions WHERE user_id=u;
 IF g IS NOT NULL THEN
   INSERT INTO divinity.flags AS f(week,genre,guild)
    SELECT DISTINCT divinity.week(),genre_id,g FROM public.manga_genres WHERE manga_id=w ORDER BY genre_id
    ON CONFLICT(week,genre,guild) DO UPDATE SET score=f.score+1;
 END IF;
 IF extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo') BETWEEN 20 AND 21 THEN
   PERFORM pg_advisory_xact_lock(105,30);
   SELECT greatest(0,150-coalesce(sum(damage),0)) INTO left_hp FROM divinity.siege WHERE day=day_key;
   dmg:=least(left_hp,1+divinity.power(s)/4+CASE WHEN divinity.seat(u)=5 THEN 2 ELSE 0 END);
   IF dmg>0 THEN
     INSERT INTO divinity.siege AS i VALUES(day_key,u,dmg)
       ON CONFLICT(day,uid) DO UPDATE SET damage=i.damage+excluded.damage;
   END IF;
 END IF;
 RETURN jsonb_build_object('damage',dmg,'story',cardinality(s.choices)+1,'choice',s.total=ANY(ARRAY[1,8,20,45,80]) AND cardinality(s.choices)<5,
   'ready',s.total=ANY(ARRAY[3,15,50,150,500]) AND s.stage<5,
   'sealed',s.forbidden AND s.taint+cost>=100,'contract',s.patron=0 AND s.total IN (3,12,35,50) AND true=ANY(divinity.gifts(s)));
END $$;
ALTER FUNCTION public.record_chapter_read_with_rewards(uuid) RENAME TO confirm_before_divinity;
ALTER FUNCTION public.confirm_before_divinity(uuid) SET SCHEMA divinity;
REVOKE ALL ON FUNCTION divinity.confirm_before_divinity(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; w uuid; u uuid:=auth.uid();
BEGIN
 result:=divinity.confirm_before_divinity(p_chapter);
 IF result->>'valid'='true' AND result->>'chapter_added'='true' THEN
   BEGIN
    SELECT manga_id INTO w FROM public.chapter_reads WHERE user_id=u AND chapter_id=p_chapter;
    IF FOUND THEN result:=result||jsonb_build_object('divinity',divinity.advance(u,w)); END IF;
   EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Divinity deferred (%)',SQLSTATE;
   END;
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.divine_marks(p_users uuid[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_object_agg(s.uid,jsonb_build_object('stage',s.stage,'patron',s.patron,
 'pet',s.companion,'level',least(5,1+s.bond[s.companion]/10),'dark',s.taint>=50,'path',s.affinity,
 'seat',t.throne)), '{}') FROM divinity.souls s LEFT JOIN divinity.thrones t
 ON t.uid=s.uid AND t.week=divinity.week()
 WHERE auth.uid() IS NOT NULL AND s.uid=ANY(p_users) AND cardinality(p_users)<=200
$$;
REVOKE ALL ON FUNCTION public.divine_marks(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.divine_marks(uuid[]) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.divine_system(op text DEFAULT 'hub',n int DEFAULT 0,work uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); s divinity.souls; wk date:=divinity.week(); day_key date:=divinity.today();
 sig text; label_in text; grant_n int:=0; gate jsonb; raid jsonb; ok boolean:=false; target int; idx int;
 leaders jsonb; roster jsonb; doors jsonb; history jsonb; old jsonb; guild_id text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sessão necessária'; END IF;
 raid:=divinity.invasion(u);
 IF op='world' THEN RETURN raid; END IF;
 IF op='work' THEN RETURN divinity.portal(u,work); END IF;
 PERFORM divinity.init(u);
 SELECT * INTO s FROM divinity.souls WHERE uid=u FOR UPDATE;
 IF op='hub' THEN
   SELECT greatest(s.total,count(*),coalesce((SELECT peak FROM system_v2.heroes WHERE owner_id=u),0)) INTO target
    FROM public.chapter_reads WHERE user_id=u;
   IF target>s.total THEN UPDATE divinity.souls SET total=target WHERE uid=u; END IF;
 ELSE
   IF n IS NULL THEN RAISE EXCEPTION 'Escolha inválida'; END IF;
   IF op IN ('pledge','decline') AND s.patron=0 AND n BETWEEN 1 AND 5
      AND (divinity.gifts(s))[n] AND NOT n=ANY(s.declined) THEN
     IF op='pledge' THEN
       UPDATE divinity.souls SET patron=n,pledged=total WHERE uid=u;
       sig:='contract'; label_in:='Contrato · '||(ARRAY['Deus da Guerra','Monarca do Abismo','Deusa do Destino','Senhor das Mil Histórias','Entidade Desconhecida'])[n];
     ELSE
       UPDATE divinity.souls SET declined=array_append(declined,n) WHERE uid=u;
     END IF;
     ok:=true;
   ELSIF op='recall' AND s.patron=0 AND cardinality(s.declined)>0 THEN
     UPDATE divinity.souls SET declined='{}' WHERE uid=u; ok:=true;
   ELSIF op='mission' AND s.patron>0 AND NOT s.mastered AND s.total-s.pledged>=(ARRAY[5,10,7,12,20])[s.patron] THEN
     UPDATE divinity.souls SET mastered=true WHERE uid=u; ok:=true;
     sig:='oath'; label_in:='Relíquia · '||(ARRAY['Lança do Primeiro Sol','Cálice Negro','Fio da Alvorada','Pena dos Séculos','Nome Apagado'])[s.patron];grant_n:=4;
   ELSIF op='choose' THEN
     -- Include the story number in the decision, so retries cannot consume the next story.
     idx:=cardinality(s.choices)+1; target:=n-idx*10;
     IF target BETWEEN 1 AND 3 AND s.total>=(ARRAY[1,8,20,45,80])[idx] THEN
       UPDATE divinity.souls SET choices=array_append(choices,target),
         affinity=affinity+(ARRAY[1,-1,0])[target],
         taint=greatest(0,least(100,taint+(ARRAY[-10,20,0])[target])),
         forbidden=forbidden AND taint+(ARRAY[-10,20,0])[target]<100 WHERE uid=u;
       grant_n:=(ARRAY[1,2,3])[target]; sig:='decision:'||idx;
       label_in:='Decisão '||idx||' · '||(ARRAY['Luz','Sombra','Liberdade'])[target]; ok:=true;
     END IF;
   ELSIF op='ascend' AND n=s.stage+1 AND s.total>=(ARRAY[3,15,50,150,500])[n] THEN
     UPDATE divinity.souls SET stage=n WHERE uid=u; grant_n:=n+1;
     sig:='stage:'||n;label_in:='Ascensão · '||(ARRAY['Desperto','Ascendente','Imortal','Transcendente','Divindade'])[n];ok:=true;
   ELSIF op='summon' AND n BETWEEN 1 AND 5 AND NOT n=ANY(s.pets) AND s.shards>=n+1 AND s.stage>=n-1 THEN
     UPDATE divinity.souls SET pets=array_append(pets,n),companion=n,shards=shards-(n+1) WHERE uid=u;
     sig:='pet:'||n;label_in:='Invocação · '||(ARRAY['Lobo lunar','Fênix de âmbar','Cavaleiro das sombras','Dragão astral','Espírito celeste'])[n];ok:=true;
   ELSIF op='equip' AND (n=0 OR n=ANY(s.pets)) THEN
     UPDATE divinity.souls SET companion=n WHERE uid=u;ok:=true;
   ELSIF op='forbid' AND n IN (0,1) AND s.stage>=1 AND s.taint<100 AND s.cleanse IS NULL THEN
     UPDATE divinity.souls SET forbidden=(n=1) WHERE uid=u;ok:=true;
   ELSIF op='cleanse' AND s.taint>0 AND s.cleanse IS NULL THEN
     UPDATE divinity.souls SET cleanse=total+5,forbidden=false WHERE uid=u;ok:=true;
   ELSIF op='purify' AND s.total>=s.cleanse THEN
     UPDATE divinity.souls SET cleanse=NULL,taint=greatest(0,taint-50) WHERE uid=u;ok:=true;
   ELSIF op='authority' AND n BETWEEN 1 AND 5 AND s.stage>=3 AND s.mastered THEN
     INSERT INTO divinity.thrones VALUES(wk,n,u) ON CONFLICT DO NOTHING;
     IF NOT FOUND THEN RAISE EXCEPTION 'Autoridade já ocupada'; END IF;
     sig:='authority:'||wk; label_in:='Autoridade · '||(ARRAY['Tempo','Morte','Criação','Vazio','Eternidade'])[n];ok:=true;
   ELSIF op='portal' THEN
     gate:=divinity.portal(u,work);
     IF (gate->>'mine')::int>0 AND (gate->>'progress')::int>=(gate->>'goal')::int AND NOT (gate->>'claimed')::boolean THEN
       sig:='portal:'||wk||':'||work; grant_n:=(gate->>'reward')::int;
       label_in:='Portal '||(ARRAY['E','B','S','SS','?'])[(gate->>'tier')::int]||' · '||(SELECT title FROM public.manga WHERE id=work);
       ok:=true;
     END IF;
   ELSIF op='siege' AND (raid->>'hp')::int=0 AND (raid->>'mine')::int>0 AND NOT (raid->>'claimed')::boolean THEN
     sig:='siege:'||day_key;label_in:='Invasão vencida · '||(ARRAY['Olho do Exílio','Serafim Oco','Sol Negro'])[(raid->>'boss')::int];
     grant_n:=5;ok:=true;
   END IF;
   IF NOT ok THEN RAISE EXCEPTION 'Condição não cumprida ou recompensa já recebida'; END IF;
   IF sig IS NOT NULL THEN INSERT INTO divinity.book VALUES(u,sig,label_in,now()); END IF;
   IF grant_n>0 THEN UPDATE divinity.souls SET shards=shards+grant_n WHERE uid=u; END IF;
   IF op='portal' AND work IS NOT NULL THEN RETURN divinity.portal(u,work); END IF;
 END IF;
 SELECT * INTO s FROM divinity.souls WHERE uid=u;
 SELECT faction_slug INTO guild_id FROM public.user_factions WHERE user_id=u;
 SELECT jsonb_agg(jsonb_build_object('name',g.name,'winner',f.name,'score',coalesce(t.score,0),'mine',coalesce(me.score,0),'held',coalesce(t.guild=guild_id,false)) ORDER BY t.score DESC NULLS LAST,g.name)
 INTO leaders FROM public.genres g LEFT JOIN divinity.territories() t ON t.genre=g.id
 LEFT JOIN public.factions f ON f.slug=t.guild
 LEFT JOIN divinity.flags me ON me.week=wk AND me.genre=g.id AND me.guild=guild_id;
 SELECT jsonb_object_agg(t.throne,jsonb_build_object('name',p.username,'mine',t.uid=u)) INTO roster
 FROM divinity.thrones t JOIN public.profiles p ON p.id=t.uid WHERE t.week=wk;
 SELECT jsonb_agg(jsonb_build_object('label',label,'moment',moment) ORDER BY moment DESC,entry) INTO history
 FROM divinity.book WHERE uid=u;
 SELECT jsonb_build_object('first',(SELECT min(accepted_at) FROM public.reader_awakenings WHERE user_id=u),
 'bosses',(SELECT jsonb_agg(DISTINCT e.boss) FROM anomaly.contributions c JOIN anomaly.events e ON e.id=c.encounter
 WHERE c.uid=u AND e.hp=0 AND NOT e.cancelled),
 'arts',(SELECT jsonb_agg(c.label ORDER BY c.label) FROM system_v2.heroes h JOIN system_v2.catalog c ON h.learned ? c.code WHERE h.owner_id=u),
 'relics',(SELECT jsonb_agg(c.label ORDER BY c.label) FROM system_v2.heroes h JOIN system_v2.catalog c ON h.gear ? c.code WHERE h.owner_id=u))
 INTO old;
 WITH picks AS (
   SELECT DISTINCT ON (tier) m.id,m.title,m.slug,1+((get_byte(uuid_send(m.id),15)+(wk-date '2020-01-06')/7)%5) tier
   FROM public.manga m WHERE m.published AND m.deleted_at IS NULL AND coalesce(m.age_rating,'') NOT LIKE '%18%'
   AND EXISTS(SELECT FROM public.chapters c WHERE c.manga_id=m.id AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now())
   ORDER BY tier,m.views DESC NULLS LAST,m.id
 )
 SELECT jsonb_agg(to_jsonb(picks) ORDER BY tier) INTO doors FROM picks;
 RETURN (to_jsonb(s)-'uid')||jsonb_build_object('offers',divinity.gifts(s),'bonus',divinity.power(s),
 'territories',coalesce(leaders,'[]'),'guild',guild_id,'authority',coalesce(roster,'{}'),'history',coalesce(history,'[]'),
 'legacy',old,'portals',coalesce(doors,'[]'),'invasion',divinity.invasion(u),'reset',wk+7);
END $$;
REVOKE ALL ON FUNCTION public.divine_system(text,int,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.divine_system(text,int,uuid) TO authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA divinity FROM PUBLIC,anon,authenticated;
