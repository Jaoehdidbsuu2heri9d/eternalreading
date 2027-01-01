-- Keep the live boss, maximum HP, contributions and existing prize transaction.
ALTER TABLE anomaly.events ADD COLUMN spear_phase boolean NOT NULL DEFAULT false
  CHECK (NOT spear_phase OR supreme);
CREATE TABLE anomaly.spear_pacts (
  encounter int NOT NULL REFERENCES anomaly.events(id) ON DELETE CASCADE,
  uid uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY(encounter,uid)
);
ALTER TABLE anomaly.spear_pacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON anomaly.spear_pacts FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.eternal_anomaly(p_claim int DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; u uuid:=auth.uid(); boss anomaly.events;
BEGIN
 result:=divinity.status_v3(p_claim);
 SELECT * INTO boss FROM anomaly.events WHERE supreme AND spear_phase AND NOT cancelled;
 IF FOUND THEN
   IF boss.hp>0 AND boss.ends_at>now() AND boss.id=(result->>'id')::int THEN
     result:=result||jsonb_build_object('summon',false,'spear',CASE WHEN EXISTS(
       SELECT FROM anomaly.spear_pacts WHERE encounter=boss.id AND uid=u
     ) THEN 'armed' ELSE 'breach' END);
   ELSIF boss.hp=0 AND EXISTS(SELECT FROM anomaly.contributions WHERE encounter=boss.id AND uid=u) THEN
     -- Keep the scene accessible to participants even after the next encounter.
     result:=result||jsonb_build_object('spearVictory',boss.id);
   END IF;
 END IF;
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
DECLARE immortal boolean; breach boolean; e anomaly.events; previous int; dealt int; remaining int; hit jsonb; phase int;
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
  -- Recheck under the existing combat lock, including for simultaneous last hits.
  SELECT hp,spear_phase INTO remaining,immortal FROM anomaly.events WHERE id=e.id AND hp>0 AND ends_at>now() AND NOT cancelled FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF immortal AND NOT EXISTS (SELECT FROM anomaly.spear_pacts WHERE uid=u AND encounter=e.id) THEN
    RETURN jsonb_build_object('id',e.id,'boss',e.boss,'phase',5,'skill',hit->>'skill',
      'hp',remaining,'maximum',e.maximum,'damage',0,'spear','breach');
  END IF;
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
  -- One seal point keeps the original event, schedule and victory ledger open.
  -- Only a new validated chapter after a pact can pierce the seal.
  breach:=e.supreme AND NOT immortal AND dealt=remaining;
  UPDATE anomaly.events SET hp=CASE WHEN breach THEN 1 WHEN immortal THEN 0 ELSE hp-dealt END,
    spear_phase=immortal OR breach,fighters=fighters+(previous=1)::int WHERE id=e.id
    RETURNING hp INTO remaining;
  IF breach THEN hit:=hit||jsonb_build_object('spear','breach'); END IF;
  IF immortal THEN hit:=hit||jsonb_build_object('spear','victory'); END IF;
  IF loss>0 THEN hit:=hit||jsonb_build_object('divineLoss',loss,'hitNumber',previous); END IF;
  IF dealt>before_aid THEN hit:=hit||jsonb_build_object('divineAid',dealt-before_aid); END IF;
  RETURN (hit-'raw')||jsonb_build_object('id',e.id,'boss',e.boss,'phase',phase,'damage',dealt,'hp',remaining,'maximum',e.maximum);
END $$;
--> statement-breakpoint
CREATE FUNCTION public.accept_creator_spear(p_encounter int) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid();
BEGIN
  IF u IS NULL OR NOT EXISTS (SELECT FROM public.profiles WHERE id=u) THEN
    RAISE EXCEPTION 'Login necessário' USING ERRCODE='42501';
  END IF;
  PERFORM 1 FROM anomaly.events WHERE id=p_encounter AND supreme AND spear_phase
    AND NOT cancelled AND hp>0 AND started_at<=now() AND ends_at>now() FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'O pacto não está disponível'; END IF;
  INSERT INTO anomaly.spear_pacts(encounter,uid) VALUES(p_encounter,u) ON CONFLICT DO NOTHING;
  RETURN public.eternal_anomaly();
END $$;
REVOKE ALL ON FUNCTION public.accept_creator_spear(int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.accept_creator_spear(int) TO authenticated;
