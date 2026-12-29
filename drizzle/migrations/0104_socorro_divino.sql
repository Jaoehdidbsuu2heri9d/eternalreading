-- The existing fourth-hit counter is rolled by anomaly.roll_hit. Only the
-- unguarded part can be prayed back on the following validated attack.
ALTER TABLE anomaly.contributions
  ADD COLUMN divine_loss smallint NOT NULL DEFAULT 0 CHECK (divine_loss BETWEEN 0 AND 8),
  ADD COLUMN prayed boolean NOT NULL DEFAULT false;
--> statement-breakpoint
CREATE FUNCTION public.ask_divine_aid(p_encounter int, p_hit int)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE aid int;
BEGIN
  UPDATE anomaly.contributions c SET prayed=true
  WHERE c.uid=auth.uid() AND c.encounter=p_encounter AND c.hits=p_hit AND c.divine_loss>0
    AND EXISTS (SELECT FROM anomaly.events e WHERE e.id=c.encounter AND e.finale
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
  IF e.finale THEN
    SELECT hits,CASE WHEN prayed THEN divine_loss ELSE 0 END INTO previous,aid
      FROM anomaly.contributions WHERE uid=u AND encounter=e.id FOR UPDATE;
    aid:=coalesce(aid,0);
  ELSE
    SELECT hits INTO previous FROM anomaly.contributions WHERE uid=u AND encounter=e.id;
  END IF;
  hit:=anomaly.roll_hit(u,coalesce(previous,0));
  SELECT hp INTO remaining FROM anomaly.events WHERE id=e.id AND hp>0 AND ends_at>now() AND NOT cancelled FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  phase:=CASE WHEN e.finale THEN 5-ceil(5.0*remaining/e.maximum)::int+1 WHEN remaining<=e.maximum/4 THEN 3 WHEN remaining<=e.maximum/2 THEN 2 ELSE 1 END;
  before_aid:=greatest(1,(hit->>'raw')::int + CASE phase WHEN 5 THEN 12 WHEN 4 THEN -6 WHEN 2 THEN -e.tier WHEN 3 THEN e.tier*2 ELSE 0 END);
  dealt:=least(remaining,before_aid+aid);
  guarded:=(hit->>'guard')::int;
  IF e.finale AND guarded BETWEEN 1 AND 7 AND remaining>dealt THEN loss:=8-guarded; END IF;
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
