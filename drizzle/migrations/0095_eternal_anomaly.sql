-- A global encounter, opened on demand. No client clock, cron or combat loop.
CREATE SCHEMA anomaly;
REVOKE ALL ON SCHEMA anomaly FROM PUBLIC, anon, authenticated;
CREATE TABLE anomaly.events (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  boss text NOT NULL,
  ends_at timestamptz NOT NULL,
  next_at timestamptz NOT NULL CHECK (next_at > ends_at),
  maximum integer NOT NULL CHECK (maximum > 0),
  hp integer NOT NULL CHECK (hp BETWEEN 0 AND maximum),
  fighters integer NOT NULL DEFAULT 0,
  prize integer NOT NULL CHECK (prize BETWEEN 10 AND 20)
);
CREATE TABLE anomaly.contributions (
  uid uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  encounter integer REFERENCES anomaly.events(id),
  hits integer NOT NULL,
  damage integer NOT NULL,
  claimed boolean NOT NULL DEFAULT false,
  PRIMARY KEY(uid,encounter)
);
ALTER TABLE anomaly.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE anomaly.contributions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA anomaly FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE FUNCTION anomaly.current_event() RETURNS anomaly.events
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e anomaly.events; life int; today date; names text[];
BEGIN
  SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
  IF e.next_at > now() THEN RETURN e; END IF;
  -- Serialize only the first request after a cooldown, then recheck.
  PERFORM pg_advisory_xact_lock(95001,95);
  SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
  IF e.next_at > now() THEN RETURN e; END IF;
  today := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  -- Roughly 70% of a typical day at 12 damage per chapter. Snapshot once.
  SELECT greatest(100,round(count(*) * 1.2))::int INTO life
    FROM public.chapter_reads WHERE read_on >= today-7 AND read_on < today;
  names := array_remove(ARRAY['Varkhos, o Devorador de Páginas','Névara, a Voz do Vazio',
    'Orun, o Último Carrasco','Nix, a Senhora do Eclipse'],e.boss);
  INSERT INTO anomaly.events(boss,ends_at,next_at,maximum,hp,prize)
  VALUES (names[1+floor(random()*cardinality(names))::int], now()+interval '24 hours',
    now()+interval '96 hours'+random()*interval '72 hours', life,life,10+floor(random()*11)::int)
  RETURNING * INTO e;
  RETURN e;
END $$;
REVOKE ALL ON FUNCTION anomaly.current_event() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE FUNCTION anomaly.strike(u uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE
  e anomaly.events; previous int; skill text; raw_damage int; dealt int; remaining int;
BEGIN
  e := anomaly.current_event();
  IF e.hp=0 OR e.ends_at<=now() THEN RETURN NULL; END IF;
  SELECT hits INTO previous FROM anomaly.contributions WHERE uid=u AND encounter=e.id;
  -- Rotate the player's actual build. Without a loadout, use learned techniques.
  WITH available AS (
    SELECT c.label, c.code, c.boost, (h.learned->>c.code)::int AS lvl,
      array_position(h.equipped,c.code) AS slot
    FROM system_v2.heroes h JOIN system_v2.catalog c ON h.learned ? c.code
    LEFT JOIN public.rpg_players p ON p.player=h.owner_id
    WHERE h.owner_id=u AND c.school IS NOT NULL
      AND (c.kind<>'exclusive' OR c.school=p.role_name)
  ), eligible AS (
    SELECT * FROM available WHERE slot IS NOT NULL OR NOT EXISTS
      (SELECT FROM available WHERE slot IS NOT NULL)
  )
  SELECT label, 8+boost+lvl INTO skill,raw_damage FROM eligible
    ORDER BY slot,code OFFSET (coalesce(previous,0) % greatest(1,(SELECT count(*) FROM eligible))) LIMIT 1;

  -- Serialize the last hit. The reader RPC already enforces one insert per new chapter.
  SELECT hp INTO remaining FROM anomaly.events WHERE id=e.id AND hp>0 AND ends_at>now() FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  dealt := least(remaining,coalesce(raw_damage,10));
  INSERT INTO anomaly.contributions AS a(uid,encounter,hits,damage) VALUES(u,e.id,1,dealt)
    ON CONFLICT(uid,encounter) DO UPDATE SET hits=a.hits+1,damage=a.damage+excluded.damage
    RETURNING hits INTO previous;
  UPDATE anomaly.events SET hp=hp-dealt,fighters=fighters+(previous=1)::int WHERE id=e.id;
  RETURN jsonb_build_object('id',e.id,'boss',e.boss,'skill',coalesce(skill,'Pulso de Leitura'),
    'damage',dealt,'hp',remaining-dealt,'maximum',e.maximum);
END $$;
REVOKE ALL ON FUNCTION anomaly.strike(uuid) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- Only the authenticated, validated chapter path can deal damage.
ALTER FUNCTION public.record_chapter_read_with_rewards(uuid) SET SCHEMA anomaly;
REVOKE ALL ON FUNCTION anomaly.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; hit jsonb;
BEGIN
  result := anomaly.record_chapter_read_with_rewards(p_chapter);
  IF result->>'valid'='true' AND result->>'chapter_added'='true' THEN
    BEGIN
      hit := anomaly.strike(auth.uid());
      IF hit IS NOT NULL THEN result:=result||jsonb_build_object('anomaly_hit',hit); END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Anomaly hit skipped (%)',SQLSTATE;
    END;
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.eternal_anomaly(p_claim int DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); e anomaly.events; award anomaly.events; mine anomaly.contributions; pending jsonb;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Login necessário'; END IF;
  IF p_claim IS NOT NULL THEN
    SELECT * INTO award FROM anomaly.events WHERE id=p_claim AND hp=0;
    IF NOT FOUND THEN RAISE EXCEPTION 'Vitória indisponível'; END IF;
    UPDATE anomaly.contributions SET claimed=true WHERE uid=u AND encounter=p_claim AND NOT claimed;
    IF FOUND THEN
      IF public.coins_apply(u,award.prize,'event','Anomalia Eterna · '||award.boss,
        'anomaly:'||p_claim||':'||u,NULL,NULL) IS NULL THEN RAISE EXCEPTION 'Crédito duplicado'; END IF;
    ELSIF NOT EXISTS (SELECT FROM anomaly.contributions WHERE uid=u AND encounter=p_claim) THEN
      RAISE EXCEPTION 'Participação necessária';
    END IF;
  END IF;
  e := anomaly.current_event();
  SELECT * INTO mine FROM anomaly.contributions WHERE uid=u AND encounter=e.id;
  SELECT jsonb_agg(jsonb_build_object('id',b.id,'boss',b.boss,'coins',b.prize) ORDER BY b.id DESC)
    INTO pending FROM anomaly.contributions a JOIN anomaly.events b ON b.id=a.encounter
    WHERE a.uid=u AND NOT a.claimed AND b.hp=0;
  RETURN jsonb_build_object('id',e.id,'boss',e.boss,'maximum',e.maximum,'hp',e.hp,'fighters',e.fighters,
    'state',CASE WHEN e.hp=0 THEN 'won' WHEN e.ends_at<=now() THEN 'lost' ELSE 'active' END,
    'endsAt',e.ends_at,'refresh',ceil(extract(epoch FROM
      (CASE WHEN e.hp>0 AND e.ends_at>now() THEN e.ends_at ELSE e.next_at END - now()))),
    'damage',coalesce(mine.damage,0),'hits',coalesce(mine.hits,0),'claimed',coalesce(mine.claimed,false),
    'pending',coalesce(pending,'[]'));
END $$;
REVOKE ALL ON FUNCTION public.eternal_anomaly(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.eternal_anomaly(int) TO authenticated;
