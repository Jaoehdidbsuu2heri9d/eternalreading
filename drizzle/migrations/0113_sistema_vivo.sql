-- V4 is additive. V3 owns the validated total, choices, powers and chapter gate.
CREATE TABLE divinity.paths (
 uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
 steps int NOT NULL DEFAULT 0, lineage text, alignment text NOT NULL DEFAULT 'Neutro',
 studies jsonb NOT NULL DEFAULT '{}', domain text NOT NULL DEFAULT 'Observatório',
 visitors boolean NOT NULL DEFAULT false, exhibit uuid,
 fate text NOT NULL, goal int NOT NULL, fulfilled boolean NOT NULL DEFAULT false,
 mission text, objective text, last_chapter uuid, deadline date, progress int NOT NULL DEFAULT 0, contracts int NOT NULL DEFAULT 0,
 foe int NOT NULL DEFAULT 0, health int NOT NULL DEFAULT 0, slain int NOT NULL DEFAULT 0,
 voice text, reply text, revisit int, encounters int NOT NULL DEFAULT 0,
 eclipse boolean NOT NULL DEFAULT false, moon_day date, moon_reads int NOT NULL DEFAULT 0, victories int NOT NULL DEFAULT 0,
 journal text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE divinity.crowns (
 name text PRIMARY KEY, holder uuid REFERENCES auth.users ON DELETE SET NULL,
 until_day date
);
INSERT INTO divinity.crowns(name) VALUES ('Tempo'),('Espaço'),('Morte'),('Criação'),('Vazio');
CREATE UNIQUE INDEX one_crown_each ON divinity.crowns(holder);
CREATE TABLE divinity.headlines (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, owner uuid REFERENCES auth.users ON DELETE CASCADE,
 feat text NOT NULL, moment timestamptz DEFAULT now(), UNIQUE(owner,feat)
);
CREATE TABLE divinity.relics (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 label text NOT NULL, offer uuid UNIQUE, listed date, acquired date NOT NULL DEFAULT divinity.today()
);
CREATE INDEX relic_owner ON divinity.relics(owner,acquired DESC);
CREATE INDEX relic_market ON divinity.relics(listed DESC) WHERE offer IS NOT NULL;
CREATE TABLE divinity.ballots (
 week date, voter uuid REFERENCES auth.users ON DELETE CASCADE,
 vote text NOT NULL CHECK(vote IN ('Aurora','Umbra')), PRIMARY KEY(week,voter)
);
CREATE TABLE divinity.rivals (
 player uuid REFERENCES auth.users ON DELETE CASCADE, week date,
 opponent uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE, pending boolean NOT NULL,
 score int NOT NULL DEFAULT 0, settled boolean NOT NULL DEFAULT false,
 PRIMARY KEY(player,week), CHECK(player<>opponent)
);
CREATE INDEX rival_invites ON divinity.rivals(opponent,week);
DO $$ DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['paths','crowns','headlines','relics','ballots','rivals'] LOOP
  EXECUTE format('ALTER TABLE divinity.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON divinity.%I FROM PUBLIC,anon,authenticated',t);
 END LOOP;
END $$;
--> statement-breakpoint
CREATE FUNCTION divinity.eclipse_active() RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT extract(isodow FROM divinity.today())=7
$$;
CREATE FUNCTION divinity.edict() RETURNS text LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT coalesce((SELECT vote FROM divinity.ballots WHERE week=divinity.week()-7
 GROUP BY vote ORDER BY count(*) DESC,vote LIMIT 1),'Aurora')
$$;
CREATE FUNCTION divinity.ensure_path(u uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT EXISTS(SELECT FROM divinity.paths WHERE uid=u) THEN
   INSERT INTO divinity.paths(uid,fate,goal)
   SELECT u,(ARRAY['Oráculo das Cinzas','Guardião do Limiar','Herdeiro das Marés'])[1+floor(random()*3)::int],
     total+12 FROM divinity.souls WHERE uid=u ON CONFLICT DO NOTHING;
 END IF;
END $$;
CREATE FUNCTION divinity.strength(p divinity.paths) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT (p.lineage IS NOT NULL)::int + (p.fulfilled)::int*2 + coalesce((p.reply='permitir')::int,0)
 + (p.eclipse AND divinity.eclipse_active())::int*3
 + least(3,p.contracts) + least(3,(SELECT count(*)::int FROM jsonb_each_text(p.studies) j WHERE j.value::int>=10))
 + CASE WHEN EXISTS(SELECT FROM divinity.crowns WHERE holder=p.uid AND until_day>divinity.today()) THEN 3 ELSE 0 END
$$;
-- The original roll still applies equipped techniques, V3, guards and guilds.
ALTER FUNCTION divinity.power(divinity.souls) RENAME TO power_v3;
CREATE FUNCTION divinity.power(s divinity.souls) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT divinity.power_v3(s)+coalesce((SELECT divinity.strength(p) FROM divinity.paths p WHERE p.uid=s.uid),0)
$$;
--> statement-breakpoint
CREATE FUNCTION divinity.walk(u uuid,w uuid,chapter uuid,attack jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE p divinity.paths; s divinity.souls; d date:=divinity.today(); eclipse boolean:=divinity.eclipse_active();
 notes text[]:='{}'; genre text; n int; schools text[]:='{}'; rewards text[]:='{}'; bonus_xp int:=0; hit int; feat text; reward text; ruler text; crown text;
BEGIN
 SELECT * INTO STRICT s FROM divinity.souls WHERE uid=u;
 PERFORM divinity.ensure_path(u);
 SELECT * INTO STRICT p FROM divinity.paths WHERE uid=u FOR UPDATE;
 p.steps:=p.steps+1;
 SELECT name INTO crown FROM divinity.crowns WHERE holder=u AND until_day>d;
 UPDATE divinity.rivals SET score=score+1 WHERE player=u AND week=divinity.week() AND NOT pending;
 FOR genre IN SELECT DISTINCT CASE
   WHEN lower(g.name) LIKE '%romance%' THEN 'Encantamento'
   WHEN lower(g.name) ~ 'murim|marciais' THEN 'Energia interna'
   WHEN lower(g.name) LIKE '%fantas%' THEN 'Mana'
   WHEN lower(g.name) ~ 'terror|horror' THEN 'Sanidade'
   WHEN lower(g.name) ~ 'ação|acao|action' THEN 'Força'
   WHEN lower(g.name) LIKE '%regress%' THEN 'Manipulação temporal'
   ELSE 'Percepção' END
   FROM public.manga_genres m JOIN public.genres g ON g.id=m.genre_id WHERE m.manga_id=w
 LOOP
   schools:=array_append(schools,genre);
   n:=coalesce((p.studies->>genre)::int,0)+1;
   p.studies:=p.studies||jsonb_build_object(genre,n);
   IF n=10 THEN notes:=array_append(notes,genre||' despertou em você.'); END IF;
 END LOOP;
 IF p.steps=1 THEN notes:=array_append(notes,'Ouço seus passos. Deixei uma profecia para você.'); END IF;
 IF p.lineage IS NULL AND s.total>=5 AND (random()<0.25 OR p.steps>=12) THEN
   p.lineage:=(ARRAY['Humano primordial','Dragão ancestral','Demônio superior','Serafim caído','Vampiro verdadeiro','Entidade desconhecida'])[1+floor(random()*6)::int];
   notes:=array_append(notes,'O sangue respondeu. Sua linhagem é '||p.lineage||'.');
 END IF;
 IF p.mission IS NOT NULL AND d>=p.deadline THEN
   notes:=array_append(notes,'O contrato expirou. A constelação recolheu o selo.');
   p.mission:=NULL; p.progress:=0;
 END IF;
 IF p.mission IS NULL AND p.steps%7=1 THEN
   -- Offer a contextual objective only when it is actually playable.
   p.objective:=NULL; p.last_chapter:=NULL;
   IF attack->>'skill' IS NOT NULL AND (attack->>'hp')::int>0 AND p.steps%2=0 THEN
     p.mission:='Tigre de Cobalto'; p.objective:=attack->>'skill';
   ELSE
    SELECT final.id,m.title INTO p.last_chapter,p.objective
     FROM public.library_entries l JOIN public.manga m ON m.id=l.manga_id
     CROSS JOIN LATERAL (SELECT c.id FROM public.chapters c WHERE c.manga_id=m.id
       AND c.status='published' AND c.deleted_at IS NULL AND c.published_at<=now()
       ORDER BY c.number DESC,c.id LIMIT 1) final
     WHERE l.user_id=u AND l.reading_status IN ('paused','dropped') AND m.status='completed'
       AND m.published AND m.deleted_at IS NULL
       AND NOT EXISTS(SELECT FROM public.chapter_reads WHERE user_id=u AND chapter_id=final.id)
     ORDER BY l.updated_at DESC LIMIT 1;
    IF p.last_chapter IS NOT NULL AND p.steps%2=1 THEN p.mission:='Baleia de Ossos';
    ELSE
     p.last_chapter:=NULL; p.objective:=NULL;
     p.mission:=(ARRAY['Falcão de Âmbar','Lobo Errante','Lebre de Vidro','Corvo sem Sombra','Serpente do Meridiano'])[1+floor(random()*5)::int];
    END IF;
   END IF;
   p.deadline:=d+CASE WHEN crown='Tempo' THEN 9 ELSE 7 END; p.progress:=0;
   notes:=array_append(notes,p.mission||' ofereceu um contrato de '||(p.deadline-d)||' dias.');
 ELSIF p.mission IS NOT NULL THEN
   IF p.mission='Falcão de Âmbar'
    OR (p.mission='Tigre de Cobalto' AND attack->>'skill'=p.objective AND (attack->>'hp')::int=0)
    OR (p.mission='Baleia de Ossos' AND chapter=p.last_chapter)
    OR (p.mission='Lobo Errante' AND schools && ARRAY['Força','Energia interna','Sanidade'])
    OR (p.mission='Lebre de Vidro' AND schools && ARRAY['Encantamento','Mana','Manipulação temporal'])
    OR (p.mission='Corvo sem Sombra' AND 'Sanidade'=ANY(schools))
    OR (p.mission='Serpente do Meridiano' AND w IS NOT NULL AND
        NOT EXISTS(SELECT FROM public.chapter_reads WHERE user_id=u AND manga_id=w OFFSET 1))
   THEN p.progress:=p.progress+CASE WHEN crown='Espaço' THEN 2 ELSE 1 END; END IF;
   IF p.progress>=(CASE p.mission WHEN 'Tigre de Cobalto' THEN 1 WHEN 'Baleia de Ossos' THEN 1 WHEN 'Falcão de Âmbar' THEN 10 WHEN 'Corvo sem Sombra' THEN 30 ELSE 5 END) THEN
     p.contracts:=p.contracts+1; bonus_xp:=bonus_xp+50; rewards:=array_append(rewards,'Selo de '||p.mission);
     notes:=array_append(notes,'Contrato cumprido. '||p.mission||' reconheceu seu feito.');
     p.mission:=NULL; p.progress:=0;
   END IF;
 END IF;
 IF p.steps%6=0 THEN
   bonus_xp:=bonus_xp+CASE WHEN crown='Criação' THEN 20 ELSE 10 END;
   notes:=array_append(notes,CASE WHEN p.progress>0 THEN 'O Falcão de Âmbar admira sua disciplina.'
    WHEN p.reply='resistir' THEN 'O Corvo sem Sombra aplaude sua resistência.'
    WHEN p.slain>0 THEN 'O Lobo Errante fareja o sangue de sua última caça.'
    ELSE 'A Lebre de Vidro acompanha sua jornada.' END);
 END IF;
 IF p.health=0 AND p.steps>=3 AND (p.foe=0 OR p.steps%5=0) THEN
   p.foe:=p.foe+1; p.health:=30+10*p.foe;
   notes:=array_append(notes,'Seu reflexo atravessou o espelho. Uma caçada pessoal começou.');
 ELSIF p.health>0 THEN
   hit:=10+least(10,divinity.power(s))+CASE WHEN p.alignment IN ('Vilão','Anti-herói') THEN 3 ELSE 0 END;
   hit:=least(hit+CASE WHEN crown='Morte' THEN 5 WHEN crown='Vazio' AND p.health<=(30+10*p.foe)/4 THEN p.health ELSE 0 END,p.health);
   p.health:=p.health-hit;
   IF p.health=0 THEN
     p.slain:=p.slain+1; bonus_xp:=bonus_xp+25;
     rewards:=array_append(rewards,CASE WHEN eclipse THEN 'Garra do dragão lunar' ELSE 'Fragmento do espelho' END);
     notes:=array_append(notes,'O espelho se partiu. Seu reflexo foi derrotado.');
   END IF;
 END IF;
 IF eclipse AND NOT p.eclipse THEN
   p.eclipse:=true; notes:=array_append(notes,'Eclipse · A serpente astral concedeu Corte Lunar. +3 de poder aos domingos.');
 END IF;
 IF eclipse THEN
   p.moon_reads:=CASE WHEN p.moon_day=d THEN p.moon_reads+1 ELSE 1 END;
   p.moon_day:=d;
 END IF;
 IF eclipse AND p.moon_reads%5=0 THEN
   IF divinity.edict()='Aurora' THEN bonus_xp:=bonus_xp+15; ELSE rewards:=array_append(rewards,'Flor da noite eterna'); END IF;
 END IF;
 FOREACH reward IN ARRAY rewards LOOP
   INSERT INTO divinity.relics(owner,label) VALUES(u,reward);
   notes:=array_append(notes,'Relíquia obtida · '||reward);
 END LOOP;
 IF p.voice IS NULL AND p.steps>=4 AND (p.revisit IS NULL OR p.steps>=p.revisit) AND
   (random()<0.15 OR p.steps>=coalesce(p.revisit,4)+6) THEN
   p.voice:=CASE WHEN p.reply='resistir' AND p.encounters>1 THEN 'Nossas vozes já se cruzaram '||p.encounters||' vezes. Que nome devo usar para que me escute?'
     WHEN p.reply='resistir' THEN 'Você achou que eu esqueceria sua recusa? Desta vez, trouxe seu reflexo.'
     WHEN p.reply='permitir' THEN 'Você abriu a porta uma vez. Posso ficar mais um pouco?'
     WHEN EXISTS(SELECT FROM anomaly.events e JOIN anomaly.contributions a ON a.encounter=e.id WHERE e.supreme AND e.hp=0 AND a.uid=u)
       THEN 'Você ouviu minha morte, mas nunca encontrou meu corpo. — Nêmesis'
     WHEN cardinality(s.declined)>0 THEN 'Você já recusou um deus. Vai recusar a mim também?'
     ELSE 'Há uma segunda presença no seu corpo. Posso assumir o controle?' END;
   p.voice:=coalesce((SELECT username||', ' FROM public.profiles WHERE id=u),'')||p.voice;
   notes:=array_append(notes,'Tentativa de possessão · '||p.voice);
 END IF;
 p.alignment:=CASE WHEN p.fulfilled AND p.encounters>=3 THEN 'Transcendente'
   WHEN p.encounters>=2 AND p.reply='permitir' AND s.affinity>0 THEN 'Caótico'
   WHEN p.reply='permitir' THEN 'Vilão' WHEN p.reply='resistir' AND s.affinity<0 THEN 'Anti-herói'
   WHEN p.reply='resistir' OR s.affinity>0 THEN 'Herói' WHEN s.affinity<0 THEN 'Anti-herói' ELSE 'Neutro' END;
 IF NOT p.fulfilled AND s.total>=p.goal AND p.slain>=1 THEN
   p.fulfilled:=true; feat:='cumpriu a profecia de '||p.fate;
   INSERT INTO divinity.headlines(owner,feat) VALUES(u,feat) ON CONFLICT DO NOTHING;
   feat:=NULL;
   notes:=array_append(notes,'Seu verdadeiro nome foi revelado · '||p.fate);
 END IF;
 IF p.fulfilled AND p.steps%5=0 AND (random()<0.20 OR p.steps%30=0) THEN
   SELECT name INTO ruler FROM divinity.crowns WHERE (holder IS NULL OR until_day<=d)
     AND NOT EXISTS(SELECT FROM divinity.crowns WHERE holder=u AND until_day>d)
     ORDER BY random() LIMIT 1 FOR UPDATE SKIP LOCKED;
   IF FOUND THEN
     UPDATE divinity.crowns SET holder=NULL WHERE holder=u;
     UPDATE divinity.crowns SET holder=u,until_day=d+7 WHERE name=ruler;
     feat:='herdou a Autoridade de '||ruler; notes:=array_append(notes,feat);
   END IF;
 END IF;
 IF feat IS NOT NULL THEN
   INSERT INTO divinity.headlines(owner,feat) VALUES(u,feat) ON CONFLICT DO NOTHING;
 END IF;
 IF bonus_xp>0 THEN
   UPDATE public.profiles SET xp=profiles.xp+bonus_xp,level=greatest(level,floor(sqrt((profiles.xp+bonus_xp)/100.0))::int+1) WHERE id=u;
   notes:=array_append(notes,'Patrocínio · +'||bonus_xp||' XP');
 END IF;
 UPDATE divinity.paths SET steps=p.steps,lineage=p.lineage,studies=p.studies,alignment=p.alignment,
   mission=p.mission,objective=p.objective,last_chapter=p.last_chapter,deadline=p.deadline,progress=p.progress,contracts=p.contracts,foe=p.foe,
   health=p.health,slain=p.slain,voice=p.voice,eclipse=p.eclipse,fulfilled=p.fulfilled,
   moon_day=p.moon_day,moon_reads=p.moon_reads,journal=(notes||journal)[1:24] WHERE uid=u;
 RETURN jsonb_build_object('notes',notes,'voice',p.voice,'damage',hit,'hp',p.health);
END $$;
--> statement-breakpoint
-- Preserve the 0105 validation path. Use the server's actual attack and chapter,
-- never client-supplied counters. A V4 failure cannot discard a V3 reward.
CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; w uuid; u uuid:=auth.uid(); signal jsonb;
BEGIN
 result:=divinity.confirm_before_divinity(p_chapter);
 IF result->>'valid'='true' AND result->>'chapter_added'='true' THEN
   BEGIN
    SELECT manga_id INTO w FROM public.chapter_reads WHERE user_id=u AND chapter_id=p_chapter;
    IF FOUND THEN
      signal:=divinity.advance(u,w);
      BEGIN
       signal:=signal||jsonb_build_object('living',divinity.walk(u,w,p_chapter,result->'anomaly_hit'));
      EXCEPTION WHEN OTHERS THEN RAISE WARNING 'V4 deferred (%)',SQLSTATE;
      END;
      result:=result||jsonb_build_object('divinity',signal);
    END IF;
   EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Divinity deferred (%)',SQLSTATE;
   END;
 END IF;
 RETURN result;
END $$;
--> statement-breakpoint
-- Piggyback public announcements on the existing authenticated status poll.
ALTER FUNCTION public.eternal_anomaly(int) RENAME TO status_v3;
ALTER FUNCTION public.status_v3(int) SET SCHEMA divinity;
REVOKE ALL ON FUNCTION divinity.status_v3(int) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.eternal_anomaly(p_claim int DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 result:=divinity.status_v3(p_claim);
 RETURN result||jsonb_build_object('eclipse',divinity.eclipse_active(),'headline',
   (SELECT jsonb_build_object('id',h.id,'text',p.username||' '||h.feat)
    FROM divinity.headlines h JOIN public.profiles p ON p.id=h.owner
    WHERE h.moment>now()-interval '15 minutes' ORDER BY h.id DESC LIMIT 1));
END $$;
REVOKE ALL ON FUNCTION public.eternal_anomaly(int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_anomaly(int) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION divinity.friends(u uuid) RETURNS TABLE(friend uuid) LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN a=u THEN b ELSE a END FROM public.peer_links
 WHERE (a=u OR b=u) AND thread IS NOT NULL AND NOT block_a AND NOT block_b
$$;
CREATE FUNCTION divinity.realm(u uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT jsonb_build_object('name',f.username,'domain',p.domain,'stage',least(5,1+p.steps/15),
 'lineage',p.lineage,'alignment',p.alignment,'relic',r.label,'victories',p.victories)
 FROM divinity.paths p JOIN public.profiles f ON f.id=p.uid
 LEFT JOIN divinity.relics r ON r.owner=p.uid AND r.id=p.exhibit WHERE p.uid=u
$$;
CREATE FUNCTION divinity.trader(u uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT EXISTS(SELECT FROM auth.users WHERE id=u AND created_at<=now()-interval '7 days')
 AND EXISTS(SELECT FROM divinity.paths WHERE uid=u AND steps>=50)
 AND (SELECT count(*) FROM (SELECT DISTINCT read_on FROM public.chapter_reads WHERE user_id=u LIMIT 5) d)=5
$$;
CREATE FUNCTION divinity.trade(u uuid,action text,item uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r divinity.relics; d date:=divinity.today(); ref text;
BEGIN
 IF action='display' THEN
  UPDATE divinity.paths SET exhibit=item WHERE uid=u AND (item IS NULL OR EXISTS(
   SELECT FROM divinity.relics WHERE owner=u AND id=item AND offer IS NULL));
  IF NOT FOUND THEN RAISE EXCEPTION 'Relíquia indisponível'; END IF;
  RETURN;
 END IF;
 IF action='withdraw' THEN
  UPDATE divinity.relics SET offer=NULL,listed=NULL WHERE id=item AND owner=u AND offer IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Oferta encerrada'; END IF;
  RETURN;
 END IF;
 IF NOT divinity.trader(u) THEN RAISE EXCEPTION 'Mercado bloqueado'; END IF;
 IF action='sell' THEN
  IF (SELECT count(*) FROM divinity.relics WHERE owner=u AND offer IS NOT NULL)>=3 THEN RAISE EXCEPTION 'Limite de três ofertas'; END IF;
  UPDATE divinity.relics SET offer=gen_random_uuid(),listed=d WHERE id=item AND owner=u AND offer IS NULL AND acquired<d;
  IF NOT FOUND THEN RAISE EXCEPTION 'Aguarde até amanhã ou atualize as ofertas'; END IF;
  UPDATE divinity.paths SET exhibit=NULL WHERE uid=u AND exhibit=item;
  RETURN;
 END IF;
 SELECT * INTO r FROM divinity.relics WHERE offer=item FOR UPDATE;
 IF NOT FOUND OR u=r.owner OR NOT divinity.trader(r.owner) THEN RAISE EXCEPTION 'Oferta indisponível'; END IF;
 ref:='relic:'||item;
 IF public.coins_apply(u,-10,'purchase','Relíquia · '||r.label,ref||':buy',NULL,u) IS NULL THEN RAISE EXCEPTION 'Compra repetida'; END IF;
 IF public.coins_apply(r.owner,10,'event','Venda · '||r.label,ref||':sell',NULL,r.owner) IS NULL THEN RAISE EXCEPTION 'Venda repetida'; END IF;
 UPDATE divinity.relics SET owner=u,acquired=d,offer=NULL,listed=NULL WHERE id=r.id;
END $$;
--> statement-breakpoint
CREATE FUNCTION divinity.rival(u uuid,action text,target uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE wk date:=divinity.week(); r divinity.rivals; other int;
BEGIN
 IF action='settle' THEN
  SELECT * INTO r FROM divinity.rivals WHERE player=u AND week<wk AND NOT pending AND NOT settled ORDER BY week LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Sem resultado pendente'; END IF;
  SELECT score INTO STRICT other FROM divinity.rivals WHERE player=r.opponent AND week=r.week;
  UPDATE divinity.rivals SET settled=true WHERE player=u AND week=r.week;
  IF r.score>other THEN
   UPDATE divinity.paths SET victories=victories+1 WHERE uid=u;
   INSERT INTO divinity.relics(owner,label) VALUES(u,'Laurel dos rivais');
  END IF;
  RETURN;
 END IF;
 IF target IS NULL OR target=u THEN RAISE EXCEPTION 'Escolha um amigo'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(least(u,target)::text,113));
 PERFORM pg_advisory_xact_lock(hashtextextended(greatest(u,target)::text,113));
 IF action='cancel' THEN
   DELETE FROM divinity.rivals WHERE week=wk AND pending AND
     ((player=u AND opponent=target) OR (player=target AND opponent=u));
   RETURN;
 END IF;
 IF NOT EXISTS(SELECT FROM divinity.friends(u) WHERE friend=target) THEN RAISE EXCEPTION 'Amizade necessária'; END IF;
 IF action='invite' THEN
   IF EXISTS(SELECT FROM divinity.rivals WHERE player=target AND week=wk) THEN RAISE EXCEPTION 'Amigo já em disputa'; END IF;
   INSERT INTO divinity.rivals(player,opponent,week,pending) VALUES(u,target,wk,true);
 ELSE
   UPDATE divinity.rivals SET pending=false WHERE player=target AND opponent=u AND week=wk AND pending;
   IF NOT FOUND THEN RAISE EXCEPTION 'Convite indisponível'; END IF;
   INSERT INTO divinity.rivals(player,opponent,week,pending) VALUES(u,target,wk,false);
   DELETE FROM divinity.rivals WHERE opponent IN (u,target) AND week=wk AND pending;
 END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.living_system(op text DEFAULT 'hub',arg text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); p divinity.paths; d date:=divinity.today(); wk date:=divinity.week();
 visit jsonb; total_read int; target uuid; msg text;
BEGIN
 IF u IS NULL OR NOT EXISTS(SELECT FROM public.profiles WHERE id=u) THEN RAISE EXCEPTION 'Login necessário'; END IF;
 PERFORM divinity.init(u);
 PERFORM divinity.ensure_path(u);
 IF op NOT IN ('hub','visit') THEN
  SELECT * INTO STRICT p FROM divinity.paths WHERE uid=u FOR UPDATE;
  IF op='answer' AND p.voice IS NOT NULL AND arg IN ('resistir','permitir') THEN
   msg:=CASE WHEN arg='permitir' THEN 'A voz habita em você. +1 de poder.' ELSE 'Você protegeu sua vontade. A voz se retirou.' END;
   UPDATE divinity.paths SET voice=NULL,reply=arg,revisit=steps+12,encounters=encounters+1,
     alignment=CASE WHEN arg='permitir' THEN 'Vilão' ELSE 'Herói' END,journal=(ARRAY[msg]||journal)[1:24] WHERE uid=u;
  ELSIF op='build' AND arg IN ('Observatório','Templo','Castelo','Reino') THEN
   IF p.steps<(CASE arg WHEN 'Reino' THEN 45 WHEN 'Castelo' THEN 30 WHEN 'Templo' THEN 15 ELSE 0 END) THEN RAISE EXCEPTION 'Domínio bloqueado'; END IF;
   UPDATE divinity.paths SET domain=arg WHERE uid=u;
  ELSIF op='privacy' AND arg IN ('open','close') THEN
   UPDATE divinity.paths SET visitors=(arg='open') WHERE uid=u;
  ELSIF op='vote' AND p.fulfilled THEN
   INSERT INTO divinity.ballots VALUES(wk,u,arg);
  ELSIF op IN ('sell','buy','display','withdraw') THEN PERFORM divinity.trade(u,op,arg::uuid);
  ELSIF op IN ('invite','accept','cancel','settle') THEN PERFORM divinity.rival(u,op,arg::uuid);
  ELSE RAISE EXCEPTION 'Decisão indisponível'; END IF;
 ELSIF op='visit' THEN
  target:=arg::uuid;
  IF NOT EXISTS(SELECT FROM divinity.friends(u) JOIN divinity.paths ON uid=friend WHERE friend=target AND visitors) THEN
   RAISE EXCEPTION 'Visita indisponível';
  END IF;
  visit:=divinity.realm(target);
 END IF;
 SELECT * INTO STRICT p FROM divinity.paths WHERE uid=u;
 SELECT total INTO total_read FROM divinity.souls WHERE uid=u;
 RETURN jsonb_build_object(
  'path',to_jsonb(p)-'uid'-'last_chapter','total',total_read,'bonus',divinity.strength(p),'day',d,
  'eclipse',divinity.eclipse_active(),'edict',divinity.edict(),'realm',divinity.realm(u),'visit',visit,
  'crowns',(SELECT jsonb_agg(jsonb_build_object('name',c.name,'owner',f.username,'until',c.until_day,'mine',c.holder=u AND c.until_day>d) ORDER BY c.name)
   FROM divinity.crowns c LEFT JOIN public.profiles f ON f.id=c.holder AND c.until_day>d),
  'news',(SELECT jsonb_agg(x) FROM (SELECT f.username AS name,h.feat FROM divinity.headlines h JOIN public.profiles f ON f.id=h.owner ORDER BY h.id DESC LIMIT 12)x),
  'vote',(SELECT vote FROM divinity.ballots WHERE voter=u AND week=wk),
  'votes',(SELECT jsonb_object_agg(vote,n) FROM (SELECT vote,count(*) n FROM divinity.ballots WHERE week=wk GROUP BY vote)x),
  'trade',divinity.trader(u),
  'items',(SELECT jsonb_agg(x) FROM (SELECT id,label,offer,acquired FROM divinity.relics WHERE owner=u ORDER BY (offer IS NOT NULL) DESC,acquired DESC,id LIMIT 100)x),
  'market',(SELECT jsonb_agg(x) FROM (SELECT offer,label,f.username AS seller FROM divinity.relics r JOIN public.profiles f ON f.id=r.owner WHERE offer IS NOT NULL AND owner<>u ORDER BY listed DESC,offer LIMIT 50)x),
  'friends',(SELECT jsonb_agg(x) FROM (SELECT friend AS id,f.username AS name,coalesce(a.visitors,false) AS open,
    EXISTS(SELECT FROM divinity.rivals WHERE player=friend AND opponent=u AND week=wk AND pending) AS invited
    FROM divinity.friends(u) JOIN public.profiles f ON f.id=friend LEFT JOIN divinity.paths a ON a.uid=friend ORDER BY invited DESC,name LIMIT 100)x),
  'duels',(SELECT jsonb_agg(x) FROM (SELECT r.week,r.opponent,f.username AS name,r.pending,r.score,b.score AS other,r.week=wk AS current_week,r.settled
   FROM divinity.rivals r JOIN public.profiles f ON f.id=r.opponent LEFT JOIN divinity.rivals b ON b.player=r.opponent AND b.week=r.week AND b.opponent=u
   WHERE r.player=u AND (r.week=wk OR NOT r.pending) ORDER BY r.week DESC LIMIT 12)x));
END $$;
REVOKE ALL ON FUNCTION public.living_system(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.living_system(text,text) TO authenticated;
REVOKE ALL ON FUNCTION divinity.eclipse_active(),divinity.edict(),divinity.ensure_path(uuid),
 divinity.strength(divinity.paths),divinity.power(divinity.souls),divinity.walk(uuid,uuid,uuid,jsonb),
 divinity.friends(uuid),divinity.realm(uuid),divinity.trader(uuid),
 divinity.trade(uuid,text,uuid),divinity.rival(uuid,text,uuid) FROM PUBLIC,anon,authenticated;
