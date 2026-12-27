-- Private campaign data. Only aggregate counts and eligible posts leave the RPC.
CREATE SCHEMA pulse_private;
REVOKE ALL ON SCHEMA pulse_private FROM PUBLIC,anon,authenticated;
CREATE TABLE pulse_private.posts(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), author uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('news','update','event','gift','maintenance','poll','live','secret','collection','status','code','preview','fix')),
 title text NOT NULL CHECK(length(title) BETWEEN 2 AND 100),
 body text NOT NULL CHECK(length(body) BETWEEN 1 AND 3000),
 image text CHECK(image ~ '^https://[^[:space:]]+$' AND length(image)<=1000),
 link text CHECK(link ~ '^/[A-Za-z0-9_-]' AND link !~ '[[:cntrl:]]' AND position(chr(92) in link)=0 AND length(link)<=500),
 label text CHECK(length(label)<=40),
 starts timestamptz NOT NULL DEFAULT now(), ends timestamptz NOT NULL, CHECK(ends>starts), event_at timestamptz CHECK(event_at>=starts AND event_at<ends),
 stopped boolean NOT NULL DEFAULT false, popup boolean NOT NULL DEFAULT false,
 min_level int NOT NULL DEFAULT 0 CHECK(min_level BETWEEN 0 AND 100000),
 vip boolean NOT NULL DEFAULT false, recipient uuid REFERENCES auth.users(id) ON DELETE CASCADE,
 coins int NOT NULL DEFAULT 0 CHECK(coins BETWEEN 0 AND 100000),
 cosmetic uuid REFERENCES public.cosmetics(id), crate uuid REFERENCES public.loot_crate_types(id),
 quantity int NOT NULL DEFAULT 0 CHECK(quantity BETWEEN 0 AND 10),
 CHECK((crate IS NULL)=(quantity=0)), goal int NOT NULL DEFAULT 0 CHECK(goal BETWEEN 0 AND 1000),
 options text[], CHECK(kind<>'poll' OR coalesce(cardinality(options),0) BETWEEN 2 AND 6),
 code text UNIQUE, CHECK((kind='code')=(code IS NOT NULL) AND (code IS NULL OR code ~ '^[A-Z0-9_-]{6,40}$')),
 CHECK(kind NOT IN ('gift','code','secret') OR coins>0 OR cosmetic IS NOT NULL OR crate IS NOT NULL),
 CHECK(kind<>'secret' OR goal>0)
);
CREATE INDEX pulse_active ON pulse_private.posts(ends,starts) WHERE NOT stopped;
CREATE TABLE pulse_private.receipts(
 uid uuid REFERENCES auth.users(id) ON DELETE CASCADE, post uuid REFERENCES pulse_private.posts(id) ON DELETE CASCADE,
 delivered boolean DEFAULT false, seen boolean DEFAULT false, clicked boolean DEFAULT false,
 claimed timestamptz, reaction text CHECK(reaction IN ('heart','fire','star')), vote int,
 PRIMARY KEY(uid,post)
);
CREATE INDEX pulse_counts ON pulse_private.receipts(post);
CREATE TABLE pulse_private.settings(
 uid uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 muted text[] NOT NULL DEFAULT '{}', quiet_from integer CHECK(quiet_from BETWEEN 0 AND 23),
 quiet_to integer CHECK(quiet_to BETWEEN 0 AND 23), sound boolean NOT NULL DEFAULT false,
 attempts int DEFAULT 0, attempted timestamptz
);
CREATE TABLE pulse_private.devices(
 endpoint text PRIMARY KEY,uid uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 keys jsonb NOT NULL, registered timestamptz DEFAULT now(), checked timestamptz
);
CREATE INDEX pulse_device_owner ON pulse_private.devices(uid);
CREATE TABLE pulse_private.outbox(
 id uuid DEFAULT gen_random_uuid() PRIMARY KEY, endpoint text REFERENCES pulse_private.devices ON DELETE CASCADE,
 notice uuid REFERENCES public.notifications ON DELETE CASCADE, tries int DEFAULT 0, due timestamptz DEFAULT now(),
 UNIQUE(endpoint,notice)
);
CREATE INDEX pulse_due ON pulse_private.outbox(due);
ALTER TABLE public.notifications ADD COLUMN archived boolean NOT NULL DEFAULT false,
 ADD COLUMN category text NOT NULL DEFAULT 'system', ADD COLUMN campaign uuid;
REVOKE UPDATE ON public.notifications FROM authenticated;
GRANT UPDATE(read,archived) ON public.notifications TO authenticated;
CREATE INDEX pulse_unread ON public.notifications(user_id,created_at DESC) WHERE NOT read AND NOT archived;
-- Public revision contains no campaign or recipient information.
CREATE TABLE public.pulse_revision(id int PRIMARY KEY CHECK(id=1), changed timestamptz NOT NULL);
ALTER TABLE public.pulse_revision ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pulse_revision FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.pulse_revision TO authenticated;
CREATE POLICY pulse_revision_read ON public.pulse_revision FOR SELECT TO authenticated USING(true);
INSERT INTO public.pulse_revision VALUES(1,now());
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_publication WHERE pubname='supabase_realtime' AND NOT puballtables)
 THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.pulse_revision; END IF;
 IF EXISTS(SELECT FROM pg_publication WHERE pubname='supabase_realtime' AND NOT puballtables)
 AND NOT EXISTS(SELECT FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='notifications')
 THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications; END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION pulse_private.allowed(p pulse_private.posts,u uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT NOT p.stopped AND p.starts<=now() AND p.ends>now() AND (p.recipient IS NULL OR p.recipient=u)
 AND EXISTS(SELECT FROM public.profiles f WHERE f.id=u AND f.level>=p.min_level AND (NOT p.vip OR f.plan::text IN ('eternal','eternal_sunshine')))
$$;
CREATE FUNCTION pulse_private.quiet(u uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT EXISTS(SELECT FROM pulse_private.settings s WHERE s.uid=u AND
 mod(extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo')::int-s.quiet_from+24,24)<mod(s.quiet_to-s.quiet_from+24,24))
$$;
CREATE FUNCTION pulse_private.classify() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.campaign IS NULL THEN
 NEW.category:=CASE WHEN NEW.link LIKE '/obra/%' AND NEW.title ILIKE 'Novo%capítulo%' THEN 'reading'
 WHEN NEW.link='/amigos' THEN 'social' WHEN NEW.link='/faccoes' THEN 'guild'
 WHEN NEW.link LIKE '/loja%' THEN 'collection'
 WHEN NEW.title ~* '(baú|prêmio|recompensa|presente)' THEN 'gift' ELSE 'system' END;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER pulse_classify BEFORE INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION pulse_private.classify();
CREATE FUNCTION pulse_private.enqueue() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO pulse_private.outbox(endpoint,notice)
 SELECT d.endpoint,NEW.id FROM pulse_private.devices d WHERE d.uid=NEW.user_id
 AND NOT EXISTS(SELECT FROM pulse_private.settings s WHERE s.uid=d.uid AND NEW.category=ANY(s.muted))
 ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
CREATE TRIGGER pulse_enqueue AFTER INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION pulse_private.enqueue();
CREATE FUNCTION pulse_private.guild_notice() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.kind='invite' AND (TG_OP='INSERT' OR OLD.kind IS DISTINCT FROM NEW.kind) THEN
 INSERT INTO public.notifications(user_id,title,link) VALUES(NEW.person,'Convite para uma guilda','/faccoes');
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER pulse_guild AFTER INSERT OR UPDATE OF kind ON public.guild_access FOR EACH ROW EXECUTE FUNCTION pulse_private.guild_notice();
CREATE FUNCTION pulse_private.sync(u uuid) RETURNS void LANGUAGE sql SET search_path='' AS $$
 WITH sent AS (
 INSERT INTO pulse_private.receipts(uid,post,delivered)
 SELECT u,p.id,true FROM pulse_private.posts p WHERE NOT p.stopped AND p.ends>now() AND p.starts<=now()
 AND p.code IS NULL AND pulse_private.allowed(p,u)
 AND NOT EXISTS(SELECT FROM pulse_private.receipts r WHERE r.uid=u AND r.post=p.id AND r.delivered)
 ON CONFLICT(uid,post) DO UPDATE SET delivered=true WHERE NOT receipts.delivered RETURNING post)
 INSERT INTO public.notifications(user_id,title,body,link,campaign,category)
 SELECT u,p.title,left(p.body,160),'/pulse',p.id,CASE WHEN p.kind IN ('maintenance','status','live','event','collection') THEN p.kind
 WHEN p.coins>0 OR p.crate IS NOT NULL OR p.cosmetic IS NOT NULL THEN 'gift' ELSE 'news' END
 FROM sent JOIN pulse_private.posts p ON p.id=sent.post
$$;
--> statement-breakpoint
CREATE FUNCTION pulse_private.claim(u uuid,p pulse_private.posts) RETURNS boolean LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT pulse_private.allowed(p,u) OR p.event_at>now() OR (p.coins=0 AND p.crate IS NULL AND p.cosmetic IS NULL) THEN RETURN false; END IF;
 IF p.goal>0 AND (SELECT count(*) FROM public.chapter_reads WHERE user_id=u AND read_at>=coalesce(p.event_at,p.starts))<p.goal THEN RETURN false; END IF;
 INSERT INTO pulse_private.receipts(uid,post,claimed,seen) VALUES(u,p.id,now(),true)
 ON CONFLICT(uid,post) DO UPDATE SET claimed=now(),seen=true WHERE receipts.claimed IS NULL;
 IF NOT FOUND THEN RETURN false; END IF;
 IF p.coins>0 THEN PERFORM public.coins_apply(u,p.coins,'event','Eternal Pulse','pulse:'||p.id||':'||u,NULL,NULL); END IF;
 IF p.crate IS NOT NULL THEN
 IF NOT EXISTS(SELECT FROM public.loot_crate_types WHERE id=p.crate AND active) THEN RAISE EXCEPTION 'Baú indisponível.'; END IF;
 INSERT INTO public.user_loot_crates(user_id,crate_type_id,source) SELECT u,p.crate,'admin' FROM generate_series(1,p.quantity);
 END IF;
 IF p.cosmetic IS NOT NULL THEN
 IF NOT EXISTS(SELECT FROM public.cosmetics WHERE id=p.cosmetic AND active AND edition_size IS NULL) THEN RAISE EXCEPTION 'Cosmético indisponível.'; END IF;
 INSERT INTO public.user_cosmetics(user_id,cosmetic_id,source) VALUES(u,p.cosmetic,'pulse') ON CONFLICT DO NOTHING;
 END IF;
 UPDATE public.notifications SET read=true WHERE user_id=u AND campaign=p.id;
 RETURN true;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.eternal_pulse(op text,args jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); pid uuid:=(args->>'id')::uuid; p pulse_private.posts; target uuid;
 result jsonb; tally int:=0; today date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
 device text:=args->>'endpoint'; options_list text[]; s pulse_private.settings;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 IF op IN ('admin','create','stop') THEN
 IF public.has_role(u,'admin') IS NOT TRUE THEN RAISE EXCEPTION 'Acesso restrito.'; END IF;
 IF op='create' THEN
 IF nullif(trim(args->>'recipient'),'') IS NOT NULL THEN
 SELECT id INTO target FROM public.profiles WHERE username=trim(args->>'recipient');
 IF target IS NULL THEN RAISE EXCEPTION 'Usuário não encontrado.'; END IF; END IF;
 IF nullif(args->>'cosmetic','') IS NOT NULL AND NOT EXISTS(SELECT FROM public.cosmetics WHERE id=(args->>'cosmetic')::uuid AND active AND edition_size IS NULL) THEN RAISE EXCEPTION 'Item inválido.'; END IF;
 IF nullif(args->>'crate','') IS NOT NULL AND NOT EXISTS(SELECT FROM public.loot_crate_types WHERE id=(args->>'crate')::uuid AND active) THEN RAISE EXCEPTION 'Baú inválido.'; END IF;
 SELECT array_agg(trim(v)) INTO options_list FROM jsonb_array_elements_text(args->'options') v WHERE length(trim(v)) BETWEEN 1 AND 80;
 INSERT INTO pulse_private.posts(author,title,body,kind,image,link,label,starts,ends,event_at,popup,min_level,vip,recipient,coins,cosmetic,crate,quantity,goal,options,code)
 VALUES(u,trim(args->>'title'),trim(args->>'body'),args->>'kind',nullif(args->>'image',''),nullif(args->>'link',''),nullif(args->>'label',''),
 greatest(now(),(args->>'starts')::timestamptz),(args->>'ends')::timestamptz,(args->>'event_at')::timestamptz,coalesce((args->>'popup')::boolean,false),
 coalesce((args->>'level')::int,0),coalesce((args->>'vip')::boolean,false),target,coalesce((args->>'coins')::int,0),
 nullif(args->>'cosmetic','')::uuid,nullif(args->>'crate','')::uuid,coalesce((args->>'quantity')::int,0),coalesce((args->>'goal')::int,0),
 options_list,upper(nullif(trim(args->>'code'),''))) RETURNING id INTO pid;
 IF EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=pid AND a.starts<=now() AND a.recipient IS NULL AND a.code IS NULL)
 THEN UPDATE public.pulse_revision SET changed=clock_timestamp(); END IF;
 RETURN to_jsonb(pid);
 ELSIF op='stop' THEN
 UPDATE pulse_private.posts SET stopped=true WHERE id=pid;
 UPDATE public.pulse_revision SET changed=clock_timestamp();
 RETURN 'true';
 END IF;
 RETURN jsonb_build_object('items',coalesce((SELECT jsonb_agg(t) FROM (
 SELECT a.id,a.title,a.starts,a.ends,a.stopped,a.kind,a.code,a.vip,a.min_level,f.username,
 count(*) FILTER(WHERE r.seen) views,count(*) FILTER(WHERE r.clicked) clicks,count(r.claimed) claims,count(r.vote) votes
 FROM pulse_private.posts a LEFT JOIN pulse_private.receipts r ON r.post=a.id LEFT JOIN public.profiles f ON f.id=a.recipient
 GROUP BY a.id,f.username ORDER BY a.starts DESC LIMIT 150) t),'[]'),
 'cosmetics',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) ORDER BY name),'[]') FROM public.cosmetics WHERE active AND edition_size IS NULL),
 'crates',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) ORDER BY name),'[]') FROM public.loot_crate_types WHERE active));
 END IF;
 IF op='prefs' THEN
 INSERT INTO pulse_private.settings(uid,muted,quiet_from,quiet_to,sound) VALUES
 (u,ARRAY(SELECT jsonb_array_elements_text(args->'muted') LIMIT 20),(args->>'from')::int,(args->>'to')::int,coalesce((args->>'sound')::boolean,false))
 ON CONFLICT(uid) DO UPDATE SET muted=excluded.muted,quiet_from=excluded.quiet_from,quiet_to=excluded.quiet_to,sound=excluded.sound;
 RETURN 'true';
 ELSIF op='subscribe' THEN
 IF device IS NULL OR device !~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)?push\.services\.mozilla\.com|([a-z0-9-]+\.)?notify\.windows\.com|([a-z0-9-]+\.)?push\.apple\.com)/[^[:space:]]+$'
 OR length(device)>1500 OR coalesce(args#>>'{keys,p256dh}','') !~ '^[a-zA-Z0-9_-]{87}$' OR coalesce(args#>>'{keys,auth}','') !~ '^[a-zA-Z0-9_-]{22}$' THEN RAISE EXCEPTION 'Assinatura inválida.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('pulse:'||u,0));
 IF (SELECT count(*) FROM pulse_private.devices WHERE uid=u AND endpoint<>device)>=5 THEN RAISE EXCEPTION 'Limite de cinco dispositivos.'; END IF;
 INSERT INTO pulse_private.devices(endpoint,uid,keys) VALUES(device,u,args->'keys') ON CONFLICT(endpoint) DO UPDATE SET keys=excluded.keys WHERE devices.uid=u;
 IF NOT FOUND THEN RAISE EXCEPTION 'Desative as notificações do outro perfil neste navegador.'; END IF;
 RETURN 'true';
 ELSIF op='unsubscribe' THEN DELETE FROM pulse_private.devices WHERE uid=u AND endpoint=device; RETURN 'true';
 ELSIF op='device' THEN RETURN to_jsonb(EXISTS(SELECT FROM pulse_private.devices WHERE uid=u AND endpoint=device));
 END IF;
 IF op IN ('claim','all','redeem') THEN
 PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
 IF op='redeem' THEN
 INSERT INTO pulse_private.settings(uid,attempts,attempted) VALUES(u,1,now()) ON CONFLICT(uid) DO UPDATE SET
 attempts=CASE WHEN settings.attempted>now()-interval '10 minutes' THEN settings.attempts+1 ELSE 1 END,attempted=now() RETURNING * INTO s;
 IF s.attempts>10 THEN RETURN '{"error":"Aguarde 10 minutos antes de tentar outro código."}'; END IF;
 END IF;
 FOR p IN SELECT a.* FROM pulse_private.posts a WHERE NOT a.stopped AND a.starts<=now() AND a.ends>now() AND
 (CASE WHEN op='redeem' THEN a.code=upper(trim(args->>'code')) ELSE a.code IS NULL AND (op='all' OR a.id=pid) END)
 ORDER BY a.id FOR SHARE LOOP
 IF pulse_private.claim(u,p) THEN
 tally:=tally+1;
 IF op='redeem' THEN
 result:=jsonb_build_object('coins',p.coins,'cosmetic',(SELECT name FROM public.cosmetics WHERE id=p.cosmetic),
 'crate',(SELECT p.quantity||' × '||name FROM public.loot_crate_types WHERE id=p.crate));
 END IF;
 END IF;
 END LOOP;
 RETURN jsonb_build_object('count',tally,'prize',result);
 END IF;
 IF op='popup' THEN
 UPDATE pulse_private.receipts r SET seen=true FROM pulse_private.posts a
 WHERE a.id=pid AND r.uid=u AND r.post=a.id AND NOT r.seen AND a.popup AND a.code IS NULL
 AND pulse_private.allowed(a,u) AND NOT pulse_private.quiet(u)
 AND EXISTS(SELECT FROM public.notifications n WHERE n.user_id=u AND n.campaign=pid AND NOT n.read AND NOT n.archived
 AND NOT EXISTS(SELECT FROM pulse_private.settings z WHERE z.uid=u AND n.category=ANY(z.muted)));
 RETURN to_jsonb(FOUND);
 END IF;
 IF op IN ('view','click','vote','react') THEN
 SELECT * INTO p FROM pulse_private.posts a WHERE a.id=pid AND a.code IS NULL AND pulse_private.allowed(a,u) FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Publicação indisponível.'; END IF;
 INSERT INTO pulse_private.receipts(uid,post,seen) VALUES(u,pid,true) ON CONFLICT(uid,post) DO UPDATE SET seen=true;
 IF op='click' THEN UPDATE pulse_private.receipts SET clicked=true WHERE uid=u AND post=pid;
 ELSIF op='vote' THEN
 IF NOT coalesce((args->>'vote')::int BETWEEN 1 AND cardinality(p.options),false) OR p.kind<>'poll' THEN RAISE EXCEPTION 'Opção inválida.'; END IF;
 UPDATE pulse_private.receipts SET vote=(args->>'vote')::int WHERE uid=u AND post=pid AND vote IS NULL;
 ELSIF op='react' THEN UPDATE pulse_private.receipts SET reaction=args->>'reaction' WHERE uid=u AND post=pid;
 END IF;
 RETURN 'true';
 END IF;
 IF op IN ('inbox','archive','mark') THEN
 IF op='archive' THEN UPDATE public.notifications SET archived=(args->>'archived')::boolean,read=true WHERE user_id=u AND id=pid; RETURN 'true'; END IF;
 IF op='mark' THEN UPDATE public.notifications SET read=true WHERE user_id=u AND NOT read AND
 (args->>'all'='true' OR id IN(SELECT value::uuid FROM jsonb_array_elements_text(args->'ids'))); RETURN 'true'; END IF;
 PERFORM pulse_private.sync(u);
 SELECT * INTO s FROM pulse_private.settings WHERE uid=u;
 RETURN jsonb_build_object('muted',coalesce(s.muted,'{}'),'sound',coalesce(s.sound,false),'quiet',pulse_private.quiet(u),
 'from',s.quiet_from,'to',s.quiet_to,
 'unread',(SELECT count(*) FROM public.notifications n WHERE n.user_id=u AND NOT n.read AND NOT n.archived
 AND NOT n.category=ANY(coalesce(s.muted,'{}')) AND (n.campaign IS NULL OR EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=n.campaign AND pulse_private.allowed(a,u)))),
 'items',coalesce((SELECT jsonb_agg(t) FROM (
 SELECT n.*,(SELECT a.image FROM pulse_private.posts a WHERE a.id=n.campaign) image FROM public.notifications n WHERE n.user_id=u AND n.archived=coalesce((args->>'archived')::boolean,false)
 AND (n.campaign IS NULL OR EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=n.campaign AND pulse_private.allowed(a,u)))
 AND (coalesce(args->>'category','')='' OR n.category=args->>'category')
 AND (coalesce((args->>'history')::boolean,false) OR NOT n.category=ANY(coalesce(s.muted,'{}')))
 ORDER BY n.created_at DESC,n.id LIMIT 30 OFFSET greatest(0,(args->>'offset')::int)) t),'[]'),
 'popup',(SELECT a.id FROM pulse_private.posts a JOIN pulse_private.receipts r ON r.post=a.id AND r.uid=u
 JOIN public.notifications n ON n.campaign=a.id AND n.user_id=u
 WHERE a.popup AND NOT r.seen AND NOT n.archived AND NOT n.read AND pulse_private.allowed(a,u)
 AND NOT n.category=ANY(coalesce(s.muted,'{}')) AND NOT pulse_private.quiet(u) ORDER BY a.starts DESC LIMIT 1));
 END IF;
 IF op='feed' THEN
 SELECT coalesce(jsonb_agg(t),'[]') INTO result FROM (
 SELECT a.id,a.kind,a.title,a.body,a.image,a.link,a.label,a.starts,a.ends,a.event_at,a.coins,a.quantity,a.goal,a.options,
 c.name cosmetic,b.name crate,r.seen,r.claimed,r.reaction,r.vote,
 CASE WHEN a.goal>0 THEN (SELECT count(*) FROM public.chapter_reads WHERE user_id=u AND read_at>=coalesce(a.event_at,a.starts)) ELSE 0 END progress,
 (SELECT count(*) FROM pulse_private.receipts v WHERE v.post=a.id AND v.reaction IS NOT NULL) reactions,
 ARRAY(SELECT count(v.vote) FROM generate_series(1,cardinality(a.options)) i LEFT JOIN pulse_private.receipts v ON v.post=a.id AND v.vote=i GROUP BY i ORDER BY i) totals
 FROM pulse_private.posts a LEFT JOIN pulse_private.receipts r ON r.uid=u AND r.post=a.id
 LEFT JOIN public.cosmetics c ON c.id=a.cosmetic LEFT JOIN public.loot_crate_types b ON b.id=a.crate
 WHERE a.code IS NULL AND pulse_private.allowed(a,u) AND (pid IS NULL OR a.id=pid)
 ORDER BY a.starts DESC,a.id) t;
 RETURN result;
 END IF;
 IF op='live' THEN
 RETURN (SELECT coalesce(jsonb_agg(t),'[]') FROM (
 SELECT m.title,m.slug,c.number,c.published_at FROM public.chapters c JOIN public.manga m ON m.id=c.manga_id
 WHERE m.published AND m.deleted_at IS NULL AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now()
 AND EXISTS(SELECT FROM public.chapter_pages pg WHERE pg.chapter_id=c.id)
 ORDER BY c.published_at DESC LIMIT 5) t);
 END IF;
 IF op='daily' THEN
 RETURN jsonb_build_object('reads',(SELECT count(*) FROM public.chapter_reads WHERE user_id=u AND read_on=today),
 'week',(SELECT count(*) FROM public.chapter_reads WHERE user_id=u AND read_on>=today-6),
 'updates',(SELECT count(*) FROM public.notifications WHERE user_id=u AND category='reading' AND created_at>=today::timestamp AT TIME ZONE 'America/Sao_Paulo'),
 'memory',(SELECT jsonb_build_object('title',m.title,'slug',m.slug,'day',r.read_on,'number',c.number)
 FROM public.chapter_reads r JOIN public.manga m ON m.id=r.manga_id JOIN public.chapters c ON c.id=r.chapter_id
 WHERE r.user_id=u AND r.read_on<today AND m.published AND m.deleted_at IS NULL AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now()
 ORDER BY (to_char(r.read_on,'MMDD')=to_char(today,'MMDD')) DESC,r.read_at LIMIT 1));
 END IF;
 RAISE EXCEPTION 'Operação desconhecida.';
END $$;
REVOKE ALL ON FUNCTION public.eternal_pulse(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_pulse(text,jsonb) TO authenticated;
--> statement-breakpoint
-- Small leased batches. Only the delivery service has access to push endpoints.
CREATE FUNCTION public.pulse_delivery(op text,args jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item record; result jsonb; previous text:=current_setting('request.jwt.claim.sub',true);
BEGIN
 IF op='ack' THEN
 DELETE FROM pulse_private.devices WHERE endpoint IN(SELECT o.endpoint FROM pulse_private.outbox o WHERE o.id IN(SELECT value::uuid FROM jsonb_array_elements_text(args->'gone')));
 DELETE FROM pulse_private.outbox WHERE id IN(SELECT value::uuid FROM jsonb_array_elements_text(args->'sent'));
 RETURN 'true';
 END IF;
 IF op='sync' THEN
 FOR item IN SELECT uid FROM pulse_private.devices GROUP BY uid HAVING min(checked) IS NULL OR min(checked)<now()-interval '4 minutes'
 ORDER BY min(checked) NULLS FIRST LIMIT 100 LOOP
 PERFORM set_config('request.jwt.claim.sub',item.uid::text,true);
 PERFORM radar_private.sync_notifications();
 PERFORM pulse_private.sync(item.uid);
 UPDATE pulse_private.devices SET checked=now() WHERE uid=item.uid;
 END LOOP;
 PERFORM set_config('request.jwt.claim.sub',coalesce(previous,''),true);
 DELETE FROM pulse_private.outbox o USING public.notifications n WHERE n.id=o.notice AND (n.read OR n.archived OR n.created_at<now()-interval '24 hours' OR (o.tries>=4 AND o.due<=now())
 OR EXISTS(SELECT FROM pulse_private.settings s WHERE s.uid=n.user_id AND n.category=ANY(s.muted))
 OR (n.campaign IS NOT NULL AND NOT EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=n.campaign AND pulse_private.allowed(a,n.user_id))));
 RETURN 'true';
 END IF;
 IF op<>'lease' THEN RAISE EXCEPTION 'Invalid delivery operation'; END IF;
 WITH batch AS (SELECT o.id FROM pulse_private.outbox o JOIN public.notifications n ON n.id=o.notice
 WHERE o.due<=now() AND o.tries<4 AND NOT n.read AND NOT n.archived AND NOT pulse_private.quiet(n.user_id)
 AND NOT EXISTS(SELECT FROM pulse_private.settings s WHERE s.uid=n.user_id AND n.category=ANY(s.muted))
 AND (n.campaign IS NULL OR EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=n.campaign AND pulse_private.allowed(a,n.user_id)))
 ORDER BY o.due LIMIT 100 FOR UPDATE OF o SKIP LOCKED),
 leased AS (UPDATE pulse_private.outbox o SET tries=tries+1,due=now()+interval '10 minutes' FROM batch WHERE o.id=batch.id RETURNING o.*)
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',l.id,'endpoint',d.endpoint,'keys',d.keys,'category',n.category)),'[]') INTO result
 FROM leased l JOIN pulse_private.devices d ON d.endpoint=l.endpoint JOIN public.notifications n ON n.id=l.notice AND n.user_id=d.uid;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.pulse_delivery(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.pulse_delivery(text,jsonb) TO service_role;
