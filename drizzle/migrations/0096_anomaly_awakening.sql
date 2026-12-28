-- Preserve existing fights, contributions and claim receipts. One clock for the whole site.
ALTER TABLE anomaly.events ADD COLUMN started_at timestamptz;
UPDATE anomaly.events SET started_at=ends_at-interval '24 hours', next_at=ends_at+interval '144 hours';
ALTER TABLE anomaly.events ALTER COLUMN started_at SET NOT NULL;
CREATE TABLE anomaly.schedule (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  mode text NOT NULL CHECK(mode IN ('weekly','daily','manual')),
  first_at timestamptz NOT NULL
);
INSERT INTO anomaly.schedule(mode,first_at) VALUES ('weekly',now()+interval '168 hours');
ALTER TABLE anomaly.schedule ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON anomaly.schedule FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION anomaly.open_event(manual boolean, chosen text DEFAULT NULL) RETURNS anomaly.events
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e anomaly.events; s anomaly.schedule; life int; today date; duration interval; cadence interval;
  names text[] := ARRAY['Varkhos, o Devorador de Páginas','Névara, a Voz do Vazio',
    'Orun, o Último Carrasco','Nix, a Senhora do Eclipse'];
BEGIN
  SELECT * INTO s FROM anomaly.schedule;
  SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
  IF NOT manual AND (s.mode='manual' OR coalesce(e.next_at,s.first_at)>now()) THEN RETURN e; END IF;
  PERFORM pg_advisory_xact_lock(95001,95);
  SELECT * INTO s FROM anomaly.schedule;
  SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
  IF NOT manual AND (s.mode='manual' OR coalesce(e.next_at,s.first_at)>now()) THEN RETURN e; END IF;
  IF e.started_at+interval '24 hours'>now() OR e.ends_at>now() THEN
    IF manual THEN RAISE EXCEPTION 'Aguarde o intervalo de 24 horas entre anomalias.'; END IF;
    RETURN e;
  END IF;
  IF chosen IS NOT NULL AND NOT chosen=ANY(names) THEN RAISE EXCEPTION 'Chefe desconhecido'; END IF;
  names := array_remove(names,e.boss);
  duration := CASE WHEN s.mode='daily' THEN interval '8 hours' ELSE interval '24 hours' END;
  cadence := CASE WHEN s.mode='daily' THEN interval '24 hours' ELSE interval '168 hours' END;
  today := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  -- Shorter daily windows require fewer chapters. Life remains fixed once announced.
  SELECT greatest(100, round(count(*) * CASE WHEN s.mode='daily' THEN 0.8 ELSE 2.4 END))::int
    INTO life FROM public.chapter_reads WHERE read_on >= today-7 AND read_on < today;
  INSERT INTO anomaly.events(boss,started_at,ends_at,next_at,maximum,hp,prize)
    VALUES(coalesce(chosen,names[1+floor(random()*cardinality(names))::int]),now(),
      now()+duration,now()+cadence,life,life,10+floor(random()*11)::int) RETURNING * INTO e;
  RETURN e;
END $$;
REVOKE ALL ON FUNCTION anomaly.open_event(boolean,text) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION anomaly.current_event() RETURNS anomaly.events
LANGUAGE sql SET search_path='' AS $$ SELECT anomaly.open_event(false) $$;
--> statement-breakpoint
CREATE FUNCTION public.admin_anomaly(p_action text DEFAULT 'view',p_value text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE e anomaly.events; s anomaly.schedule; cadence interval;
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN
    RAISE EXCEPTION 'Somente administradores' USING ERRCODE='42501';
  END IF;
  IF p_action IN ('schedule','start') THEN
    PERFORM pg_advisory_xact_lock(95001,95);
    IF p_action='schedule' THEN
      IF p_value IS NULL OR p_value NOT IN ('manual','weekly','daily') THEN RAISE EXCEPTION 'Frequência inválida'; END IF;
      cadence:= CASE WHEN p_value='daily' THEN interval '24 hours' ELSE interval '168 hours' END;
      UPDATE anomaly.schedule SET mode=p_value,first_at=now()+cadence WHERE mode<>p_value;
      IF FOUND THEN
        UPDATE anomaly.events SET next_at=greatest(ends_at+interval '1 hour',now()+cadence)
          WHERE id=(SELECT max(id) FROM anomaly.events);
      END IF;
    ELSE
      e:=anomaly.open_event(true,p_value);
    END IF;
    INSERT INTO public.admin_logs(actor_id,action,details) VALUES(auth.uid(),'anomaly_'||p_action,
      jsonb_build_object('value',p_value,'event',e.id,'boss',e.boss));
  ELSIF p_action IS DISTINCT FROM 'view' THEN RAISE EXCEPTION 'Ação inválida'; END IF;
  SELECT * INTO s FROM anomaly.schedule;
  SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
  RETURN jsonb_build_object('mode',s.mode,'boss',e.boss,'hp',e.hp,'endsAt',e.ends_at,
    'active',coalesce(e.hp>0 AND e.ends_at>now(),false),
    'availableAt',CASE WHEN e.started_at+interval '24 hours'>now() THEN e.started_at+interval '24 hours' END,
    'nextAt',CASE WHEN s.mode<>'manual' THEN coalesce(e.next_at,s.first_at) END);
END $$;
REVOKE ALL ON FUNCTION public.admin_anomaly(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_anomaly(text,text) TO authenticated;
--> statement-breakpoint
-- Retain the original claim transaction and hide the empty window before the first encounter.
ALTER FUNCTION public.eternal_anomaly(int) SET SCHEMA anomaly;
REVOKE ALL ON FUNCTION anomaly.eternal_anomaly(int) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.eternal_anomaly(p_claim int DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
  result:=anomaly.eternal_anomaly(p_claim);
  IF result->>'id' IS NULL THEN
    RETURN jsonb_build_object('state','idle','pending','[]'::jsonb,'refresh',120);
  END IF;
  IF result->>'state'<>'active' THEN RETURN result||jsonb_build_object('refresh',120); END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.eternal_anomaly(int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_anomaly(int) TO authenticated;
--> statement-breakpoint
-- Read the same bonuses as the V2 sheet without creating a character or returning the full catalog.
CREATE FUNCTION anomaly.build(u uuid) RETURNS TABLE(stats int[],role_id text,mastery int,power bigint)
LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE h system_v2.heroes; hunter hunters.stats; idx int; bonus record;
BEGIN
  SELECT * INTO h FROM system_v2.heroes WHERE owner_id=u;
  SELECT * INTO hunter FROM hunters.stats WHERE player=u;
  role_id:=hunter.role_name;
  power:=coalesce(hunter.power,0);
  mastery:=coalesce(hunter.mastery,(SELECT a.mastery FROM public.reader_awakenings a WHERE a.user_id=u AND a.active),0);
  stats:=coalesce(h.allocation,ARRAY[0,0,0,0,0,0]);
  FOR idx IN 1..6 LOOP
    stats[idx]:=stats[idx]+10+least(100,greatest(0,h.peak,hunter.n)/10);
  END LOOP;
  idx:=array_position(ARRAY['monarch','assassin','paladin','mage','necromancer'],role_id);
  IF idx IS NOT NULL THEN stats[idx]:=stats[idx]+5; END IF;
  idx:=array_position(ARRAY['blade','daggers','lance','book','katana','scythe'],hunter.weapon);
  IF idx IS NOT NULL THEN stats[idx]:=stats[idx]+6; END IF;
  FOR bonus IN SELECT c.stat,c.boost+coalesce((h.learned->>c.code)::int,(h.gear->>c.code)::int,1)-1 amount
    FROM system_v2.catalog c WHERE c.code=h.mantle OR c.code=h.worn->>c.kind OR
    (c.code=ANY(h.equipped) AND (c.kind<>'exclusive' OR c.school=role_id))
  LOOP stats[bonus.stat]:=stats[bonus.stat]+bonus.amount; END LOOP;
  RETURN NEXT;
END $$;
REVOKE ALL ON FUNCTION anomaly.build(uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION anomaly.strike(u uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE
  e anomaly.events; previous int; skill text; school text; raw_damage int; dealt int; remaining int;
  hero record; s int[]; magical boolean; critical boolean; twin boolean; special boolean;
  guard int:=0; passive text; extra text; extra_power int;
BEGIN
  e:=anomaly.current_event();
  IF e.id IS NULL OR e.hp=0 OR e.ends_at<=now() THEN RETURN NULL; END IF;
  SELECT * INTO hero FROM anomaly.build(u);
  s:=hero.stats;
  SELECT hits INTO previous FROM anomaly.contributions WHERE uid=u AND encounter=e.id;
  previous:=coalesce(previous,0);
  WITH available AS (
    SELECT c.label,c.code,c.school,c.boost,(h.learned->>c.code)::int AS lvl,
      array_position(h.equipped,c.code) AS slot
    FROM system_v2.heroes h JOIN system_v2.catalog c ON h.learned ? c.code
    WHERE h.owner_id=u AND c.school IS NOT NULL AND (c.kind<>'exclusive' OR c.school=hero.role_id)
  ), eligible AS (
    SELECT * FROM available WHERE slot IS NOT NULL OR NOT EXISTS
      (SELECT FROM available WHERE slot IS NOT NULL)
  )
  SELECT t.label,t.school,8+t.boost+t.lvl INTO skill,school,raw_damage FROM eligible t
    ORDER BY t.slot,t.code OFFSET (previous % greatest(1,(SELECT count(*) FROM eligible))) LIMIT 1;

  magical:=coalesce(school,hero.role_id,'') IN ('mage','necromancer');
  raw_damage:=coalesce(raw_damage,10)+floor(sqrt(CASE WHEN magical THEN s[4] ELSE s[1] END))::int
    +hero.mastery*2+least(12,floor(sqrt(hero.power/250.0))::int);
  passive:=CASE hero.role_id
    WHEN 'mage' THEN 'Amplificação arcana' WHEN 'assassin' THEN 'Ponto vital'
    WHEN 'paladin' THEN 'Bastião' WHEN 'necromancer' THEN 'Eco espectral'
    WHEN 'monarch' THEN 'Decreto real' END;
  IF hero.role_id='mage' AND magical THEN raw_damage:=raw_damage+3;
  ELSIF hero.role_id='monarch' AND (previous+1)%3=0 THEN raw_damage:=raw_damage+7;
  ELSIF hero.role_id IN ('mage','monarch') THEN passive:=NULL;
  END IF;
  -- Resistance absorbs the boss's counter every fourth strike. No persistent HP or point loss.
  IF (previous+1)%4=0 THEN
    guard:=least(8,1+s[3]/10+CASE WHEN hero.role_id='paladin' THEN 4 ELSE 0 END);
    raw_damage:=raw_damage-(8-guard);
  ELSIF hero.role_id='paladin' THEN passive:=NULL;
  END IF;
  critical:=random()<least(0.45,0.04+s[5]/700.0+CASE WHEN hero.role_id='assassin' THEN 0.10 ELSE 0 END);
  twin:=random()<least(0.30,0.02+s[2]/800.0);
  special:=random()<least(0.25,0.02+s[6]/900.0+CASE WHEN hero.role_id='necromancer' THEN 0.07 ELSE 0 END);
  IF critical THEN raw_damage:=raw_damage+raw_damage/2; END IF;
  IF twin THEN raw_damage:=raw_damage*2; END IF;
  IF special THEN
    SELECT c.label,c.boost+(h.learned->>c.code)::int INTO extra,extra_power
      FROM system_v2.heroes h JOIN system_v2.catalog c ON h.learned ? c.code
      WHERE h.owner_id=u AND (c.kind='ultimate' OR (c.kind='exclusive' AND c.school=hero.role_id))
      ORDER BY (c.code=ANY(h.equipped)) DESC,2 DESC,c.code LIMIT 1;
    extra:=coalesce(extra,'Pulso da Sorte');
    raw_damage:=raw_damage+coalesce(extra_power,5);
  END IF;
  SELECT hp INTO remaining FROM anomaly.events WHERE id=e.id AND hp>0 AND ends_at>now() FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  dealt:=least(remaining,raw_damage);
  INSERT INTO anomaly.contributions AS a(uid,encounter,hits,damage) VALUES(u,e.id,1,dealt)
    ON CONFLICT(uid,encounter) DO UPDATE SET hits=a.hits+1,damage=a.damage+excluded.damage
    RETURNING hits INTO previous;
  UPDATE anomaly.events SET hp=hp-dealt,fighters=fighters+(previous=1)::int WHERE id=e.id;
  RETURN jsonb_build_object('id',e.id,'boss',e.boss,'skill',coalesce(skill,'Pulso de Leitura'),
    'damage',dealt,'hp',remaining-dealt,'maximum',e.maximum,'magical',magical,'critical',critical,
    'twin',twin,'extra',extra,'guard',guard,'passive',passive,'mastery',hero.mastery,'power',hero.power);
END $$;
