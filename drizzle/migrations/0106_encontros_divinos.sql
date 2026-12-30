-- Only the validated chapter path calls advance, under the reader's soul lock.
ALTER TABLE divinity.souls
 ADD COLUMN visions text[] NOT NULL DEFAULT '{}',
 ADD COLUMN last_vision int NOT NULL DEFAULT 0,
 ADD COLUMN misses int NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER FUNCTION divinity.advance(uuid,uuid) RENAME TO advance_105;
--> statement-breakpoint
CREATE FUNCTION divinity.advance(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; s divinity.souls; pool text[]:='{}'; offers boolean[];
 idx int; chance int; guaranteed boolean; pick text; kind text;
BEGIN
 result:=divinity.advance_105(u,w);
 BEGIN
   SELECT * INTO STRICT s FROM divinity.souls WHERE uid=u;
   IF s.last_vision>0 AND s.total-s.last_vision<3 THEN RETURN result; END IF;
   idx:=cardinality(s.choices)+1;
   IF s.total>=(ARRAY[1,8,20,45,80])[idx] THEN pool:=array_append(pool,'choose:'||idx); END IF;
   idx:=s.stage+1;
   IF s.total>=(ARRAY[3,15,50,150,500])[idx] THEN pool:=array_append(pool,'ascend:'||idx); END IF;
   IF s.patron=0 THEN
     offers:=divinity.gifts(s);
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
REVOKE ALL ON FUNCTION divinity.advance(uuid,uuid) FROM PUBLIC,anon,authenticated;
