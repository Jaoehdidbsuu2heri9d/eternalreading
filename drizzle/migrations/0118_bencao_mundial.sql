-- Scope the world blessing to the locked origin row, as required by safeupdate.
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
   UPDATE divinity.origin SET blessing=now()+interval '1 hour' WHERE creator=u;
   IF NOT FOUND THEN RAISE EXCEPTION 'Criador não confirmado'; END IF;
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
