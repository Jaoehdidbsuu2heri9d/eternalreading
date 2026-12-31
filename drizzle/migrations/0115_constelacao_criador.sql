-- Pin the verified account once. A username change never transfers authority.
CREATE TABLE divinity.origin (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 creator uuid UNIQUE NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 appeared timestamptz, blessing timestamptz
);
DO $pin$
DECLARE verified uuid := '9a25e9ec-825e-4c02-aea9-a283a88a3048';
BEGIN
 IF NOT EXISTS(SELECT FROM public.profiles WHERE id=verified AND lower(username)='joaovictor'
   AND public.has_role(id,'owner') AND public.has_role(id,'admin')) THEN
   RAISE EXCEPTION 'Conta do Criador não confirmada. Nada aplicado.';
 END IF;
 INSERT INTO divinity.origin(creator) VALUES(verified);
END $pin$;
CREATE TABLE divinity.creator_wings (
 seat int PRIMARY KEY CHECK(seat BETWEEN 1 AND 12),
 member uuid UNIQUE NOT NULL REFERENCES auth.users ON DELETE CASCADE
);
CREATE TABLE divinity.interventions (
 id uuid PRIMARY KEY, recipient uuid REFERENCES auth.users ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('observe','message','xp','coins','skill','contract','appoint','remove','bless','summon')),
 body text NOT NULL CHECK(length(body)<=240), amount integer NOT NULL DEFAULT 0,
 issued timestamptz NOT NULL DEFAULT now(), seen boolean NOT NULL DEFAULT false,
 baseline integer, claimed timestamptz
);
CREATE INDEX creator_inbox ON divinity.interventions(recipient,issued DESC);
CREATE INDEX creator_recent ON divinity.interventions(issued DESC);
CREATE UNIQUE INDEX creator_unique_skill ON divinity.interventions(recipient,amount) WHERE kind='skill';
ALTER TABLE divinity.origin ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.creator_wings ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.interventions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON divinity.origin,divinity.creator_wings,divinity.interventions FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION divinity.is_creator(u uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT EXISTS(SELECT FROM divinity.origin WHERE creator=u AND public.has_role(u,'owner') AND public.has_role(u,'admin'))
$$;
CREATE FUNCTION divinity.creator_bonus(p divinity.paths) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN divinity.is_creator(p.uid) THEN 24
        WHEN EXISTS(SELECT FROM divinity.creator_wings WHERE member=p.uid) THEN 10 ELSE 0 END
 + CASE WHEN EXISTS(SELECT FROM divinity.origin WHERE blessing>now()) THEN 4 ELSE 0 END
 + coalesce((SELECT sum(CASE amount WHEN 1 THEN 4 WHEN 2 THEN CASE WHEN p.steps%3=2 THEN 9 ELSE 0 END
   WHEN 3 THEN CASE WHEN p.health>0 THEN 6 ELSE 0 END END)::int FROM divinity.interventions
   WHERE recipient=p.uid AND kind='skill' AND claimed IS NOT NULL),0)
$$;
ALTER FUNCTION divinity.strength(divinity.paths) RENAME TO strength_before_origin;
CREATE FUNCTION divinity.strength(p divinity.paths) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT divinity.strength_before_origin(p)+divinity.creator_bonus(p)
$$;
--> statement-breakpoint
-- One intervention per newly validated chapter. Private messages stay out of global logs.
ALTER FUNCTION divinity.walk(uuid,uuid,uuid,jsonb) RENAME TO walk_before_origin;
CREATE FUNCTION divinity.walk(u uuid,w uuid,chapter uuid,attack jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; letter divinity.interventions;
BEGIN
 result:=divinity.walk_before_origin(u,w,chapter,attack);
 BEGIN
  UPDATE divinity.interventions SET seen=true WHERE id=(
    SELECT id FROM divinity.interventions WHERE recipient=u AND NOT seen AND claimed IS NULL
    AND issued>now()-interval '7 days' ORDER BY issued LIMIT 1 FOR UPDATE SKIP LOCKED)
    RETURNING * INTO letter;
  IF FOUND THEN result:=result||jsonb_build_object('creator',to_jsonb(letter)-'recipient'); END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Creator delivery deferred (%)',SQLSTATE;
 END;
 RETURN result;
END $$;
--> statement-breakpoint
CREATE FUNCTION divinity.intervene(u uuid,op text,p jsonb) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE target uuid; n int; k uuid; note text; base int; last_time timestamptz;
BEGIN
 IF NOT divinity.is_creator(u) THEN RAISE EXCEPTION 'Acesso exclusivo do Criador' USING ERRCODE='42501'; END IF;
 SELECT blessing INTO last_time FROM divinity.origin WHERE creator=u FOR UPDATE;
 k:=(p->>'request')::uuid;
 IF k IS NULL THEN RAISE EXCEPTION 'Identificador obrigatório'; END IF;
 IF EXISTS(SELECT FROM divinity.interventions WHERE id=k) THEN RETURN; END IF;
 note:=trim(coalesce(p->>'body','')); n:=coalesce((p->>'amount')::int,0);
 IF length(note)>240 OR n<0 THEN RAISE EXCEPTION 'Dados inválidos'; END IF;
 IF op='bless' THEN
   IF last_time>now()-interval '23 hours' THEN RAISE EXCEPTION 'Uma bênção a cada 24 horas'; END IF;
   UPDATE divinity.origin SET blessing=now()+interval '1 hour';
 ELSIF op='summon' THEN
   PERFORM public.admin_anomaly('start',NULL);
 ELSE
   SELECT id INTO STRICT target FROM public.profiles WHERE id=(p->>'target')::uuid;
   IF target=u THEN RAISE EXCEPTION 'Selecione outro leitor'; END IF;
   IF op='appoint' THEN
     IF EXISTS(SELECT FROM divinity.creator_wings WHERE member=target OR seat=n) OR n NOT BETWEEN 1 AND 12 THEN
       RAISE EXCEPTION 'Asa indisponível ou leitor já nomeado'; END IF;
     INSERT INTO divinity.creator_wings VALUES(n,target);
   ELSIF op='remove' THEN
     DELETE FROM divinity.creator_wings WHERE seat=n AND member=target;
     IF NOT FOUND THEN RAISE EXCEPTION 'Asa alterada'; END IF;
     UPDATE divinity.interventions SET seen=true WHERE recipient=target AND kind='appoint';
   ELSIF op IN ('xp','coins','skill','message','observe','contract') THEN
     IF (SELECT count(*) FROM divinity.interventions WHERE recipient=target AND issued>now()-interval '24 hours' AND kind=op)>=
       (CASE WHEN op IN ('skill','message') THEN 3 ELSE 1 END) THEN RAISE EXCEPTION 'Limite diário por leitor atingido'; END IF;
     IF op='xp' AND n NOT BETWEEN 1 AND 100 OR op='coins' AND n NOT BETWEEN 1 AND 20
       OR op='skill' AND n NOT BETWEEN 1 AND 3 OR op='contract' AND n NOT IN (5,10,20)
       OR op IN ('message','contract') AND note='' THEN RAISE EXCEPTION 'Confira o valor ou a mensagem'; END IF;
     IF op IN ('xp','coins','contract') AND
       (SELECT coalesce(sum(amount),0) FROM divinity.interventions WHERE kind=op AND issued>now()-interval '24 hours')+n>
       (CASE op WHEN 'xp' THEN 2000 WHEN 'coins' THEN 200 ELSE 200 END) THEN RAISE EXCEPTION 'Orçamento diário atingido'; END IF;
     IF op='contract' THEN
       SELECT coalesce((SELECT steps FROM divinity.paths WHERE uid=target),0) INTO base;
     END IF;
   ELSE RAISE EXCEPTION 'Intervenção inválida'; END IF;
 END IF;
 INSERT INTO divinity.interventions(id,recipient,kind,amount,body,baseline) VALUES(k,target,op,n,note,base);
 INSERT INTO public.admin_logs(actor_id,action,details) VALUES(u,'creator_'||op,
   jsonb_build_object('ref',k,'target',target,'amount',n));
END $$;
--> statement-breakpoint
CREATE FUNCTION divinity.receive_gift(u uuid,k uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE letter divinity.interventions; gain int:=0;
BEGIN
 SELECT * INTO letter FROM divinity.interventions WHERE id=k AND recipient=u FOR UPDATE;
 IF NOT FOUND OR letter.kind NOT IN ('xp','coins','contract','skill') THEN RAISE EXCEPTION 'Presente indisponível'; END IF;
 IF letter.claimed IS NOT NULL THEN RETURN; END IF;
 IF letter.kind='contract' THEN
   IF letter.issued+interval '7 days'<=now() OR coalesce((SELECT steps FROM divinity.paths WHERE uid=u),0)<letter.baseline+letter.amount
     THEN RAISE EXCEPTION 'Contrato expirado ou incompleto'; END IF;
   gain:=letter.amount*5;
 ELSIF letter.kind='coins' THEN
   IF public.coins_apply(u,letter.amount,'event','Patrocínio do Criador','creator:'||k,NULL,NULL) IS NULL THEN
    RAISE EXCEPTION 'Patrocínio já processado'; END IF;
 ELSIF letter.kind='xp' THEN gain:=letter.amount;
 END IF;
 IF gain>0 THEN
   UPDATE public.profiles SET xp=xp+gain,level=greatest(level,floor(sqrt((xp+gain)/100.0))::int+1) WHERE id=u;
   IF NOT FOUND THEN RAISE EXCEPTION 'Perfil indisponível'; END IF;
 END IF;
 UPDATE divinity.interventions SET claimed=now(),seen=true WHERE id=k;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.creator_hub(op text DEFAULT 'hub',payload jsonb DEFAULT '{}') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); master boolean; steps_now int; found_user jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Login necessário'; END IF;
 master:=divinity.is_creator(u);
 IF op='claim' THEN PERFORM divinity.receive_gift(u,(payload->>'id')::uuid);
 ELSIF op='search' AND master THEN
   SELECT jsonb_build_object('id',id,'name',username) INTO STRICT found_user FROM public.profiles
    WHERE lower(username)=lower(trim(payload->>'name')) AND id<>u;
 ELSIF op<>'hub' THEN PERFORM divinity.intervene(u,op,payload); END IF;
 SELECT steps INTO steps_now FROM divinity.paths WHERE uid=u;
 RETURN jsonb_build_object('master',master,'target',found_user,
   'blessing',(SELECT blessing FROM divinity.origin),
   'seats',(SELECT jsonb_agg(jsonb_build_object('id',member,'name',username,'seat',seat,'mine',member=u) ORDER BY seat)
    FROM divinity.creator_wings JOIN public.profiles ON member=id),
   'inbox',(SELECT jsonb_agg(x) FROM (
     SELECT id,kind,body,amount,claimed,issued,issued+interval '7 days' AS deadline,
       greatest(0,coalesce(steps_now,0)-baseline) AS progress
     FROM divinity.interventions WHERE recipient=u AND (kind<>'contract' OR claimed IS NOT NULL OR issued>now()-interval '7 days')
     ORDER BY (claimed IS NULL AND kind IN ('skill','contract','xp','coins')) DESC,issued DESC LIMIT 60)x),
   'skills',(SELECT jsonb_agg(amount) FROM divinity.interventions WHERE recipient=u AND kind='skill' AND claimed IS NOT NULL),
   'recent',CASE WHEN master THEN (SELECT jsonb_agg(x) FROM (SELECT i.kind,i.issued,p.username AS name,i.amount,i.claimed
      FROM divinity.interventions i LEFT JOIN public.profiles p ON p.id=i.recipient ORDER BY issued DESC LIMIT 20)x) END);
EXCEPTION WHEN no_data_found THEN RAISE EXCEPTION 'Leitor não encontrado';
 WHEN unique_violation THEN RAISE EXCEPTION 'Este leitor já recebeu essa intervenção';
END $$;
REVOKE ALL ON FUNCTION divinity.is_creator(uuid),divinity.creator_bonus(divinity.paths),divinity.strength(divinity.paths),
 divinity.walk(uuid,uuid,uuid,jsonb),divinity.intervene(uuid,text,jsonb),divinity.receive_gift(uuid,uuid),
 public.creator_hub(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.creator_hub(text,jsonb) TO authenticated;
--> statement-breakpoint
-- Reuse the existing status poll. The guarded update allows only one return per 24h.
CREATE OR REPLACE FUNCTION public.eternal_anomaly(p_claim int DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; u uuid:=auth.uid();
BEGIN
 result:=divinity.status_v3(p_claim);
 IF divinity.is_creator(u) THEN
   UPDATE divinity.origin SET appeared=now() WHERE appeared IS NULL OR appeared<=now()-interval '24 hours';
 END IF;
 RETURN result||jsonb_build_object('eclipse',divinity.eclipse_active(),'headline',
   (SELECT jsonb_build_object('id',h.id,'text',p.username||' '||h.feat)
    FROM divinity.headlines h JOIN public.profiles p ON p.id=h.owner
    WHERE h.moment>now()-interval '15 minutes' ORDER BY h.id DESC LIMIT 1),
    'creatorReturn',EXISTS(SELECT FROM divinity.origin WHERE appeared>now()-interval '5 minutes'),
    'creatorBlessing',EXISTS(SELECT FROM divinity.origin WHERE blessing>now()),
    'creatorMail',EXISTS(SELECT FROM divinity.interventions WHERE recipient=u AND claimed IS NULL AND
      ((kind IN ('xp','coins','skill')) OR (kind='contract' AND issued>now()-interval '7 days') OR
       (NOT seen AND issued>now()-interval '7 days'))));
END $$;
--> statement-breakpoint
-- Include members even before their first V3 chapter, with no extra profile calls.
CREATE OR REPLACE FUNCTION public.divine_marks(p_users uuid[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_object_agg(t.id,jsonb_build_object('stage',coalesce(s.stage,0),'patron',coalesce(s.patron,0),
 'pet',coalesce(s.companion,0),'level',least(5,1+s.bond[s.companion]/10),'dark',s.taint>=50,'path',s.affinity,
 'royal',p.sovereign,'until',p.reign_until,'seat',th.throne,'creator',(o.creator IS NOT NULL),'wing',a.seat)), '{}')
 FROM unnest(p_users) t(id) LEFT JOIN divinity.souls s ON s.uid=t.id
 LEFT JOIN divinity.thrones th ON th.uid=t.id AND th.week=divinity.week()
 LEFT JOIN divinity.paths p ON p.uid=t.id AND p.reign_until>now()
 LEFT JOIN divinity.creator_wings a ON a.member=t.id
 LEFT JOIN (SELECT creator FROM divinity.origin WHERE divinity.is_creator(creator)) o ON o.creator=t.id
 WHERE auth.uid() IS NOT NULL AND cardinality(p_users)<=200 AND t.id IS NOT NULL
 AND (s.uid IS NOT NULL OR a.member IS NOT NULL OR (o.creator IS NOT NULL))
$$;
