-- A second, unique encounter. The finale and its contribution ledger stay intact.
ALTER TABLE anomaly.events ADD COLUMN supreme boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX anomaly_one_supreme ON anomaly.events(supreme) WHERE supreme;
ALTER TABLE anomaly.events DROP CONSTRAINT events_check,
  ADD CONSTRAINT events_check CHECK (next_at>ends_at OR
    (supreme AND ends_at='infinity' AND next_at='infinity'));
CREATE TABLE anomaly.revelations (
  uid uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE anomaly.revelations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON anomaly.revelations FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Release the schedule on victory or explicit admin intervention. Never use
-- a client timer to end the fight. Preserve the existing minimum interval.
CREATE FUNCTION anomaly.finish_supreme() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  NEW.ends_at:=now();
  NEW.next_at:=greatest(NEW.started_at+interval '24 hours',
    now()+CASE WHEN (SELECT mode FROM anomaly.schedule)='weekly'
               THEN interval '7 days' ELSE interval '24 hours' END);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION anomaly.finish_supreme() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER supreme_defeat BEFORE UPDATE OF hp,cancelled ON anomaly.events
  FOR EACH ROW WHEN (OLD.supreme AND OLD.hp>0 AND NOT OLD.cancelled AND (NEW.hp=0 OR NEW.cancelled))
  EXECUTE FUNCTION anomaly.finish_supreme();
--> statement-breakpoint
-- The old finale opener expects the finale to be the most recent row on Dec 30.
ALTER FUNCTION anomaly.open_event(boolean,text) RENAME TO open_before_supreme;
CREATE FUNCTION anomaly.open_event(manual boolean,chosen text DEFAULT NULL) RETURNS anomaly.events
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e anomaly.events;
BEGIN
  SELECT * INTO e FROM anomaly.events WHERE supreme;
  IF FOUND AND ((e.hp>0 AND NOT e.cancelled) OR now()<'2026-12-31 00:00 America/Sao_Paulo'::timestamptz) THEN
    IF manual THEN RAISE EXCEPTION 'Janela reservada para o confronto supremo'; END IF;
    RETURN e;
  END IF;
  RETURN anomaly.open_before_supreme(manual,chosen);
END $$;
REVOKE ALL ON FUNCTION anomaly.open_event(boolean,text) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Infinity cannot be subtracted from now(). Keep the existing claim transaction.
CREATE OR REPLACE FUNCTION anomaly.eternal_anomaly(p_claim int DEFAULT NULL) RETURNS jsonb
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
    'endsAt',e.ends_at,'refresh',CASE WHEN e.supreme THEN 45 ELSE ceil(extract(epoch FROM
      (CASE WHEN e.hp>0 AND e.ends_at>now() THEN e.ends_at ELSE e.next_at END - now()))) END,
    'damage',coalesce(mine.damage,0),'hits',coalesce(mine.hits,0),'claimed',coalesce(mine.claimed,false),
    'pending',coalesce(pending,'[]'));
END $$;
--> statement-breakpoint
-- Reuse the ordinary status request. Never start a battle just by viewing it.
CREATE OR REPLACE FUNCTION public.eternal_anomaly(p_claim int DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; e anomaly.events; offer boolean;
BEGIN
 result:=anomaly.eternal_anomaly(p_claim);
 IF result->>'id' IS NULL THEN RETURN jsonb_build_object('state','idle','pending','[]'::jsonb,'refresh',120,'season',1); END IF;
 SELECT * INTO e FROM anomaly.events WHERE id=(result->>'id')::int;
 offer:=CASE WHEN e.supreme THEN e.hp>0 AND NOT e.cancelled
   ELSE result->>'state'<>'active' AND NOT EXISTS(SELECT FROM anomaly.events WHERE supreme)
     AND EXISTS(SELECT FROM anomaly.events WHERE finale AND hp=0 AND NOT cancelled) END;
 RETURN result||jsonb_build_object('season',1,'tier',e.tier,'cancelled',e.cancelled,
   'supreme',e.supreme,'summon',offer AND NOT EXISTS(SELECT FROM anomaly.revelations WHERE uid=auth.uid()),
   'refresh',CASE WHEN result->>'state'='active' THEN (result->>'refresh')::int ELSE 120 END);
END $$;
--> statement-breakpoint
CREATE FUNCTION public.awaken_supreme() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); e anomaly.events; previous int; credit int;
BEGIN
  IF u IS NULL OR NOT EXISTS (SELECT FROM public.profiles WHERE id=u) THEN
    RAISE EXCEPTION 'Login necessário' USING ERRCODE='42501';
  END IF;
  SELECT id INTO previous FROM anomaly.events WHERE finale AND hp=0 AND NOT cancelled;
  IF previous IS NULL THEN RAISE EXCEPTION 'A batalha final ainda não foi vencida'; END IF;
  SELECT * INTO e FROM anomaly.events WHERE supreme;
  IF NOT FOUND THEN
    PERFORM pg_advisory_xact_lock(95001,95);
    SELECT * INTO e FROM anomaly.events WHERE supreme;
    IF NOT FOUND THEN
      IF EXISTS(SELECT FROM anomaly.events WHERE hp>0 AND NOT cancelled AND ends_at>now()) THEN
        RAISE EXCEPTION 'Há outra batalha em andamento';
      END IF;
      INSERT INTO anomaly.events(boss,started_at,ends_at,next_at,maximum,hp,prize,tier,supreme)
      VALUES('Nêmesis, o Devorador Divino',now(),'infinity','infinity',300000,300000,20,4,true)
      RETURNING * INTO e;
    END IF;
  END IF;
  IF e.cancelled OR e.hp=0 THEN RAISE EXCEPTION 'Confronto supremo encerrado'; END IF;
  INSERT INTO anomaly.revelations(uid) VALUES(u) ON CONFLICT DO NOTHING;
  -- Existing participants get their real, outstanding prize through the original
  -- idempotent claim path. A reveal never awards the new boss's prize.
  SELECT encounter INTO credit FROM anomaly.contributions
    WHERE encounter=previous AND uid=u AND NOT claimed;
  RETURN public.eternal_anomaly(credit);
END $$;
REVOKE ALL ON FUNCTION public.awaken_supreme() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.awaken_supreme() TO authenticated;
--> statement-breakpoint
-- Same five phases, penalties and divine aid as 0104. Only the original
-- finale counts towards the launch bonuses, so keep its flag exclusive.
CREATE OR REPLACE FUNCTION public.ask_divine_aid(p_encounter int, p_hit int)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE aid int;
BEGIN
  UPDATE anomaly.contributions c SET prayed=true
  WHERE c.uid=auth.uid() AND c.encounter=p_encounter AND c.hits=p_hit AND c.divine_loss>0
    AND EXISTS (SELECT FROM anomaly.events e WHERE e.id=c.encounter AND (e.finale OR e.supreme)
      AND NOT e.cancelled AND e.hp>0 AND e.started_at<=now() AND e.ends_at>now())
  RETURNING divine_loss INTO aid;
  RETURN coalesce(aid,0);
END $$;
REVOKE ALL ON FUNCTION public.ask_divine_aid(int,int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ask_divine_aid(int,int) TO authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION anomaly.strike(u uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e anomaly.events; previous int; dealt int; remaining int; hit jsonb; phase int;
  aid int:=0; loss int:=0; guarded int; before_aid int;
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
REVOKE ALL ON FUNCTION anomaly.strike(uuid) FROM PUBLIC,anon,authenticated;
