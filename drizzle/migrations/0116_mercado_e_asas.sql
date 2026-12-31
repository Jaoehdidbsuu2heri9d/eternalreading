-- Personal blessings activate immediately. A wing may ask once per live encounter.
CREATE TABLE divinity.prayers (
 encounter integer REFERENCES anomaly.events ON DELETE CASCADE,
 member uuid REFERENCES divinity.creator_wings(member) ON DELETE CASCADE,
 answer int CHECK(answer BETWEEN 0 AND 3), PRIMARY KEY(encounter,member)
);
ALTER TABLE divinity.prayers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON divinity.prayers FROM PUBLIC,anon,authenticated;
ALTER TABLE divinity.interventions DROP CONSTRAINT interventions_kind_check,
 ADD CONSTRAINT interventions_kind_check CHECK(kind IN ('observe','message','xp','coins','skill','contract','appoint','remove','bless','summon','grace'));
--> statement-breakpoint
CREATE OR REPLACE FUNCTION divinity.intervene(u uuid,op text,p jsonb) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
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
   ELSIF op IN ('xp','coins','skill','grace','message','observe','contract') THEN
     IF (SELECT count(*) FROM divinity.interventions WHERE recipient=target AND issued>now()-interval '24 hours' AND kind=op)>=
       (CASE WHEN op IN ('skill','message') THEN 3 ELSE 1 END) THEN RAISE EXCEPTION 'Limite diário por leitor atingido'; END IF;
     IF op='xp' AND n NOT BETWEEN 1 AND 100 OR op='coins' AND n NOT BETWEEN 1 AND 20
       OR op='skill' AND n NOT BETWEEN 1 AND 6 OR op='grace' AND n NOT BETWEEN 1 AND 3 OR op='contract' AND n NOT IN (5,10,20)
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
CREATE OR REPLACE FUNCTION divinity.creator_bonus(p divinity.paths) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN divinity.is_creator(p.uid) THEN 24
        WHEN EXISTS(SELECT FROM divinity.creator_wings WHERE member=p.uid) THEN 10 ELSE 0 END
 + CASE WHEN EXISTS(SELECT FROM divinity.origin WHERE blessing>now()) THEN 4 ELSE 0 END
 + coalesce((SELECT sum(CASE amount WHEN 1 THEN 4 WHEN 2 THEN CASE WHEN p.steps%3=2 THEN 9 ELSE 0 END
   WHEN 3 THEN CASE WHEN p.health>0 THEN 6 ELSE 0 END
   WHEN 4 THEN CASE WHEN p.steps%5=4 THEN 20 ELSE 0 END
   WHEN 5 THEN CASE WHEN p.fulfilled THEN 8 ELSE 2 END
   WHEN 6 THEN least(9,p.contracts+3) END)::int FROM divinity.interventions
   WHERE recipient=p.uid AND kind='skill' AND claimed IS NOT NULL),0)
$$;
--> statement-breakpoint
CREATE FUNCTION divinity.pray(u uuid,op text,p jsonb) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE battle int:=(p->>'event')::int; choice int:=(p->>'answer')::int;
BEGIN
 IF NOT EXISTS(SELECT FROM anomaly.events WHERE id=battle AND hp>0 AND NOT cancelled AND started_at<=now() AND ends_at>now() FOR SHARE)
 THEN RAISE EXCEPTION 'A batalha já terminou'; END IF;
 IF op='pray' THEN
  IF NOT EXISTS(SELECT FROM divinity.creator_wings WHERE member=u) OR
     NOT EXISTS(SELECT FROM anomaly.contributions WHERE encounter=battle AND uid=u AND hits>0)
  THEN RAISE EXCEPTION 'Somente uma Asa que atacou pode pedir ajuda'; END IF;
  INSERT INTO divinity.prayers(encounter,member) VALUES(battle,u) ON CONFLICT DO NOTHING;
 ELSIF op='answer' AND divinity.is_creator(u) AND choice BETWEEN 0 AND 3 THEN
  UPDATE divinity.prayers SET answer=choice WHERE member=(p->>'target')::uuid AND encounter=battle AND answer IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido encerrado'; END IF;
  INSERT INTO public.admin_logs(actor_id,action,details) VALUES(u,'creator_answer',jsonb_build_object('member',p->>'target','event',battle,'answer',choice));
 ELSE RAISE EXCEPTION 'Resposta inválida'; END IF;
END $$;
REVOKE ALL ON FUNCTION divinity.pray(uuid,text,jsonb) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.creator_hub(op text DEFAULT 'hub',payload jsonb DEFAULT '{}') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); master boolean; steps_now int; found_user jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Login necessário'; END IF;
 master:=divinity.is_creator(u);
 IF op IN ('pray','answer') THEN PERFORM divinity.pray(u,op,payload);
 ELSIF op='claim' THEN PERFORM divinity.receive_gift(u,(payload->>'id')::uuid);
 ELSIF op='search' AND master THEN
   SELECT jsonb_build_object('id',id,'name',username) INTO STRICT found_user FROM public.profiles
    WHERE lower(username)=lower(trim(payload->>'name')) AND id<>u;
 ELSIF op<>'hub' THEN PERFORM divinity.intervene(u,op,payload); END IF;
 SELECT steps INTO steps_now FROM divinity.paths WHERE uid=u;
 RETURN jsonb_build_object('master',master,'target',found_user,
   'prayers',(SELECT jsonb_agg(jsonb_build_object('event',e.id,'boss',e.boss,'id',q.member,'name',f.username,'answer',q.answer))
    FROM divinity.prayers q JOIN anomaly.events e ON e.id=q.encounter JOIN public.profiles f ON f.id=q.member
    WHERE (q.member=u OR (master AND q.answer IS NULL)) AND e.hp>0 AND NOT e.cancelled AND e.ends_at>now()),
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
--> statement-breakpoint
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
    'prayerPending',divinity.is_creator(u) AND EXISTS(SELECT FROM divinity.prayers q JOIN anomaly.events e ON e.id=q.encounter
     WHERE q.answer IS NULL AND e.hp>0 AND NOT e.cancelled AND e.ends_at>now()),
    'creatorReturn',EXISTS(SELECT FROM divinity.origin WHERE appeared>now()-interval '5 minutes'),
    'creatorBlessing',EXISTS(SELECT FROM divinity.origin WHERE blessing>now()),
    'creatorMail',EXISTS(SELECT FROM divinity.interventions WHERE recipient=u AND claimed IS NULL AND
      ((kind IN ('xp','coins','skill')) OR (kind='contract' AND issued>now()-interval '7 days') OR
       (NOT seen AND issued>now()-interval '7 days'))));
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION anomaly.strike(u uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e anomaly.events; previous int; dealt int; remaining int; hit jsonb; phase int;
  grace int; reply int; extra_power int:=0; aid int:=0; loss int:=0; guarded int; before_aid int;
BEGIN
  e:=anomaly.current_event();
  IF e.id IS NULL OR e.hp=0 OR e.ends_at<=now() THEN RETURN NULL; END IF;
  -- Serialize a reader's finale hits with their prayer. Other encounters keep
  -- the same damage roll, without any change to chapter or reward accounting.
  IF (e.finale OR e.supreme) THEN
    SELECT hits,CASE WHEN prayed THEN divine_loss ELSE 0 END INTO previous,aid
      FROM anomaly.contributions WHERE uid=u AND encounter=e.id FOR UPDATE;
    aid:=coalesce(aid,0);
  ELSE
    SELECT hits INTO previous FROM anomaly.contributions WHERE uid=u AND encounter=e.id;
  END IF;
  hit:=anomaly.roll_hit(u,coalesce(previous,0));
  SELECT amount INTO grace FROM divinity.interventions WHERE recipient=u AND kind='grace' AND issued>now()-interval '1 hour' ORDER BY issued DESC LIMIT 1;
  IF EXISTS(SELECT FROM divinity.creator_wings WHERE member=u) THEN
    SELECT answer INTO reply FROM divinity.prayers WHERE encounter=e.id AND member=u;
    hit:=hit||jsonb_build_object('wingPrayer',CASE WHEN NOT FOUND THEN -2 ELSE coalesce(reply,-1) END);
  END IF;
  extra_power:=CASE grace WHEN 1 THEN 12 WHEN 2 THEN CASE WHEN coalesce(previous,0)%3=2 THEN 45 ELSE 0 END
    WHEN 3 THEN CASE WHEN (hit->>'critical')::boolean THEN 35 ELSE 7 END ELSE 0 END
    + CASE reply WHEN 1 THEN 24 WHEN 2 THEN CASE WHEN coalesce(previous,0)%3=2 THEN 90 ELSE 0 END
    WHEN 3 THEN CASE WHEN (hit->>'critical')::boolean THEN 70 ELSE 14 END ELSE 0 END;
  IF grace IS NOT NULL OR reply>0 THEN
    hit:=hit||jsonb_build_object('raw',(hit->>'raw')::int+extra_power,'creatorBoost',extra_power,'grace',grace);
  END IF;
  SELECT hp INTO remaining FROM anomaly.events WHERE id=e.id AND hp>0 AND ends_at>now() AND NOT cancelled FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  phase:=CASE WHEN (e.finale OR e.supreme) THEN 5-ceil(5.0*remaining/e.maximum)::int+1 WHEN remaining<=e.maximum/4 THEN 3 WHEN remaining<=e.maximum/2 THEN 2 ELSE 1 END;
  before_aid:=greatest(1,(hit->>'raw')::int + CASE phase WHEN 5 THEN 12 WHEN 4 THEN -6 WHEN 2 THEN -e.tier WHEN 3 THEN e.tier*2 ELSE 0 END);
  dealt:=least(remaining,before_aid+aid);
  guarded:=(hit->>'guard')::int;
  IF (e.finale OR e.supreme) AND guarded BETWEEN 1 AND 7 AND remaining>dealt THEN loss:=8-guarded; END IF;
  INSERT INTO anomaly.contributions AS a(uid,encounter,hits,damage,guild,divine_loss)
    VALUES(u,e.id,1,dealt,(SELECT faction_slug FROM public.user_factions WHERE user_id=u),loss)
    ON CONFLICT(uid,encounter) DO UPDATE SET hits=a.hits+1,damage=a.damage+excluded.damage,
      divine_loss=excluded.divine_loss,prayed=false
    RETURNING hits INTO previous;
  UPDATE anomaly.events SET hp=hp-dealt,fighters=fighters+(previous=1)::int WHERE id=e.id;
  IF loss>0 THEN hit:=hit||jsonb_build_object('divineLoss',loss,'hitNumber',previous); END IF;
  IF dealt>before_aid THEN hit:=hit||jsonb_build_object('divineAid',dealt-before_aid); END IF;
  RETURN (hit-'raw')||jsonb_build_object('id',e.id,'boss',e.boss,'phase',phase,'damage',dealt,'hp',remaining-dealt,'maximum',e.maximum);
END $$;
--> statement-breakpoint
-- Existing class and lineage are preserved until an explicit, paid exchange.
ALTER FUNCTION public.rpg_hub(text,text) SET SCHEMA divinity;
REVOKE ALL ON FUNCTION divinity.rpg_hub(text,text) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.rpg_hub(p_action text DEFAULT 'view',p_code text DEFAULT '') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_action='class' THEN
   PERFORM pg_advisory_xact_lock(116,hashtext(auth.uid()::text));
   IF EXISTS(SELECT FROM public.rpg_players WHERE player=auth.uid()) THEN RAISE EXCEPTION 'Troque a classe no Mercado Negro'; END IF;
 END IF;
 RETURN divinity.rpg_hub(p_action,p_code);
END $$;
REVOKE ALL ON FUNCTION public.rpg_hub(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rpg_hub(text,text) TO authenticated;
ALTER TABLE divinity.relics ADD COLUMN price int NOT NULL DEFAULT 10 CHECK(price BETWEEN 1 AND 30000);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION divinity.trade(u uuid,action text,item uuid,quote int) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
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
  UPDATE divinity.relics SET offer=gen_random_uuid(),listed=d,price=quote WHERE id=item AND owner=u AND offer IS NULL AND acquired<d;
  IF NOT FOUND THEN RAISE EXCEPTION 'Aguarde até amanhã ou atualize as ofertas'; END IF;
  UPDATE divinity.paths SET exhibit=NULL WHERE uid=u AND exhibit=item;
  RETURN;
 END IF;
 SELECT * INTO r FROM divinity.relics WHERE offer=item FOR UPDATE;
 IF NOT FOUND OR u=r.owner OR quote IS DISTINCT FROM r.price OR NOT divinity.trader(r.owner) THEN RAISE EXCEPTION 'Oferta indisponível'; END IF;
 ref:='relic:'||item;
 IF public.coins_apply(u,-r.price,'purchase','Relíquia · '||r.label,ref||':buy',NULL,u) IS NULL THEN RAISE EXCEPTION 'Compra repetida'; END IF;
 IF public.coins_apply(r.owner,r.price,'event','Venda · '||r.label,ref||':sell',NULL,r.owner) IS NULL THEN RAISE EXCEPTION 'Venda repetida'; END IF;
 UPDATE divinity.relics SET owner=u,acquired=d,offer=NULL,listed=NULL WHERE id=r.id;
END $$;

REVOKE ALL ON FUNCTION divinity.trade(uuid,text,uuid,int) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION divinity.trade(u uuid,action text,item uuid) RETURNS void LANGUAGE sql SET search_path='' AS $$
 SELECT divinity.trade(u,action,item,10)
$$;
--> statement-breakpoint
CREATE FUNCTION divinity.exchange(u uuid,op text,arg jsonb) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE new_value text:=arg->>'next'; old_value text:=arg->>'current'; token uuid:=(arg->>'request')::uuid;
BEGIN
 IF token IS NULL OR old_value IS NULL OR new_value IS NULL OR old_value=new_value THEN RAISE EXCEPTION 'Selecione uma troca válida'; END IF;
 IF op='reclass' AND new_value IN ('monarch','mage','assassin','paladin','necromancer') THEN
   UPDATE public.rpg_players SET role_name=new_value WHERE player=u AND role_name=old_value;
 ELSIF op='rebirth' AND new_value IN ('Humano primordial','Dragão ancestral','Demônio superior','Serafim caído','Vampiro verdadeiro','Entidade desconhecida') THEN
   UPDATE divinity.paths SET lineage=new_value WHERE uid=u AND lineage=old_value;
 ELSE RAISE EXCEPTION 'Destino inválido'; END IF;
 IF NOT FOUND THEN RAISE EXCEPTION 'Escolha ou desperte primeiro. Atualize o mercado.'; END IF;
 IF public.coins_apply(u,-30000,'purchase',CASE op WHEN 'reclass' THEN 'Troca de classe' ELSE 'Troca de linhagem' END,
   'exchange:'||u||':'||token,NULL,u) IS NULL THEN RAISE EXCEPTION 'Troca repetida'; END IF;
END $$;
REVOKE ALL ON FUNCTION divinity.exchange(uuid,text,jsonb) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.living_system(op text DEFAULT 'hub',arg text DEFAULT NULL) RETURNS jsonb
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
  ELSIF op IN ('sell','buy','display','withdraw') THEN PERFORM divinity.trade(u,op,split_part(arg,':',1)::uuid,coalesce(nullif(split_part(arg,':',2),'')::int,10));
  ELSIF op IN ('reclass','rebirth') THEN PERFORM divinity.exchange(u,op,arg::jsonb);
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
  'trade',divinity.trader(u),'balance',coalesce((SELECT balance FROM public.coin_wallets WHERE user_id=u),0),
  'role',(SELECT role_name FROM public.rpg_players WHERE player=u),
  'items',(SELECT jsonb_agg(x) FROM (SELECT id,label,offer,price,acquired FROM divinity.relics WHERE owner=u ORDER BY (offer IS NOT NULL) DESC,acquired DESC,id LIMIT 100)x),
  'market',(SELECT jsonb_agg(x) FROM (SELECT offer,label,r.price,f.username AS seller FROM divinity.relics r JOIN public.profiles f ON f.id=r.owner WHERE offer IS NOT NULL AND owner<>u ORDER BY listed DESC,offer LIMIT 50)x),
  'friends',(SELECT jsonb_agg(x) FROM (SELECT friend AS id,f.username AS name,coalesce(a.visitors,false) AS open,
    EXISTS(SELECT FROM divinity.rivals WHERE player=friend AND opponent=u AND week=wk AND pending) AS invited
    FROM divinity.friends(u) JOIN public.profiles f ON f.id=friend LEFT JOIN divinity.paths a ON a.uid=friend ORDER BY invited DESC,name LIMIT 100)x),
  'duels',(SELECT jsonb_agg(x) FROM (SELECT r.week,r.opponent,f.username AS name,r.pending,r.score,b.score AS other,r.week=wk AS current_week,r.settled
   FROM divinity.rivals r JOIN public.profiles f ON f.id=r.opponent LEFT JOIN divinity.rivals b ON b.player=r.opponent AND b.week=r.week AND b.opponent=u
   WHERE r.player=u AND (r.week=wk OR NOT r.pending) ORDER BY r.week DESC LIMIT 12)x));
END $$;
