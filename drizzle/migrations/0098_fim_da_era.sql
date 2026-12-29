-- O fim da primeira era · 30 and 31 December in São Paulo.
CREATE SCHEMA era;
REVOKE ALL ON SCHEMA era FROM PUBLIC,anon,authenticated;
ALTER TABLE anomaly.events ADD COLUMN finale boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX era_one_final ON anomaly.events(finale) WHERE finale;
ALTER FUNCTION anomaly.open_event(boolean,text) RENAME TO ordinary_event;
CREATE FUNCTION anomaly.open_event(manual boolean,chosen text DEFAULT NULL) RETURNS anomaly.events
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE opening constant timestamptz:='2026-12-31 00:00 America/Sao_Paulo';
 e anomaly.events; life int;
BEGIN
 IF now()>=opening OR now()<opening-interval '48 hours' THEN RETURN anomaly.ordinary_event(manual,chosen); END IF;
 SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
 -- Reserve the final day. Never overwrite an existing encounter or its participants.
 IF now()<opening-interval '24 hours' THEN
  IF manual THEN RAISE EXCEPTION 'Janela reservada para o Devorador de Eras'; END IF;
  RETURN e;
 END IF;
 IF manual THEN RAISE EXCEPTION 'Final da beta em andamento'; END IF;
 IF e.finale OR (e.ends_at>now() AND e.hp>0) THEN RETURN e; END IF;
 PERFORM pg_advisory_xact_lock(95001,95);
 SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
 IF e.finale OR (e.ends_at>now() AND e.hp>0) THEN RETURN e; END IF;
 SELECT greatest(500,round(count(*)*3.2))::int INTO life FROM public.chapter_reads
 WHERE read_on BETWEEN date '2026-12-23' AND date '2026-12-29';
 INSERT INTO anomaly.events(boss,started_at,ends_at,next_at,maximum,hp,prize,tier,finale)
 VALUES('O Devorador de Eras',opening-interval '24 hours',opening,
 CASE WHEN (SELECT mode FROM anomaly.schedule)='weekly' THEN opening+interval '6 days' ELSE opening+interval '1 hour' END,life,life,20,4,true) RETURNING * INTO e;
 RETURN e;
END $$;
REVOKE ALL ON FUNCTION anomaly.open_event(boolean,text) FROM PUBLIC,anon,authenticated;
-- Existing plans stay queued. Do not accept new appointments in the reserved window.
CREATE FUNCTION era.reserve_finale() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.appointment >= '2026-12-29 00:00 America/Sao_Paulo'::timestamptz
 AND NEW.appointment < '2026-12-31 00:00 America/Sao_Paulo'::timestamptz
 THEN RAISE EXCEPTION 'Janela reservada para o Devorador de Eras. Agende para 31/12 ou depois.'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER era_reserve BEFORE UPDATE OF appointment ON anomaly.schedule
 FOR EACH ROW WHEN (NEW.appointment IS DISTINCT FROM OLD.appointment) EXECUTE FUNCTION era.reserve_finale();
-- Preserve the existing reading transaction and its idempotency checks.
CREATE OR REPLACE FUNCTION anomaly.strike(u uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e anomaly.events; previous int; dealt int; remaining int; hit jsonb; phase int;
BEGIN
  e:=anomaly.current_event();
  IF e.id IS NULL OR e.hp=0 OR e.ends_at<=now() THEN RETURN NULL; END IF;
  SELECT hits INTO previous FROM anomaly.contributions WHERE uid=u AND encounter=e.id;
  hit:=anomaly.roll_hit(u,coalesce(previous,0));
  SELECT hp INTO remaining FROM anomaly.events WHERE id=e.id AND hp>0 AND ends_at>now() FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  phase:=CASE WHEN e.finale THEN 5-ceil(5.0*remaining/e.maximum)::int+1 WHEN remaining<=e.maximum/4 THEN 3 WHEN remaining<=e.maximum/2 THEN 2 ELSE 1 END;
  dealt:=least(remaining,greatest(1,(hit->>'raw')::int + CASE phase WHEN 5 THEN 12 WHEN 4 THEN -6 WHEN 2 THEN -e.tier WHEN 3 THEN e.tier*2 ELSE 0 END));
  INSERT INTO anomaly.contributions AS a(uid,encounter,hits,damage,guild)
    VALUES(u,e.id,1,dealt,(SELECT faction_slug FROM public.user_factions WHERE user_id=u))
    ON CONFLICT(uid,encounter) DO UPDATE SET hits=a.hits+1,damage=a.damage+excluded.damage
    RETURNING hits INTO previous;
  UPDATE anomaly.events SET hp=hp-dealt,fighters=fighters+(previous=1)::int WHERE id=e.id;
  RETURN (hit-'raw')||jsonb_build_object('id',e.id,'boss',e.boss,'phase',phase,'damage',dealt,'hp',remaining-dealt,'maximum',e.maximum);
END $$;

--> statement-breakpoint
CREATE TABLE era.roles(uid uuid REFERENCES auth.users ON DELETE CASCADE, role_name text, hits int NOT NULL, PRIMARY KEY(uid,role_name));
CREATE TABLE era.records(uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE, joined timestamptz, chapters int, first_work text, streak int, victories int, position bigint, role_name text, measured boolean);
CREATE TABLE era.stamp(done boolean PRIMARY KEY CHECK(done));
CREATE TABLE era.rewards(uid uuid REFERENCES auth.users ON DELETE CASCADE, code text, PRIMARY KEY(uid,code));
CREATE TABLE era.settings(uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE, share boolean NOT NULL DEFAULT false);
CREATE TABLE era.shelves(uid uuid REFERENCES auth.users ON DELETE CASCADE,work uuid REFERENCES public.manga ON DELETE CASCADE, kind text CHECK(kind IN ('Favoritas','Maratona','Descobertas','Clube')),created timestamptz DEFAULT now(), PRIMARY KEY(uid,kind,work));
CREATE TABLE era.reactions(uid uuid REFERENCES auth.users ON DELETE CASCADE,comment_id uuid REFERENCES public.comments ON DELETE CASCADE,emote text NOT NULL CHECK(emote IN ('fogo','coroa','choro','choque')),PRIMARY KEY(uid,comment_id));
CREATE TABLE era.media(comment_id uuid PRIMARY KEY REFERENCES public.comments ON DELETE CASCADE, created timestamptz DEFAULT now(),approved boolean, mime text NOT NULL, payload bytea);
CREATE TABLE era.health(uid uuid REFERENCES auth.users ON DELETE CASCADE,kind text, platform text, browser text, screen text, seen timestamptz DEFAULT now(), PRIMARY KEY(uid,kind));
CREATE INDEX era_health_time ON era.health(seen);
CREATE INDEX era_shelf_feed ON era.shelves(created DESC);
CREATE INDEX era_works ON era.shelves(work,kind);
CREATE INDEX era_emotes ON era.reactions(comment_id);
CREATE INDEX era_queue ON era.media(created) WHERE approved IS NULL;
CREATE INDEX IF NOT EXISTS era_favorites_time ON public.favorites(created_at,manga_id);
CREATE INDEX IF NOT EXISTS era_comments_time ON public.comments(created_at,manga_id) WHERE NOT hidden;
CREATE INDEX era_positions ON era.records(position,joined,uid);
CREATE FUNCTION era.read_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO era.roles SELECT NEW.user_id,role_name,1 FROM public.rpg_players WHERE player=NEW.user_id AND role_name IS NOT NULL
 ON CONFLICT(uid,role_name) DO UPDATE SET hits=era.roles.hits+1;
 RETURN NEW;
END $$;
CREATE TRIGGER era_role AFTER INSERT ON public.chapter_reads FOR EACH ROW
 WHEN (NEW.read_at < '2026-12-31 00:00 America/Sao_Paulo'::timestamptz) EXECUTE FUNCTION era.read_role();
-- Seal once, including members without valid chapters. No chapter or wallet writes.
CREATE FUNCTION era.seal() RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE opening constant timestamptz:='2026-12-31 00:00 America/Sao_Paulo';
BEGIN
 IF now()<opening OR EXISTS(SELECT FROM era.stamp) THEN RETURN; END IF;
 INSERT INTO era.stamp VALUES(true) ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN; END IF;
 INSERT INTO era.records
 WITH reads AS MATERIALIZED (SELECT user_id,read_at,read_on,manga_id FROM public.chapter_reads WHERE read_at<opening),
 totals AS (SELECT user_id,count(*) n FROM reads GROUP BY user_id),
 firsts AS (SELECT DISTINCT ON(user_id) user_id,manga_id FROM reads ORDER BY user_id,read_at,manga_id),
 days AS (SELECT user_id,read_on-row_number() OVER(PARTITION BY user_id ORDER BY read_on)::int grp FROM (SELECT DISTINCT user_id,read_on FROM reads) r),
 streaks AS (SELECT user_id,max(n) n FROM (SELECT user_id,grp,count(*) n FROM days GROUP BY 1,2) s GROUP BY user_id),
 wins AS (SELECT c.uid,count(*) n FROM anomaly.contributions c JOIN anomaly.events e ON e.id=c.encounter WHERE e.ends_at<=opening AND e.hp=0 AND NOT e.cancelled GROUP BY c.uid),
 roles AS (SELECT DISTINCT ON(uid) uid,role_name FROM era.roles ORDER BY uid,hits DESC,role_name)
 SELECT u.id,u.created_at,coalesce(t.n,0),m.title,coalesce(s.n,0),coalesce(w.n,0),
 CASE WHEN t.n>0 THEN row_number() OVER(ORDER BY coalesce(t.n,0) DESC,pr.xp DESC,u.id) END,
 coalesce(r.role_name,p.role_name),r.role_name IS NOT NULL
 FROM auth.users u JOIN public.profiles pr ON pr.id=u.id LEFT JOIN totals t ON t.user_id=u.id
 LEFT JOIN firsts f ON f.user_id=u.id LEFT JOIN public.manga m ON m.id=f.manga_id
 LEFT JOIN streaks s ON s.user_id=u.id LEFT JOIN wins w ON w.uid=u.id
 LEFT JOIN public.rpg_players p ON p.player=u.id LEFT JOIN roles r ON r.uid=u.id
 WHERE u.created_at<opening;
END $$;
--> statement-breakpoint
-- Track the last recorded class even if the reader changes it before opening the archive.
CREATE FUNCTION era.freeze_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF now()>='2026-12-31 00:00 America/Sao_Paulo'::timestamptz AND NOT EXISTS(SELECT FROM era.stamp)
 THEN PERFORM era.seal(); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER era_last_role BEFORE INSERT OR UPDATE OF role_name ON public.rpg_players
 FOR EACH STATEMENT EXECUTE FUNCTION era.freeze_role();
INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort,required_slots)
 VALUES('era-ascent','Ascensão estelar','Cinco estrelas de prestígio após o nível 100.','original','#ffd18a','#957eff',true,2,ARRAY['frame','title','badge']);
INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,exclusive_tag,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
 SELECT 'era-star-'||s||'-'||slot,'era-ascent',
 (CASE slot WHEN 'frame' THEN 'Órbita' WHEN 'badge' THEN 'Brasão' ELSE 'Título' END)||' · '||label,
 'Ascensão · '||s||' ★ de prestígio',slot,'mythic',tone,'pulse',CASE WHEN slot='frame' THEN 'fantasia' END,
 NULL,'{}',1300+3*s+pos,NULL,1,'free',true,false,'exclusive','keep',true
 FROM (VALUES(1,'Andarilho Celeste','#77f0ce'),(2,'Vigia Lunar','#70caff'),(3,'Herdeiro Astral','#c499ff'),(4,'Arconte Solar','#ff9175'),(5,'Soberano do Infinito','#ffda73')) stars(s,label,tone)
 CROSS JOIN (VALUES('frame',1),('badge',2),('title',3)) slots(slot,pos);
--> statement-breakpoint
-- Only authenticated summaries cross the API. There is no client write access to these tables.
CREATE FUNCTION era.legacy(u uuid, action text, code_in text, term text) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE opening constant timestamptz:='2026-12-31 00:00 America/Sao_Paulo';
 age_days int:= (now() AT TIME ZONE 'America/Sao_Paulo')::date-date '2026-12-31';
 boss anomaly.events; attacks int; bonus int; chapters int; days int; books int;
 lev int; stars int; chest int; archive jsonb; pioneers jsonb; wall jsonb; winner boolean; unlocked int;
BEGIN
 PERFORM era.seal();
 IF age_days=-1 THEN PERFORM anomaly.open_event(false); END IF;
 SELECT * INTO boss FROM anomaly.events WHERE finale;
 SELECT hits INTO attacks FROM anomaly.contributions WHERE uid=u AND encounter=boss.id;
 attacks:=coalesce(attacks,0);
 winner:=coalesce(boss.hp=0 AND NOT boss.cancelled,false);
 SELECT level INTO lev FROM public.profiles WHERE id=u;
 SELECT count(*),count(DISTINCT read_on),count(DISTINCT manga_id)
 INTO chapters,days,books FROM public.chapter_reads WHERE user_id=u AND read_on BETWEEN date '2026-12-31' AND date '2027-01-06';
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
  IF age_days NOT BETWEEN 0 AND 6 THEN RAISE EXCEPTION 'Fora da semana de lançamento'; END IF;
  bonus:=CASE
   WHEN code_in='victory' AND winner THEN 5
   WHEN code_in='final' AND attacks>0 THEN CASE WHEN attacks>=15 THEN 12 WHEN attacks>=5 THEN 7 ELSE 3 END
   WHEN code_in='welcome' AND EXISTS(SELECT FROM auth.users WHERE id=u AND created_at>=opening) THEN 5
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
 RETURN jsonb_build_object('day',age_days+1,'archive',archive,'wall',coalesce(wall,'[]'),'pioneers',coalesce(pioneers,'[]'),
 'level',lev,'total',unlocked,'stars',stars,'owned',(SELECT count(*) FROM public.user_cosmetics a JOIN public.cosmetics c ON c.id=a.cosmetic_id WHERE a.user_id=u AND c.collection_slug='era-ascent' AND c.kind='frame'),
 'reads',chapters,'books',books,'days',days,'amount',coalesce(chest,0),'claimed',ARRAY(SELECT code FROM era.rewards WHERE uid=u),
 'newcomer',EXISTS(SELECT FROM auth.users WHERE id=u AND created_at>=opening),
 'boss',CASE WHEN boss.id IS NOT NULL THEN jsonb_build_object('id',boss.id,'won',winner,'hits',attacks,'fighters',boss.fighters,'hp',boss.hp,'max',boss.maximum,'cancelled',boss.cancelled) END);
END $$;
--> statement-breakpoint
CREATE TABLE era.charts(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),generated timestamptz,works jsonb);
CREATE FUNCTION era.trends(u uuid,kind text) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE data jsonb; result jsonb; stamp timestamptz;
BEGIN
 IF kind NOT IN ('today','live','gems','finish','talk','love','taste','growth') THEN RAISE EXCEPTION 'Filtro inválido'; END IF;
 SELECT generated,works INTO stamp,data FROM era.charts;
 IF (stamp IS NULL OR stamp<now()-interval '90 seconds') AND (data IS NULL OR pg_try_advisory_xact_lock(98001,1)) THEN
  IF data IS NULL THEN PERFORM pg_advisory_xact_lock(98001,1); END IF;
  SELECT generated,works INTO stamp,data FROM era.charts;
  IF stamp IS NULL OR stamp<now()-interval '90 seconds' THEN
   WITH reads AS (
    SELECT manga_id,count(*) FILTER(WHERE read_at>now()-interval '24 hours') today,
     count(*) FILTER(WHERE read_at<=now()-interval '24 hours') prior
    FROM public.chapter_reads WHERE read_at>now()-interval '48 hours' GROUP BY 1
   ), fav AS (SELECT manga_id,count(*) n FROM public.favorites WHERE created_at>now()-interval '7 days' GROUP BY 1),
   talk AS (SELECT c.manga_id,c.chapter_id,h.number,count(*) n FROM public.comments c JOIN public.chapters h ON h.id=c.chapter_id
    WHERE NOT c.hidden AND c.created_at>now()-interval '7 days' AND h.status='published' AND h.published_at<=now() AND h.deleted_at IS NULL GROUP BY 1,2,3),
   top AS (SELECT DISTINCT ON(manga_id) manga_id,number,n FROM talk ORDER BY manga_id,n DESC,number DESC),
   final AS (SELECT DISTINCT ON(c.manga_id) c.manga_id,c.id FROM public.chapters c JOIN public.manga m ON m.id=c.manga_id
    WHERE m.status='completed' AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now() ORDER BY c.manga_id,c.number DESC,c.id),
   complete AS (SELECT f.manga_id,count(DISTINCT r.user_id) n FROM final f JOIN public.chapter_reads r ON r.chapter_id=f.id WHERE r.read_at>now()-interval '7 days' GROUP BY 1)
   SELECT coalesce(jsonb_agg(jsonb_build_object('id',m.id,'today',coalesce(r.today,0),'prior',coalesce(r.prior,0),
    'love',coalesce(f.n,0),'talk',coalesce(t.n,0),'number',t.number,'finish',coalesce(c.n,0))),'[]')
   INTO data FROM public.manga m LEFT JOIN reads r ON r.manga_id=m.id LEFT JOIN fav f ON f.manga_id=m.id
   LEFT JOIN top t ON t.manga_id=m.id LEFT JOIN complete c ON c.manga_id=m.id
   WHERE m.published AND m.deleted_at IS NULL AND coalesce(r.today,f.n,t.n,c.n) IS NOT NULL;
   stamp:=now();
   INSERT INTO era.charts VALUES(true,stamp,data) ON CONFLICT(singleton) DO UPDATE SET works=excluded.works,generated=excluded.generated;
  END IF;
 END IF;
 WITH genres AS (SELECT g.genre_id,count(*) n FROM public.chapter_reads r JOIN public.manga_genres g ON g.manga_id=r.manga_id
  WHERE kind='taste' AND r.user_id=u GROUP BY 1 ORDER BY 2 DESC LIMIT 5),
 metrics AS (SELECT * FROM jsonb_to_recordset(data) AS d(id uuid,today int,prior int,love int,talk int,number numeric,finish int)),
 scores AS (
 SELECT m.title,m.slug,m.cover_url,m.age_rating,m.id,d.number,d.prior,d.today,
 CASE kind WHEN 'today' THEN d.today WHEN 'live' THEN l.n WHEN 'love' THEN d.love WHEN 'talk' THEN d.talk
 WHEN 'finish' THEN d.finish WHEN 'growth' THEN d.today-d.prior
 WHEN 'gems' THEN CASE WHEN m.views<10000 AND d.today<50 THEN d.love END
 WHEN 'taste' THEN (SELECT count(*) FROM genres g JOIN public.manga_genres mg ON mg.genre_id=g.genre_id WHERE mg.manga_id=m.id)
 END score FROM public.manga m LEFT JOIN metrics d ON d.id=m.id
 LEFT JOIN (SELECT c.manga_id,count(*) n FROM public.reader_signals s JOIN public.chapters c ON c.id=s.chapter
  WHERE trends.kind='live' AND s.kind='active' AND s.seen>now()-interval '90 seconds' GROUP BY 1) l ON l.manga_id=m.id
 WHERE m.published AND m.deleted_at IS NULL AND (kind<>'taste' OR NOT EXISTS(SELECT FROM public.chapter_reads r WHERE r.user_id=u AND r.manga_id=m.id)))
 SELECT coalesce(jsonb_agg(t),'[]') INTO result FROM (SELECT * FROM scores WHERE score>0 ORDER BY score DESC,today DESC NULLS LAST,id LIMIT 20) t;
 RETURN jsonb_build_object('items',result,'generated',stamp);
END $$;
--> statement-breakpoint
CREATE FUNCTION era.social(u uuid,op text,args jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE w uuid:=(args->>'work')::uuid; buddy uuid:=(args->>'peer')::uuid;
 term text:=left(trim(coalesce(args->>'term','')),70); shelf text:=args->>'shelf';
 recent jsonb; shelf_rows jsonb; matches jsonb; clubs jsonb; percent int; compatible boolean;
BEGIN
 IF op='sharing' THEN
  INSERT INTO era.settings VALUES(u,coalesce(args->'enabled'='true',false)) ON CONFLICT(uid) DO UPDATE SET share=excluded.share;
 ELSIF op='shelf' THEN
  IF w IS NULL OR shelf IS NULL OR shelf NOT IN ('Favoritas','Maratona','Descobertas','Clube') THEN RAISE EXCEPTION 'Seleção inválida'; END IF;
  PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
  IF args->'enabled'='true' THEN
   IF NOT EXISTS(SELECT FROM public.manga WHERE id=w AND published AND deleted_at IS NULL) THEN RAISE EXCEPTION 'Obra indisponível'; END IF;
   IF (SELECT count(*) FROM era.shelves WHERE uid=u AND kind=shelf)>=30 THEN RAISE EXCEPTION 'Limite de 30 obras por lista'; END IF;
   INSERT INTO era.shelves(uid,work,kind) VALUES(u,w,shelf) ON CONFLICT DO NOTHING;
  ELSE DELETE FROM era.shelves WHERE uid=u AND kind=shelf AND work=w; END IF;
 END IF;
 IF buddy IS NOT NULL THEN
  IF NOT EXISTS(SELECT FROM public.peer_links WHERE a=least(u,buddy) AND b=greatest(u,buddy) AND thread IS NOT NULL AND NOT block_a AND NOT block_b) THEN RAISE EXCEPTION 'Amizade necessária'; END IF;
  SELECT count(*)=2 INTO compatible FROM era.settings WHERE uid IN (u,buddy) AND share;
  IF compatible THEN
   WITH tastes AS (SELECT g.genre_id,count(DISTINCT r.user_id) n FROM public.chapter_reads r JOIN public.manga_genres g ON g.manga_id=r.manga_id
    WHERE r.user_id IN (u,buddy) GROUP BY 1)
   SELECT round(100.0*count(*) FILTER(WHERE n=2)/nullif(count(*),0)) INTO percent FROM tastes;
  END IF;
 END IF;
 WITH friends AS (SELECT CASE WHEN a=u THEN b ELSE a END who FROM public.peer_links
   WHERE u IN(a,b) AND thread IS NOT NULL AND NOT block_a AND NOT block_b),
 posts AS (
  SELECT f.who,r.manga_id,r.read_at stamp,'Leu' label FROM friends f JOIN era.settings s ON s.uid=f.who AND s.share
  CROSS JOIN LATERAL (SELECT manga_id,read_at FROM public.chapter_reads WHERE user_id=f.who ORDER BY read_at DESC LIMIT 3) r
  UNION ALL SELECT f.who,z.work,z.created,'Adicionou em '||z.kind FROM friends f JOIN era.shelves z ON z.uid=f.who WHERE z.kind<>'Clube'
  UNION ALL SELECT f.who,c.manga_id,s.seen,'Lendo agora' FROM friends f JOIN era.settings a ON a.uid=f.who AND a.share JOIN public.reader_signals s ON s.person=f.who AND s.kind='active'
   JOIN public.chapters c ON c.id=s.chapter WHERE s.seen>now()-interval '90 seconds')
 SELECT coalesce(jsonb_agg(t),'[]') INTO recent FROM (
 SELECT p.username,m.title,m.slug,m.age_rating,r.stamp,r.label FROM posts r JOIN public.profiles p ON p.id=r.who JOIN public.manga m ON m.id=r.manga_id
 WHERE m.published AND m.deleted_at IS NULL ORDER BY r.stamp DESC LIMIT 30) t;
 SELECT coalesce(jsonb_agg(t),'[]') INTO shelf_rows FROM (
 SELECT x.uid=u mine,p.username,m.title,m.slug,m.age_rating,m.id,x.kind FROM era.shelves x JOIN public.profiles p ON p.id=x.uid JOIN public.manga m ON m.id=x.work
 WHERE m.published AND m.deleted_at IS NULL AND (x.uid=u OR (x.kind<>'Clube' AND (term='' OR lower(p.username)=lower(term))
 AND NOT EXISTS(SELECT FROM public.peer_links WHERE a=least(u,x.uid) AND b=greatest(u,x.uid) AND (block_a OR block_b))))
 ORDER BY (x.uid=u) DESC,x.created DESC LIMIT 160) t;
 SELECT coalesce(jsonb_agg(t),'[]') INTO matches FROM (
 SELECT m.id,m.title,m.slug,m.age_rating FROM public.manga m WHERE length(term)>1 AND m.published AND m.deleted_at IS NULL
 AND (position(lower(term) in lower(m.title))>0 OR m.slug=term) ORDER BY title LIMIT 16) t;
 SELECT coalesce(jsonb_agg(t),'[]') INTO clubs FROM (
 SELECT x.work id,m.title,m.slug,m.age_rating,count(*) members,bool_or(x.uid=u) joined,
 (SELECT count(*) FROM era.shelves j JOIN public.chapter_reads r ON j.uid=r.user_id AND j.work=r.manga_id
   WHERE j.kind='Clube' AND j.work=x.work AND r.read_at>=greatest(j.created,now()-interval '7 days')) reads
 FROM era.shelves x JOIN public.manga m ON m.id=x.work WHERE x.kind='Clube' AND m.published AND m.deleted_at IS NULL
 GROUP BY x.work,m.id,m.title,m.slug,m.age_rating ORDER BY joined DESC,members DESC,m.title LIMIT 40) t;
 RETURN jsonb_build_object('share',EXISTS(SELECT FROM era.settings WHERE uid=u AND share),'feed',recent,'lists',shelf_rows,'matches',matches,'clubs',clubs,
 'compatible',compatible,'percent',percent);
END $$;
--> statement-breakpoint
CREATE FUNCTION public.era_hub(op text,args jsonb DEFAULT '{}') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); cid uuid:=(args->>'id')::uuid; result jsonb; payload bytea;
 media_type text:=args->>'mime'; signal text:=args->>'kind'; admin boolean;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na Eternal'; END IF;
 IF op IN ('legacy','claim','prestige') THEN RETURN era.legacy(u,op,args->>'code',left(trim(coalesce(args->>'term','')),64)); END IF;
 IF op='trends' THEN RETURN era.trends(u,coalesce(args->>'type','today')); END IF;
 IF op IN ('social','sharing','shelf') THEN RETURN era.social(u,op,args); END IF;
 IF op='signal' THEN
  IF signal IN ('gpu','stall','discard','script','blank','promise','image','sync')
    AND args->>'platform' IN ('Android','iOS','PC') AND args->>'browser' IN ('Chrome','Safari','Firefox','Edge','WebView','Outro')
    AND args->>'screen' IN ('Início','Ranking','Leitor','Perfil','RPG','Outras') THEN
   INSERT INTO era.health VALUES(u,signal,args->>'platform',args->>'browser',args->>'screen',now()) ON CONFLICT(uid,kind)
   DO UPDATE SET seen=now(),platform=excluded.platform,browser=excluded.browser,screen=excluded.screen WHERE era.health.seen<now()-interval '30 seconds';
  END IF;
  RETURN '{}'::jsonb;
 END IF;
 IF op='react' THEN
  IF NOT EXISTS(SELECT FROM public.comments WHERE id=cid AND NOT hidden) OR EXISTS(SELECT FROM public.comment_bans WHERE user_id=u) THEN RAISE EXCEPTION 'Reação indisponível'; END IF;
  IF args->>'emote' IS NULL THEN DELETE FROM era.reactions WHERE comment_id=cid AND uid=u;
  ELSE INSERT INTO era.reactions VALUES(u,cid,args->>'emote') ON CONFLICT(uid,comment_id) DO UPDATE SET emote=excluded.emote; END IF;
  RETURN '{}'::jsonb;
 ELSIF op='reactions' THEN
  SELECT coalesce(jsonb_object_agg(q.id,q.detail),'{}') INTO result FROM (
    SELECT c.id,jsonb_build_object('mine',max(r.emote) FILTER(WHERE r.uid=u),'media',a.approved,
    'counts',jsonb_build_object('fogo',count(*) FILTER(WHERE r.emote='fogo'),'coroa',count(*) FILTER(WHERE r.emote='coroa'),
    'choro',count(*) FILTER(WHERE r.emote='choro'),'choque',count(*) FILTER(WHERE r.emote='choque'))) detail
    FROM public.comments c LEFT JOIN era.reactions r ON r.comment_id=c.id LEFT JOIN era.media a ON a.comment_id=c.id
    WHERE NOT c.hidden AND c.id IN (SELECT x::uuid FROM jsonb_array_elements_text(args->'ids') x LIMIT 200)
    GROUP BY c.id,a.approved) q;
  RETURN result;
 ELSIF op='attach' THEN
  IF NOT EXISTS(SELECT FROM public.comments WHERE id=cid AND user_id=u AND parent_id IS NOT NULL AND NOT hidden AND created_at>=now()-interval '2 minutes')
   OR EXISTS(SELECT FROM public.comment_bans WHERE user_id=u) OR coalesce(length(args->>'file'),0) NOT BETWEEN 16 AND 699052 THEN RAISE EXCEPTION 'Anexo inválido'; END IF;
  payload:=decode(args->>'file','base64');
  IF octet_length(payload)>524288 OR NOT coalesce((media_type='image/gif' AND left(encode(substring(payload,1,6),'hex'),12) IN ('474946383761','474946383961'))
   OR (media_type='image/png' AND substring(payload,1,8)=decode('89504e470d0a1a0a','hex'))
   OR (media_type='image/jpeg' AND substring(payload,1,3)=decode('ffd8ff','hex')),false) THEN RAISE EXCEPTION 'Formato inválido'; END IF;
  PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
  IF (SELECT count(*) FROM era.media m JOIN public.comments c ON c.id=m.comment_id WHERE c.user_id=u AND m.created>now()-interval '1 day')>=5
  THEN RAISE EXCEPTION 'Limite diário de anexos'; END IF;
  INSERT INTO era.media(comment_id,mime,payload) VALUES(cid,media_type,payload);
  RETURN '{}'::jsonb;
 END IF;
 admin:=coalesce(public.has_role(u,'admin'),false);
 IF op='image' THEN
  SELECT to_jsonb('data:'||m.mime||';base64,'||replace(encode(m.payload,'base64'),E'\n','')) INTO result
   FROM era.media m JOIN public.comments c ON c.id=m.comment_id
   WHERE m.comment_id=cid AND (admin OR (m.approved AND NOT c.hidden));
  IF result IS NULL THEN RAISE EXCEPTION 'Imagem indisponível'; END IF;
  RETURN result;
 END IF;
 IF NOT admin THEN RAISE EXCEPTION 'Acesso restrito' USING ERRCODE='42501'; END IF;
 IF op='health' THEN
  SELECT coalesce(jsonb_agg(t),'[]') INTO result FROM (SELECT kind,platform,browser,screen,count(*) affected FROM era.health
   WHERE seen>now()-interval '24 hours' GROUP BY 1,2,3,4 ORDER BY affected DESC LIMIT 30) t;
  RETURN result;
 END IF;
 IF op='review' THEN
  IF cid IS NOT NULL THEN
    UPDATE era.media SET approved=coalesce(args->'approve'='true',false),payload=CASE WHEN args->'approve'='true' THEN era.media.payload END
     WHERE comment_id=cid AND (approved IS NULL OR approved=true AND args->'approve'='false');
    IF FOUND THEN INSERT INTO public.admin_logs(actor_id,action,details) VALUES(u,'era_review',jsonb_build_object('id',cid,'approved',args->'approve')); END IF;
  END IF;
  SELECT coalesce(jsonb_agg(t),'[]') INTO result FROM (SELECT comment_id id,m.created,p.username,c.body,m.approved FROM era.media m
   JOIN public.comments c ON m.comment_id=c.id JOIN public.profiles p ON p.id=c.user_id WHERE m.approved IS NULL OR m.approved
   ORDER BY m.approved NULLS FIRST,m.created DESC LIMIT 40) t;
  RETURN result;
 END IF;
 RAISE EXCEPTION 'Ação inválida';
END $$;
REVOKE ALL ON FUNCTION public.era_hub(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.era_hub(text,jsonb) TO authenticated;
--> statement-breakpoint
-- The existing comment policies, validation, limits and notifications still run as the reader.
CREATE FUNCTION public.era_reply(args jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE cid uuid;
BEGIN
 INSERT INTO public.comments(user_id,manga_id,chapter_id,parent_id,body,is_spoiler)
 VALUES(auth.uid(),(args->>'manga_id')::uuid,(args->>'chapter_id')::uuid,(args->>'parent_id')::uuid,args->>'body',coalesce(args->'is_spoiler'='true',false)) RETURNING id INTO cid;
 PERFORM public.era_hub('attach',jsonb_build_object('id',cid,'file',args->>'file','mime',args->>'mime'));
 RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.era_reply(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.era_reply(jsonb) TO authenticated;
DO $$ DECLARE t text; BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='era' LOOP
  EXECUTE format('ALTER TABLE era.%I ENABLE ROW LEVEL SECURITY',t);
 END LOOP;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA era FROM PUBLIC,anon,authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA era FROM PUBLIC,anon,authenticated;
