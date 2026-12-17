-- Keep all four original guilds, their keys, season scores and earned inventory.
ALTER TABLE public.factions
 ADD COLUMN guild_tag text,
 ADD COLUMN admission text NOT NULL DEFAULT 'open' CHECK(admission IN ('open','request','invite')),
 ADD COLUMN guild_xp bigint NOT NULL DEFAULT 0 CHECK(guild_xp>=0),
 ADD COLUMN banner text NOT NULL DEFAULT 'stars',
 ADD COLUMN official boolean NOT NULL DEFAULT true;
UPDATE public.factions f SET guild_tag=CASE slug WHEN 'ordem-da-chama' THEN 'FIRE'
 WHEN 'ordem-lunar' THEN 'LUNA' WHEN 'guardioes-do-portal' THEN 'PORT' WHEN 'corvos-eternos' THEN 'CORV'
 ELSE 'G'||lpad(f.sort_order::text,4,'0') END,
 guild_xp=coalesce((SELECT sum(u.contribution_points) FROM public.user_factions u WHERE u.faction_slug=f.slug),0);
ALTER TABLE public.factions ALTER COLUMN guild_tag SET NOT NULL,
 ADD CONSTRAINT guild_tag_format CHECK (guild_tag ~ '^[A-Z0-9]{2,5}$'), ADD UNIQUE(guild_tag);
CREATE UNIQUE INDEX guild_names ON public.factions(lower(btrim(name)));
ALTER TABLE public.user_factions ADD COLUMN guild_role text NOT NULL DEFAULT 'member'
 CHECK (guild_role IN ('founder','deputy','officer','veteran','member'));
CREATE UNIQUE INDEX guild_founder ON public.user_factions(faction_slug) WHERE guild_role='founder';
UPDATE public.faction_missions SET description=replace(replace(description,'sua facção','sua guilda'),'sua ordem','sua guilda')
 WHERE description LIKE '%sua facção%' OR description LIKE '%sua ordem%';

CREATE TABLE public.guild_halls(
 slug text PRIMARY KEY REFERENCES public.factions(slug),
 notice text NOT NULL DEFAULT '', treasury integer NOT NULL DEFAULT 0 CHECK(treasury>=0),
 unlocks text[] NOT NULL DEFAULT '{}', creator uuid REFERENCES auth.users ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.guild_halls(slug) SELECT slug FROM public.factions;
-- Account deletion must not strand the remaining members without a leader.
CREATE FUNCTION public.guild_succession() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 UPDATE public.user_factions SET guild_role='founder' WHERE user_id=(
   SELECT user_id FROM public.user_factions WHERE faction_slug=OLD.faction_slug
   ORDER BY CASE guild_role WHEN 'deputy' THEN 1 WHEN 'officer' THEN 2 WHEN 'veteran' THEN 3 ELSE 4 END,
   contribution_points DESC,joined_at,user_id LIMIT 1 FOR UPDATE);
 IF NOT FOUND THEN UPDATE public.factions SET active=false WHERE slug=OLD.faction_slug AND NOT official; END IF;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.guild_succession() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guild_succession AFTER DELETE ON public.user_factions FOR EACH ROW
 WHEN(OLD.guild_role='founder') EXECUTE FUNCTION public.guild_succession();
CREATE INDEX guild_creator ON public.guild_halls(creator,created_at);
CREATE TABLE public.guild_access(
 slug text REFERENCES public.factions(slug), person uuid REFERENCES auth.users ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('request','invite','blocked')), sent_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(slug,person)
);
CREATE INDEX guild_inbox ON public.guild_access(person);
CREATE TABLE public.guild_feed(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL REFERENCES public.factions(slug),
 author uuid REFERENCES auth.users ON DELETE SET NULL, body text NOT NULL, activity boolean NOT NULL,
 sent_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX guild_feed_recent ON public.guild_feed(slug,sent_at DESC);
CREATE TABLE public.guild_weeks(
 week date, slug text REFERENCES public.factions(slug), person uuid REFERENCES auth.users ON DELETE CASCADE,
 score int NOT NULL, PRIMARY KEY(week,slug,person)
);
CREATE INDEX guild_person_week ON public.guild_weeks(person,week);
CREATE TABLE public.guild_archive(
 person uuid REFERENCES auth.users ON DELETE CASCADE, slug text REFERENCES public.factions(slug),
 score integer NOT NULL, season uuid, seasonal integer, chapters integer,
 PRIMARY KEY(person,slug)
);
ALTER TABLE public.guild_halls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_archive ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.guild_halls,public.guild_access,public.guild_feed,public.guild_weeks,public.guild_archive FROM PUBLIC,anon,authenticated;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON public.factions,public.user_factions FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.guild_limit(xp bigint) RETURNS int LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT CASE WHEN xp>=24500 THEN 100 WHEN xp>=14500 THEN 65 WHEN xp>=9500 THEN 50
 WHEN xp>=4500 THEN 35 WHEN xp>=2000 THEN 25 ELSE 15 END
$$;
REVOKE ALL ON FUNCTION public.guild_limit(bigint) FROM PUBLIC,anon,authenticated;
-- Only the existing trusted chapter and mission triggers can increase contribution.
CREATE FUNCTION public.guild_credit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE w date:=date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date;
 delta int:=NEW.contribution_points-OLD.contribution_points; points int; before_score int; balance int;
BEGIN
 IF delta<=0 THEN RETURN NEW; END IF;
 UPDATE public.factions SET guild_xp=guild_xp+delta WHERE slug=NEW.faction_slug;
 SELECT least(delta,greatest(0,1000-coalesce(sum(score),0))) INTO points FROM public.guild_weeks WHERE week=w AND person=NEW.user_id;
 IF points=0 THEN RETURN NEW; END IF;
 SELECT coalesce(sum(score),0) INTO before_score FROM public.guild_weeks WHERE week=w AND slug=NEW.faction_slug;
 INSERT INTO public.guild_weeks VALUES(w,NEW.faction_slug,NEW.user_id,points)
 ON CONFLICT(week,slug,person) DO UPDATE SET score=public.guild_weeks.score+excluded.score;
 balance:=(before_score+points)/100-before_score/100;
 IF before_score<1500 AND before_score+points>=1500 THEN
   balance:=balance+15;
   INSERT INTO public.guild_feed(slug,body,activity) VALUES(NEW.faction_slug,'Leviatã derrotado! O tesouro recebeu 15 cristais extras.',true);
 END IF;
 IF balance>0 THEN UPDATE public.guild_halls SET treasury=treasury+balance WHERE slug=NEW.faction_slug; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guild_credit() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guild_credit AFTER UPDATE OF contribution_points ON public.user_factions FOR EACH ROW EXECUTE FUNCTION public.guild_credit();

-- Preserve per-guild records when switching. Never move another guild's points.
CREATE FUNCTION public.guild_restore() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE prior public.guild_archive%ROWTYPE;
BEGIN
 SELECT * INTO prior FROM public.guild_archive WHERE person=NEW.user_id AND slug=NEW.faction_slug;
 NEW.contribution_points:=coalesce(prior.score,0);
 UPDATE public.faction_season_members m SET faction_slug=NEW.faction_slug,
   contribution_points=CASE WHEN prior.season=m.season_id THEN prior.seasonal ELSE 0 END,
   chapters_read=CASE WHEN prior.season=m.season_id THEN prior.chapters ELSE 0 END,
   joined_at=now(), last_activity_at=NULL
 FROM public.faction_seasons s WHERE s.id=m.season_id AND m.user_id=NEW.user_id
   AND s.status='active' AND s.start_at<=now() AND s.end_at>now() AND m.faction_slug<>NEW.faction_slug;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guild_restore() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guild_restore BEFORE INSERT ON public.user_factions FOR EACH ROW EXECUTE FUNCTION public.guild_restore();
--> statement-breakpoint
-- Existing clients cannot bypass admission, limits or bans via the original RPC.
ALTER FUNCTION public.choose_faction(text) RENAME TO guild_enroll_internal;
REVOKE ALL ON FUNCTION public.guild_enroll_internal(text) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.choose_faction(p_faction_slug text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); f public.factions%ROWTYPE; access_kind text; current_slug text;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,65));
 SELECT * INTO f FROM public.factions WHERE slug=p_faction_slug AND active FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 SELECT faction_slug INTO current_slug FROM public.user_factions WHERE user_id=uid;
 IF FOUND THEN RETURN current_slug=f.slug; END IF;
 SELECT kind INTO access_kind FROM public.guild_access WHERE slug=f.slug AND person=uid;
 IF access_kind='blocked' OR (f.admission<>'open' AND access_kind IS DISTINCT FROM 'invite') THEN
   RAISE EXCEPTION 'É necessário um convite válido.';
 END IF;
 IF NOT f.official AND (SELECT count(*) FROM public.user_factions WHERE faction_slug=f.slug)>=public.guild_limit(f.guild_xp) THEN
   RAISE EXCEPTION 'A guilda está lotada.';
 END IF;
 IF NOT public.guild_enroll_internal(f.slug) THEN RETURN false; END IF;
 DELETE FROM public.guild_access WHERE person=uid AND kind<>'blocked';
 INSERT INTO public.guild_feed(slug,author,body,activity) VALUES(f.slug,uid,'entrou na guilda',true);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.choose_faction(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.choose_faction(text) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.guild_action(p_action text,p_slug text,p_data jsonb DEFAULT '{}')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); f public.factions%ROWTYPE; me text; member_role text; target uuid; label text;
 tag text:=upper(btrim(p_data->>'tag')); title text:=btrim(p_data->>'name'); mode text:=p_data->>'mode';
 msg text:=btrim(coalesce(p_data->>'text','')); item text:=p_data->>'banner'; cost int;
 emblem_key text:=p_data->>'emblem'; color text:=p_data->>'color'; note text; staff boolean; lead boolean;
 banned boolean; moderator boolean; who text; old_score int;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,65));
 SELECT username INTO STRICT who FROM public.profiles WHERE id=uid;
 banned:=EXISTS(SELECT 1 FROM public.comment_bans WHERE user_id=uid);
 moderator:=coalesce(public.has_role(uid,'admin'::public.app_role),false);
 IF banned AND p_action IN ('create','edit','chat','notice','invite','request') THEN RAISE EXCEPTION 'Publicação suspensa.'; END IF;
 IF p_action IN ('create','edit') AND
  (coalesce(color,'') NOT IN ('#FBBF24','#C4B5FD','#67E8F9','#FB7185','#6EE7B7','#93C5FD')
   OR coalesce(emblem_key,'') NOT IN ('flame','moon','portal','raven') OR coalesce(mode,'') NOT IN ('open','request','invite')
   OR length(msg) NOT BETWEEN 3 AND 280 OR length(coalesce(p_data->>'rules',''))>600) THEN RAISE EXCEPTION 'Confira os dados da guilda.'; END IF;
 IF p_action='create' THEN
   IF EXISTS(SELECT 1 FROM public.user_factions WHERE user_id=uid) THEN RAISE EXCEPTION 'Saia da guilda atual antes de fundar outra.'; END IF;
   IF coalesce(tag,'') !~ '^[A-Z0-9]{2,5}$' OR coalesce(title,'') !~ '^[[:alnum:]À-ÿ][[:alnum:]À-ÿ ._-]{2,31}$'
      OR tag IN ('ADMIN','STAFF','MOD','OWNER') THEN RAISE EXCEPTION 'Confira nome e sigla. Siglas da equipe são reservadas.'; END IF;
   IF EXISTS(SELECT 1 FROM public.guild_halls WHERE creator=uid AND created_at>now()-interval '24 hours') THEN RAISE EXCEPTION 'Você já fundou uma guilda nas últimas 24 horas.'; END IF;
   PERFORM pg_advisory_xact_lock(650065);
   p_slug:='guild-'||lower(tag);
   BEGIN
     INSERT INTO public.factions(slug,name,short_name,founder,founder_title,motto,description,lore,virtues,
         emblem,accent_color,gradient_class,sort_order,guild_tag,admission,official)
     SELECT p_slug,title,tag,who,'Fundador da guilda','['||tag||'] · '||title,msg,
       coalesce(nullif(btrim(p_data->>'rules'),''),'Respeite os demais leitores.'),ARRAY[]::text[],
       emblem_key,color,'',coalesce(max(sort_order),0)+1,tag,mode,false FROM public.factions;
   EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'Este nome ou sigla já está em uso.'; END;
   INSERT INTO public.guild_halls(slug,creator) VALUES(p_slug,uid);
   INSERT INTO public.guild_access(slug,person,kind) VALUES(p_slug,uid,'invite');
   IF NOT public.choose_faction(p_slug) THEN RAISE EXCEPTION 'Não foi possível fundar a guilda.'; END IF;
   UPDATE public.user_factions SET guild_role='founder' WHERE user_id=uid;
   RETURN 'Guilda fundada!';
 END IF;
 SELECT * INTO STRICT f FROM public.factions WHERE slug=p_slug AND active FOR UPDATE;
 SELECT guild_role INTO me FROM public.user_factions WHERE user_id=uid AND faction_slug=p_slug;
 IF p_action='decline' THEN
   DELETE FROM public.guild_access WHERE slug=p_slug AND person=uid AND kind<>'blocked';
   RETURN 'Entrada cancelada.';
 END IF;
 IF p_action='request' AND f.admission='request' AND NOT EXISTS(SELECT 1 FROM public.user_factions WHERE user_id=uid) THEN
   INSERT INTO public.guild_access(slug,person,kind) VALUES(p_slug,uid,'request') ON CONFLICT DO NOTHING;
   IF NOT FOUND THEN RAISE EXCEPTION 'Pedido indisponível ou já enviado.'; END IF;
   RETURN 'Pedido enviado. Após a aprovação, aceite o convite.';
 END IF;
 IF me IS NULL THEN RAISE EXCEPTION 'Apenas integrantes da guilda.'; END IF;
 lead:=me IN ('founder','deputy') OR (moderator AND f.official); staff:=lead OR me='officer';
 IF p_action IN ('invite','approve','reject','kick','rank','transfer','unblock') AND staff THEN
   SELECT id,username INTO STRICT target,label FROM public.profiles WHERE lower(username)=lower(btrim(p_data->>'username'));
   IF target=uid THEN RAISE EXCEPTION 'Escolha outro leitor.'; END IF;
   SELECT guild_role INTO member_role FROM public.user_factions WHERE user_id=target AND faction_slug=p_slug;
 END IF;
 IF p_action='chat' THEN
   IF length(msg) NOT BETWEEN 1 AND 500 OR EXISTS(SELECT 1 FROM public.guild_feed WHERE slug=p_slug AND author=uid AND NOT activity AND sent_at>now()-interval '3 seconds')
   THEN RAISE EXCEPTION 'Confira a mensagem e aguarde três segundos.'; END IF;
   INSERT INTO public.guild_feed(slug,author,body,activity) VALUES(p_slug,uid,msg,false);
   RETURN 'Mensagem enviada.';
 ELSIF p_action='remove' THEN
   DELETE FROM public.guild_feed WHERE slug=p_slug AND id=(p_data->>'id')::uuid AND NOT activity AND (staff OR moderator OR author=uid);
   IF NOT FOUND THEN RAISE EXCEPTION 'Mensagem indisponível.'; END IF;
   RETURN 'Mensagem removida.';
 ELSIF p_action='notice' AND staff AND length(msg)<=350 THEN
   UPDATE public.guild_halls SET notice=msg WHERE slug=p_slug;
   note:='atualizou o mural';
 ELSIF p_action='edit' AND lead AND NOT f.official THEN
   UPDATE public.factions SET description=msg,lore=coalesce(nullif(btrim(p_data->>'rules'),''),'Respeite os demais leitores.'),
     emblem=emblem_key,accent_color=color,admission=mode WHERE slug=p_slug;
   note:='atualizou a guilda';
 ELSIF p_action IN ('approve','invite') AND staff THEN
   IF EXISTS(SELECT 1 FROM public.user_factions WHERE user_id=target) THEN RAISE EXCEPTION 'O leitor já pertence a uma guilda.'; END IF;
   IF p_action='approve' THEN
     UPDATE public.guild_access SET kind='invite',sent_at=now() WHERE slug=p_slug AND person=target AND kind='request';
   ELSE
     INSERT INTO public.guild_access(slug,person,kind) VALUES(p_slug,target,'invite') ON CONFLICT DO NOTHING;
   END IF;
   IF NOT FOUND THEN RAISE EXCEPTION 'Convite indisponível ou já enviado.'; END IF;
   RETURN 'Convite enviado.';
 ELSIF staff AND (p_action='reject' OR (p_action='unblock' AND lead)) THEN
   DELETE FROM public.guild_access WHERE slug=p_slug AND person=target AND
    ((p_action='reject' AND kind<>'blocked') OR (p_action='unblock' AND kind='blocked'));
   IF NOT FOUND THEN RAISE EXCEPTION 'Pedido indisponível.'; END IF;
   RETURN 'Lista atualizada.';
 ELSIF p_action='rank' AND NOT f.official AND (me='founder' OR (me='deputy' AND member_role<>'deputy')) AND member_role<>'founder'
    AND (p_data->>'role' IN ('member','veteran','officer') OR (me='founder' AND p_data->>'role'='deputy')) THEN
   UPDATE public.user_factions SET guild_role=p_data->>'role' WHERE user_id=target AND faction_slug=p_slug;
   note:='alterou o cargo de @'||label;
 ELSIF p_action='transfer' AND me='founder' AND member_role IS NOT NULL THEN
   UPDATE public.user_factions SET guild_role='deputy' WHERE user_id=uid;
   UPDATE public.user_factions SET guild_role='founder' WHERE user_id=target AND faction_slug=p_slug;
   note:='transferiu a liderança para @'||label;
 ELSIF p_action='leave' OR (p_action='kick' AND staff AND member_role<>'founder' AND
    (me='founder' OR (me='deputy' AND member_role<>'deputy') OR member_role IN ('member','veteran'))) THEN
   IF p_action='leave' THEN
     IF me='founder' AND EXISTS(SELECT 1 FROM public.user_factions WHERE faction_slug=p_slug AND user_id<>uid) THEN
       RAISE EXCEPTION 'Transfira a liderança antes de sair.';
     END IF;
     target:=uid; note:='saiu da guilda';
   ELSE
     INSERT INTO public.guild_access(slug,person,kind) VALUES(p_slug,target,'blocked')
       ON CONFLICT(slug,person) DO UPDATE SET kind='blocked';
     note:='removeu @'||label;
   END IF;
   DELETE FROM public.user_factions WHERE user_id=target AND faction_slug=p_slug RETURNING contribution_points INTO STRICT old_score;
   INSERT INTO public.guild_archive(person,slug,score,season,seasonal,chapters)
    SELECT target,p_slug,old_score,s.id,coalesce(m.contribution_points,0),coalesce(m.chapters_read,0)
    FROM (SELECT 1) t LEFT JOIN public.faction_seasons s ON s.status='active'
    LEFT JOIN public.faction_season_members m ON m.user_id=target AND m.season_id=s.id AND m.faction_slug=p_slug
    ON CONFLICT(person,slug) DO UPDATE SET score=excluded.score,season=excluded.season,seasonal=excluded.seasonal,chapters=excluded.chapters;
 ELSIF p_action='banner' AND lead AND item IN ('stars','dawn','tide','eclipse','inferno') THEN
   IF item<>'stars' AND f.guild_xp<2000 THEN RAISE EXCEPTION 'Disponível no nível 5.'; END IF;
   cost:=CASE item WHEN 'eclipse' THEN 30 WHEN 'inferno' THEN 50 ELSE 0 END;
   UPDATE public.guild_halls SET treasury=treasury-cost,unlocks=array_append(unlocks,item)
    WHERE slug=p_slug AND NOT item=ANY(unlocks) AND treasury>=cost;
   IF NOT EXISTS(SELECT 1 FROM public.guild_halls WHERE slug=p_slug AND item=ANY(unlocks)) THEN RAISE EXCEPTION 'Cristais insuficientes.'; END IF;
   UPDATE public.factions SET banner=item WHERE slug=p_slug;
   note:='equipou um estandarte';
 ELSE RAISE EXCEPTION 'Ação sem permissão ou dados inválidos.';
 END IF;
 INSERT INTO public.guild_feed(slug,author,body,activity) VALUES(p_slug,uid,note,true);
 RETURN 'Guilda atualizada.';
EXCEPTION WHEN no_data_found THEN RAISE EXCEPTION 'Guilda ou leitor não encontrado.';
END $$;
REVOKE ALL ON FUNCTION public.guild_action(text,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_action(text,text,jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.guild_center() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); g text; r text; staff boolean; w date:=date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 SELECT faction_slug,guild_role INTO g,r FROM public.user_factions WHERE user_id=uid;
 IF g IS NULL THEN
   RETURN jsonb_build_object('inbox',coalesce((SELECT jsonb_object_agg(a.slug,a.kind) FROM public.guild_access a
     JOIN public.factions f ON f.slug=a.slug WHERE a.person=uid AND f.active),'{}'));
 END IF;
 staff:=r IN ('founder','deputy','officer') OR (public.has_role(uid,'admin'::public.app_role) AND EXISTS(SELECT 1 FROM public.factions WHERE slug=g AND official));
 RETURN (SELECT jsonb_build_object('slug',g,'role',r,'notice',h.notice,'treasury',h.treasury,'unlocks',h.unlocks,
  'moderator',public.has_role(uid,'admin'::public.app_role),
  'score',coalesce((SELECT sum(score) FROM public.guild_weeks WHERE week=w AND slug=g),0),
  'members',(SELECT jsonb_agg(m) FROM (
    SELECT p.username,u.guild_role AS role,u.contribution_points AS points,u.user_id=uid AS self
    FROM public.user_factions u JOIN public.profiles p ON p.id=u.user_id WHERE u.faction_slug=g
    ORDER BY u.contribution_points DESC,u.joined_at LIMIT 100) m),
  'access',CASE WHEN staff THEN (SELECT jsonb_agg(a) FROM (
    SELECT p.username,x.kind FROM public.guild_access x JOIN public.profiles p ON p.id=x.person
    WHERE x.slug=g ORDER BY x.sent_at DESC LIMIT 100) a) END,
  'feed',(SELECT jsonb_agg(line) FROM (
    SELECT x.id,p.username,x.author=uid AS self,x.body,x.activity,x.sent_at FROM public.guild_feed x
    LEFT JOIN public.profiles p ON p.id=x.author WHERE x.slug=g ORDER BY x.sent_at DESC LIMIT 60) line)
 ) FROM public.guild_halls h WHERE h.slug=g);
END $$;
REVOKE ALL ON FUNCTION public.guild_center() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_center() TO authenticated;

CREATE FUNCTION public.guild_badges(p_users uuid[])
RETURNS TABLE(person uuid, tag text, color text, role_name text, lvl integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT u.user_id,f.guild_tag,f.accent_color,u.guild_role,least(50,1+f.guild_xp/500)::integer
 FROM public.user_factions u JOIN public.factions f ON f.slug=u.faction_slug
 WHERE auth.uid() IS NOT NULL AND f.active AND u.user_id=ANY(p_users[1:200])
$$;
REVOKE ALL ON FUNCTION public.guild_badges(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_badges(uuid[]) TO authenticated;

-- Pair Monday's contenders using only completed weeks. New teams qualify by reading.
CREATE FUNCTION public.guild_war()
RETURNS TABLE(slug text, name text, score bigint, previous bigint, opponent text, territory integer, last_opponent text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH calendar AS (SELECT date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date AS w),
 totals AS (
 SELECT f.slug,f.name,coalesce(sum(t.score) FILTER(WHERE t.week=c.w),0) AS score,
  coalesce(sum(t.score) FILTER(WHERE t.week=c.w-7),0) AS previous,coalesce(sum(t.score) FILTER(WHERE t.week=c.w-14),0) AS earlier
 FROM public.factions f CROSS JOIN calendar c LEFT JOIN public.guild_weeks t ON t.slug=f.slug AND t.week IN(c.w,c.w-7,c.w-14)
 WHERE f.active AND auth.uid() IS NOT NULL GROUP BY f.slug,f.name
 ), seeded AS (
 SELECT t.*,row_number() OVER(ORDER BY t.previous DESC,t.slug) AS pos,row_number() OVER(ORDER BY t.earlier DESC,t.slug) AS old_pos FROM totals t
 )
 SELECT a.slug,a.name,a.score,a.previous,b.slug,CASE WHEN a.previous>0 AND a.pos<=3 THEN a.pos::int END,d.slug
 FROM seeded a LEFT JOIN seeded b ON b.pos=a.pos+CASE WHEN a.pos%2=1 THEN 1 ELSE -1 END
  AND a.previous>0 AND b.previous>0
 LEFT JOIN seeded d ON d.old_pos=a.old_pos+CASE WHEN a.old_pos%2=1 THEN 1 ELSE -1 END
  AND a.earlier>0 AND d.earlier>0 ORDER BY a.score DESC,a.previous DESC,a.slug
$$;
REVOKE ALL ON FUNCTION public.guild_war() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_war() TO authenticated;
--> statement-breakpoint
-- Materialize only earned pieces, before the existing AFTER trigger grants inventory.
CREATE FUNCTION public.guild_season_art() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,required_level,
   required_plan,active,coin_price,availability,sort,in_shop,sold,effect,frame_category,featured,released_at,
   after_event,exclusive_tag,keep_after_plan)
 SELECT 'faction-'||f.slug||'-'||k.suffix,k.prefix||f.name,'Guerra de guildas · '||f.name,
   c.kind,c.rarity,CASE c.kind WHEN 'frame' THEN f.accent_color WHEN 'title' THEN 'Campeão · '||f.name ELSE '✦ '||f.guild_tag END,
   c.animation,1,'free',true,NULL,'exclusive',c.sort,false,0,c.effect,c.frame_category,false,now(),'keep','achievement',true
 FROM public.factions f CROSS JOIN (VALUES ('sigil','Estandarte · '),('champion-title','Campeão · '),('champion-frame','Moldura · ')) k(suffix,prefix)
 JOIN public.cosmetics c ON c.slug='faction-ordem-lunar-'||k.suffix
 WHERE NOT f.official AND (k.suffix='sigil' OR f.slug=NEW.winner_slug)
 AND EXISTS(SELECT 1 FROM public.faction_season_members m WHERE m.season_id=NEW.id AND m.faction_slug=f.slug
   AND (m.chapters_read>0 OR m.contribution_points>0))
 ON CONFLICT(slug) DO NOTHING;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guild_season_art() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guild_season_art BEFORE UPDATE OF status ON public.faction_seasons FOR EACH ROW
 WHEN (NEW.status='completed' AND OLD.status IS DISTINCT FROM NEW.status) EXECUTE FUNCTION public.guild_season_art();
