-- Eligibility feeds the chapter lottery. Only its durable receipts are offers.
ALTER FUNCTION divinity.gifts(divinity.souls) RENAME TO eligible_patrons;
--> statement-breakpoint
CREATE FUNCTION divinity.gifts(s divinity.souls) RETURNS boolean[]
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT ARRAY(SELECT s.patron=0 AND ('pledge:'||i)=ANY(s.visions) FROM generate_series(1,5) i ORDER BY i)
$$;
-- A throne invitation is weekly, personal and specific to one vacant throne.
CREATE FUNCTION divinity.throne_offer(s divinity.souls) RETURNS int
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT i FROM generate_series(1,5) i
 WHERE s.stage>=3 AND s.mastered AND ('authority:'||i||':'||(divinity.week()-date '2020-01-06'))=ANY(s.visions)
 AND NOT EXISTS(SELECT FROM divinity.thrones t WHERE t.week=divinity.week() AND (t.uid=s.uid OR t.throne=i))
 ORDER BY i LIMIT 1
$$;
REVOKE ALL ON FUNCTION divinity.gifts(divinity.souls),divinity.throne_offer(divinity.souls) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION divinity.advance_106(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; s divinity.souls; pool text[]:='{}'; offers boolean[];
 idx int; chance int; guaranteed boolean; pick text; kind text;
BEGIN
 -- Ignore the old milestone notices until a real encounter is issued.
 result:=divinity.advance_105(u,w)||jsonb_build_object('choice',false,'contract',false,'ready',false);
 BEGIN
   SELECT * INTO STRICT s FROM divinity.souls WHERE uid=u;
   IF s.last_vision>0 AND s.total-s.last_vision<3 THEN RETURN result; END IF;
   idx:=cardinality(s.choices)+1;
   IF s.total>=(ARRAY[1,8,20,45,80])[idx] THEN pool:=array_append(pool,'choose:'||idx); END IF;
   idx:=s.stage+1;
   IF s.total>=(ARRAY[3,15,50,150,500])[idx] THEN pool:=array_append(pool,'ascend:'||idx); END IF;
   IF s.patron=0 THEN
     offers:=divinity.eligible_patrons(s);
     FOR idx IN 1..5 LOOP
       IF offers[idx] AND NOT idx=ANY(s.declined) THEN pool:=array_append(pool,'pledge:'||idx); END IF;
     END LOOP;
   ELSIF NOT s.mastered AND s.total-s.pledged>=(ARRAY[5,10,7,12,20])[s.patron] THEN
     pool:=array_append(pool,'mission:'||s.patron);
   END IF;
   FOR idx IN 1..5 LOOP
     IF s.stage>=idx-1 AND s.total>=(ARRAY[5,15,50,150,500])[idx] AND NOT idx=ANY(s.pets) THEN
       pool:=array_append(pool,'pet:'||idx);
     END IF;
   END LOOP;
   IF s.stage>=3 AND s.mastered AND divinity.seat(u)=0 AND divinity.throne_offer(s) IS NULL THEN
     FOR idx IN 1..5 LOOP
       IF NOT EXISTS(SELECT FROM divinity.thrones WHERE week=divinity.week() AND throne=idx) THEN
         pool:=array_append(pool,'authority:'||idx||':'||(divinity.week()-date '2020-01-06'));
       END IF;
     END LOOP;
   END IF;
   SELECT array_agg(item) INTO pool FROM unnest(pool) item WHERE NOT item=ANY(s.visions);
   IF pool IS NULL THEN RETURN result; END IF;

   -- First eligible encounter and eighth eligible roll are guaranteed.
   guaranteed:=s.last_vision=0 OR s.misses>=7;
   SELECT 20+least(10,greatest(0,stats[6]-10)/5) INTO chance FROM anomaly.build(u);
   IF NOT guaranteed AND random()*100>=chance THEN
     UPDATE divinity.souls SET misses=misses+1 WHERE uid=u;
     RETURN result;
   END IF;
   pick:=pool[1+floor(random()*cardinality(pool))::int];
   kind:=split_part(pick,':',1);
   idx:=split_part(pick,':',2)::int;
   UPDATE divinity.souls SET last_vision=total,misses=0,visions=array_append(visions,pick) WHERE uid=u;
   -- A found familiar is permanent even in quiet mode. Never replace the active companion.
   IF kind='pet' THEN
     UPDATE divinity.souls SET pets=array_append(pets,idx) WHERE uid=u;
     INSERT INTO divinity.book(uid,entry,label) VALUES(u,pick,'Encontro · '||
       (ARRAY['Lobo lunar','Fênix de âmbar','Cavaleiro das sombras','Dragão astral','Espírito celeste'])[idx]);
   END IF;
   RETURN result||jsonb_build_object('encounter',jsonb_build_object(
     'kind',kind,'id',idx,'total',s.total,'stage',s.stage,'chance',chance,'guaranteed',guaranteed));
 EXCEPTION WHEN OTHERS THEN
   RAISE WARNING 'Divine encounter deferred (%)',SQLSTATE;
   RETURN result;
 END;
END $$;
REVOKE ALL ON FUNCTION divinity.advance_106(uuid,uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Preserve the existing transaction, permanent choices, history, costs and unique seats.
ALTER FUNCTION public.divine_system(text,int,uuid) SET SCHEMA divinity;
REVOKE ALL ON FUNCTION divinity.divine_system(text,int,uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.divine_system(op text DEFAULT 'hub',n int DEFAULT 0,work uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); s divinity.souls; receipt text; result jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sessão necessária'; END IF;
 IF op='summon' THEN RAISE EXCEPTION 'Familiares são encontrados durante a leitura'; END IF;
 IF op IN ('pledge','decline','choose','ascend','mission','authority') THEN
   SELECT * INTO s FROM divinity.souls WHERE uid=u FOR UPDATE;
   IF NOT FOUND OR n IS NULL THEN RAISE EXCEPTION 'Encontro indisponível'; END IF;
   IF op='authority' THEN
     IF n IS DISTINCT FROM divinity.throne_offer(s) THEN
       RAISE EXCEPTION 'Convite de trono indisponível';
     END IF;
   ELSE
     receipt:=CASE WHEN op IN ('pledge','decline') THEN 'pledge:'||n
                   WHEN op='choose' THEN 'choose:'||(n/10)
                   WHEN op='mission' THEN 'mission:'||s.patron
                   ELSE 'ascend:'||n END;
     IF NOT (receipt=ANY(s.visions)) OR (op='mission' AND n NOT IN (0,s.patron)) THEN
       RAISE EXCEPTION 'Aguarde o encontro durante a leitura';
     END IF;
   END IF;
 END IF;
 result:=divinity.divine_system(op,n,work);
 IF op IN ('portal','work','world') THEN RETURN result; END IF;
 SELECT * INTO s FROM divinity.souls WHERE uid=u;
 RETURN result||jsonb_build_object('throne_offer',divinity.throne_offer(s));
END $$;
REVOKE ALL ON FUNCTION public.divine_system(text,int,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.divine_system(text,int,uuid) TO authenticated;
