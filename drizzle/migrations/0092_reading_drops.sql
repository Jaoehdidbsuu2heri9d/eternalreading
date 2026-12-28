-- Each validated milestone opens one envelope. Old purchases retain their level and slots.
ALTER TABLE system_v2.catalog ADD COLUMN bundle text REFERENCES system_v2.catalog(code);
UPDATE system_v2.catalog SET rarity=8 WHERE code='abyss';
WITH packs(mantle,arts) AS (VALUES
 ('dawn',ARRAY['monarch-1','monarch-9','monarch-4']),
 ('mist',ARRAY['assassin-2','assassin-9','assassin-5']),
 ('bastion',ARRAY['paladin-1','paladin-11','paladin-5']),
 ('oracle',ARRAY['mage-4','mage-12','mage-15']),
 ('abyss',ARRAY['necromancer-3','necromancer-14','necromancer-15']),
 ('fate',ARRAY['monarch-8','monarch-14','monarch-16']),
 ('hidden',ARRAY['mage-8','mage-14','mage-17'])
)
UPDATE system_v2.catalog s SET bundle=c.code,goal=c.goal FROM packs p
JOIN system_v2.catalog c ON c.code=p.mantle WHERE s.code=ANY(p.arts);
-- Give the remaining skills distinct milestones, reserving class chapters for their packs.
WITH ranked AS (
 SELECT code,row_number() OVER(ORDER BY goal,code) pos FROM system_v2.catalog WHERE school IS NOT NULL AND bundle IS NULL
), milestones AS (
 SELECT n,row_number() OVER(ORDER BY n) pos FROM generate_series(1,249) n
 WHERE NOT EXISTS(SELECT FROM system_v2.catalog WHERE kind='class' AND goal=n)
)
UPDATE system_v2.catalog c SET goal=m.n FROM ranked r JOIN milestones m
 ON m.pos=CASE WHEN r.pos<=5 THEN r.pos ELSE 5+((r.pos-5)*237)/74 END WHERE c.code=r.code;
CREATE TABLE system_v2.drops(
 owner_id uuid REFERENCES system_v2.heroes ON DELETE CASCADE,
 milestone int NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(),
 contents jsonb NOT NULL, accepted_at timestamptz,
 PRIMARY KEY(owner_id,milestone), UNIQUE(owner_id,id)
);
ALTER TABLE system_v2.drops ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON system_v2.drops FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION system_v2.discover(u uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE h system_v2.heroes%ROWTYPE; n int; mastered boolean; latest jsonb;
BEGIN
 INSERT INTO system_v2.heroes(owner_id) VALUES(u) ON CONFLICT DO NOTHING;
 SELECT * INTO h FROM system_v2.heroes WHERE owner_id=u FOR UPDATE;
 IF h.peak>=250 AND EXISTS(SELECT FROM system_v2.drops WHERE owner_id=u AND milestone=250) THEN RETURN NULL; END IF;
 SELECT greatest(h.peak,count(*)) INTO n FROM public.chapter_reads WHERE user_id=u;
 IF n>h.peak THEN UPDATE system_v2.heroes SET peak=n WHERE owner_id=u; END IF;
 mastered:=n>=250 AND EXISTS(SELECT FROM public.reader_awakenings WHERE user_id=u AND mastery>=2);
 WITH fresh AS (
  INSERT INTO system_v2.drops(owner_id,milestone,contents)
  SELECT u,c.goal,jsonb_agg(jsonb_build_object('code',c.code,'name',c.label,'rarity',c.rarity,'kind',c.kind)
       ORDER BY (c.kind='class') DESC,c.code)
  FROM system_v2.catalog c
  WHERE (c.kind='class' OR c.school IS NOT NULL) AND c.goal<=n AND (c.goal<>250 OR mastered)
  AND NOT (h.learned ? c.code OR c.code=ANY(h.unlocked))
  AND NOT EXISTS(SELECT FROM system_v2.drops d WHERE d.owner_id=u AND d.milestone=c.goal)
  GROUP BY c.goal ON CONFLICT DO NOTHING RETURNING *
 )
 SELECT jsonb_build_object('id',id,'goal',milestone,'items',contents) INTO latest FROM fresh
 ORDER BY milestone DESC LIMIT 1;
 RETURN latest;
END $$;
REVOKE ALL ON FUNCTION system_v2.discover(uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Accept only server-issued contents. A second tap or a retry is harmless.
CREATE FUNCTION public.accept_reading_drop(p_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); items jsonb; art jsonb; h system_v2.heroes%ROWTYPE;
BEGIN
 SELECT * INTO h FROM system_v2.heroes WHERE owner_id=u FOR UPDATE;
 SELECT contents INTO items FROM system_v2.drops WHERE owner_id=u AND id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Despertar indisponível'; END IF;
 UPDATE system_v2.drops SET accepted_at=now() WHERE owner_id=u AND id=p_id AND accepted_at IS NULL;
 IF NOT FOUND THEN RETURN true; END IF;
 FOR art IN SELECT * FROM jsonb_array_elements(items) LOOP
  IF art->>'kind'='class' THEN
   IF NOT (art->>'code')=ANY(h.unlocked) THEN h.unlocked:=array_append(h.unlocked,art->>'code'); END IF;
  ELSE
   h.learned:=jsonb_build_object(art->>'code',1)||h.learned;
  END IF;
 END LOOP;
 UPDATE system_v2.heroes SET revision=revision+1,unlocked=h.unlocked,learned=h.learned WHERE owner_id=u;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.accept_reading_drop(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.accept_reading_drop(uuid) TO authenticated;
--> statement-breakpoint
-- Keep the original loadout calculation, retire direct book and scroll acquisition.
ALTER FUNCTION public.system_v2_hub(text,text,int) SET SCHEMA system_v2;
REVOKE ALL ON FUNCTION system_v2.system_v2_hub(text,text,int) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.system_v2_hub(p_action text DEFAULT 'view',p_code text DEFAULT '',p_revision int DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); sheet jsonb; waiting jsonb; pending_id uuid;
BEGIN
 IF p_action IN ('learn','awaken') THEN RAISE EXCEPTION 'Aceite a descoberta de leitura'; END IF;
 IF p_action='accept_pending' THEN
  PERFORM 1 FROM public.rpg_players WHERE player=u FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Escolha sua classe no salão.'; END IF;
  PERFORM 1 FROM system_v2.heroes WHERE owner_id=u AND revision=p_revision FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Atualize a ficha.'; END IF;
  FOR pending_id IN SELECT id FROM system_v2.drops WHERE owner_id=u AND accepted_at IS NULL LOOP
   PERFORM public.accept_reading_drop(pending_id);
  END LOOP;
  RETURN public.system_v2_hub();
 END IF;
 sheet:=system_v2.system_v2_hub(p_action,p_code,p_revision);
 -- The original mutation already returns the public view.
 IF p_action<>'view' THEN RETURN sheet; END IF;
 PERFORM system_v2.discover(u);
 SELECT jsonb_agg(jsonb_build_object('id',id,'goal',milestone,'items',contents) ORDER BY milestone DESC)
 INTO waiting FROM system_v2.drops WHERE owner_id=u AND accepted_at IS NULL;
 RETURN (sheet-'books'-'scrolls')||jsonb_build_object('pending',coalesce(waiting,'[]'));
END $$;
REVOKE ALL ON FUNCTION public.system_v2_hub(text,text,int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.system_v2_hub(text,text,int) TO authenticated;
--> statement-breakpoint
ALTER FUNCTION public.record_chapter_read_with_rewards(uuid) SET SCHEMA system_v2;
REVOKE ALL ON FUNCTION system_v2.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; reward jsonb;
BEGIN
 result:=system_v2.record_chapter_read_with_rewards(p_chapter);
 IF result->>'valid'='true' AND result->>'chapter_added'='true' THEN
  BEGIN
   reward:=system_v2.discover(auth.uid());
   IF reward IS NOT NULL THEN result:=result||jsonb_build_object('reading_drop',reward); END IF;
  EXCEPTION WHEN OTHERS THEN
   -- The next RPG visit reconciles from chapter_reads. Never roll back a confirmed read.
   RAISE WARNING 'Reading discovery deferred (%)',SQLSTATE;
  END;
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;
