-- The existing path row is locked by walk. Old replies and taint remain authoritative.
ALTER TABLE divinity.paths
 ADD COLUMN calling text,
 ADD COLUMN sovereign text,
 ADD COLUMN reign_until timestamptz,
 ADD COLUMN reign_reads int NOT NULL DEFAULT 0,
 ADD COLUMN reign_days int NOT NULL DEFAULT 0,
 ADD COLUMN reign_last date,
 ADD COLUMN reign_chain int NOT NULL DEFAULT 0,
 ADD COLUMN reign_sealed boolean NOT NULL DEFAULT false;
--> statement-breakpoint
CREATE FUNCTION divinity.sovereign_bonus(p divinity.paths) RETURNS int
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN p.reign_until>now() THEN 12+CASE p.sovereign
  WHEN 'Rei Demônio' THEN CASE WHEN p.reply='permitir' THEN 6 ELSE 0 END
  WHEN 'Santa da Aurora' THEN CASE WHEN p.reply='resistir' THEN 6 ELSE 0 END
  WHEN 'Paladino Sagrado' THEN CASE WHEN p.health>0 THEN 9 ELSE 0 END
  WHEN 'Mago Divino' THEN CASE WHEN p.steps%3=2 THEN 18 ELSE 0 END
  WHEN 'Imperador do Vazio' THEN CASE WHEN divinity.eclipse_active() THEN 15 ELSE 4 END
  ELSE 0 END ELSE 0 END
$$;
ALTER FUNCTION divinity.strength(divinity.paths) RENAME TO strength_v4;
CREATE FUNCTION divinity.strength(p divinity.paths) RETURNS int
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT divinity.strength_v4(p)+divinity.sovereign_bonus(p)
$$;
--> statement-breakpoint
-- Only the trusted reading transaction supplies the roll. There is no claim RPC.
CREATE FUNCTION divinity.coronate(u uuid,draw double precision) RETURNS text
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE p divinity.paths; total_read int; corruption int; route text; msg text; changed boolean; d date:=divinity.today();
BEGIN
 SELECT * INTO STRICT p FROM divinity.paths WHERE uid=u;
 SELECT total,taint INTO STRICT total_read,corruption FROM divinity.souls WHERE uid=u;
 route:=CASE WHEN p.reply='permitir' AND corruption>=50 THEN 'Receptáculo do Rei Demônio'
             WHEN p.reply='resistir' AND corruption<=10 THEN 'Arauto da Luz' END;
 changed:=p.calling IS DISTINCT FROM route;
 IF changed THEN
   p.calling:=route;
   msg:=CASE WHEN route IS NULL THEN 'O selo anterior se apagou. O Vazio e a magia ainda observam você.'
    ELSE 'O Sistema reconheceu sua escolha. Você se tornou '||route||'.' END;
 END IF;
 IF p.reign_until>now() THEN
   IF p.reign_sealed THEN
     IF now()>=p.reign_until-interval '720 hours' THEN
       p.reign_sealed:=false; p.reign_reads:=0; p.reign_days:=0; p.reign_last:=NULL;
       msg:='Novo ciclo de '||p.sovereign||'. A prova de permanência recomeçou.';
     END IF;
   END IF;
   IF NOT p.reign_sealed THEN
     p.reign_reads:=p.reign_reads+1;
     IF p.reign_last IS DISTINCT FROM d THEN
       p.reign_days:=p.reign_days+1; p.reign_last:=d;
     END IF;
     IF p.reign_reads>=100 AND p.reign_days>=10 THEN
       p.reign_sealed:=true; p.reign_until:=p.reign_until+interval '720 hours';
       p.reign_chain:=p.reign_chain+1;
       msg:='Juramento cumprido. Mais 30 dias de '||p.sovereign||' garantidos.';
     END IF;
   END IF;
 ELSIF total_read>=50 AND draw<0.0005 AND NOT changed THEN
   p.sovereign:=CASE WHEN route='Receptáculo do Rei Demônio' THEN 'Rei Demônio'
     WHEN route='Arauto da Luz' THEN CASE WHEN random()<0.5 THEN 'Santa da Aurora' ELSE 'Paladino Sagrado' END
     ELSE CASE WHEN random()<0.5 THEN 'Mago Divino' ELSE 'Imperador do Vazio' END END;
   p.reign_until:=now()+interval '720 hours'; p.reign_chain:=1; p.reign_sealed:=false;
   p.reign_reads:=0; p.reign_days:=0; p.reign_last:=NULL;
   msg:='O céu se curvou. Você recebeu o título de '||p.sovereign||' por 30 dias.';
   INSERT INTO divinity.headlines(owner,feat) VALUES(u,'ascendeu como '||p.sovereign) ON CONFLICT DO NOTHING;
 ELSIF p.sovereign IS NOT NULL THEN
   msg:='O reinado de '||p.sovereign||' terminou. Sua história permanece.';
   p.sovereign:=NULL; p.reign_until:=NULL; p.reign_chain:=0; p.reign_sealed:=false;
   p.reign_reads:=0; p.reign_days:=0; p.reign_last:=NULL;
 ELSIF msg IS NULL THEN RETURN NULL;
 END IF;
 UPDATE divinity.paths SET calling=p.calling,sovereign=p.sovereign,reign_until=p.reign_until,
  reign_reads=p.reign_reads,reign_days=p.reign_days,reign_last=p.reign_last,
  reign_chain=p.reign_chain,reign_sealed=p.reign_sealed,
  journal=CASE WHEN msg IS NULL THEN journal ELSE (ARRAY[msg]||journal)[1:24] END WHERE uid=u;
 RETURN msg;
END $$;
--> statement-breakpoint
ALTER FUNCTION divinity.walk(uuid,uuid,uuid,jsonb) RENAME TO walk_v4;
CREATE FUNCTION divinity.walk(u uuid,w uuid,chapter uuid,attack jsonb) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; message text;
BEGIN
 result:=divinity.walk_v4(u,w,chapter,attack);
 BEGIN
  message:=divinity.coronate(u,random());
  IF message IS NOT NULL THEN result:=result||jsonb_build_object('coronation',message); END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Coronation deferred (%)',SQLSTATE;
 END;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION divinity.walk(uuid,uuid,uuid,jsonb),divinity.coronate(uuid,double precision),
 divinity.strength(divinity.paths),divinity.sovereign_bonus(divinity.paths) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.divine_marks(p_users uuid[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_object_agg(s.uid,jsonb_build_object('stage',s.stage,'patron',s.patron,
 'pet',s.companion,'level',least(5,1+s.bond[s.companion]/10),'dark',s.taint>=50,'path',s.affinity,
 'royal',p.sovereign,'until',p.reign_until,'seat',t.throne)), '{}') FROM divinity.souls s LEFT JOIN divinity.thrones t
 ON t.uid=s.uid AND t.week=divinity.week()
 LEFT JOIN divinity.paths p ON p.uid=s.uid AND p.reign_until>now()
 WHERE auth.uid() IS NOT NULL AND s.uid=ANY(p_users) AND cardinality(p_users)<=200
$$;
