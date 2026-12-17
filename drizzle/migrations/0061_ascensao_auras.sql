-- One source for the reading milestones shown to owners and evaluated by the server.
CREATE FUNCTION public.aura_milestones() RETURNS integer[] LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT ARRAY[0,50,150,500,1000,2500]
$$;
REVOKE ALL ON FUNCTION public.aura_milestones() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.aura_milestones() TO authenticated;
ALTER TABLE public.cosmetic_collections
 ADD COLUMN work_id uuid REFERENCES public.manga(id) ON DELETE SET NULL,
 ADD COLUMN required_slots text[] CHECK (required_slots IS NULL OR (
   cardinality(required_slots) BETWEEN 2 AND 8 AND
   required_slots <@ ARRAY['frame','effect','badge','banner','title','border','theme','background']::text[]));
CREATE INDEX collection_work_idx ON public.cosmetic_collections(work_id) WHERE work_id IS NOT NULL;
GRANT UPDATE(work_id,required_slots) ON public.cosmetic_collections TO authenticated;
CREATE FUNCTION public.check_collection_art() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.work_id IS NOT NULL AND NOT EXISTS(SELECT FROM public.manga
   WHERE id=NEW.work_id AND published AND deleted_at IS NULL) THEN RAISE EXCEPTION 'invalid work'; END IF;
 IF NEW.required_slots IS NOT NULL AND cardinality(NEW.required_slots)<>(SELECT count(DISTINCT k)
   FROM unnest(NEW.required_slots) k) THEN RAISE EXCEPTION 'duplicate slot'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.check_collection_art() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER check_collection_art BEFORE INSERT OR UPDATE OF work_id,required_slots
 ON public.cosmetic_collections FOR EACH ROW EXECUTE FUNCTION public.check_collection_art();
CREATE OR REPLACE FUNCTION public.atelier_sets() RETURNS TABLE(slug text,name text,accent text,kinds text[])
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT g.slug,g.name,g.accent,coalesce(g.required_slots,array_agg(DISTINCT c.kind ORDER BY c.kind))
 FROM public.cosmetic_collections g JOIN public.cosmetics c ON c.collection_slug=g.slug
 WHERE g.active AND c.active GROUP BY g.slug,g.name,g.accent,g.required_slots
 HAVING count(DISTINCT c.kind)>=2 AND (g.required_slots IS NULL OR g.required_slots <@ array_agg(c.kind::text))
$$;
--> statement-breakpoint
-- The first five stages of the two original companions stay unlocked as before.
CREATE FUNCTION public.frame_rank(p_reader uuid,p_slug text) RETURNS integer
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 WITH limits AS (SELECT CASE
  WHEN p_slug IN ('ascensao-dragon','ascensao-phoenix') THEN ARRAY[0,10,100,500,1000]
  WHEN p_slug IN ('aura-shadow','aura-ruby','aura-divine','aura-void','aura-phoenix','aura-swords') THEN public.aura_milestones()
  ELSE NULL END AS marks)
 SELECT count(*)::integer-1 FROM unnest((SELECT marks FROM limits)) threshold WHERE threshold<=
  (SELECT count(*) FROM (SELECT FROM public.chapter_reads WHERE user_id=p_reader
    LIMIT (SELECT max(m) FROM unnest((SELECT marks FROM limits)) m)) q)
$$;
REVOKE ALL ON FUNCTION public.frame_rank(uuid,text) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.equipped_frame_stage(p_reader uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT least(public.frame_rank(p_reader,c.slug),(u.frame_tuning->>'stage')::integer)
 FROM public.user_cosmetics u JOIN public.cosmetics c ON c.id=u.cosmetic_id
 WHERE auth.uid() IS NOT NULL AND u.user_id=p_reader AND u.equipped AND c.active AND c.kind='frame'
$$;
CREATE OR REPLACE FUNCTION public.valid_frame_tuning(t jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT t IS NULL OR coalesce(jsonb_typeof(t)='object'
  AND t-ARRAY['color','speed','intensity','stage']::text[]='{}'::jsonb
  AND (t->'color'='null'::jsonb OR t->>'color' ~ '^#[a-fA-F0-9]{6}$')
  AND jsonb_typeof(t->'speed')='number' AND (t->>'speed')::numeric BETWEEN 0.5 AND 1.5
  AND jsonb_typeof(t->'intensity')='number' AND (t->>'intensity')::numeric BETWEEN 0 AND 1
  AND (NOT t?'stage' OR (jsonb_typeof(t->'stage')='number' AND t->>'stage' ~ '^[0-5]$')),false)
$$;
-- Validate the full selection, including items already equipped. Never auto-grant.
CREATE FUNCTION public.check_aura_outfit(p_items uuid[],p_tuning jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); sku text;
BEGIN
 IF uid IS NULL OR p_items IS NULL OR cardinality(p_items) NOT BETWEEN 1 AND 8 OR array_ndims(p_items)<>1
    OR NOT public.valid_frame_tuning(p_tuning) THEN RAISE EXCEPTION 'invalid tuning'; END IF;
 IF cardinality(p_items)<>(SELECT count(DISTINCT c.kind) FROM public.user_cosmetics u
  JOIN public.cosmetics c ON c.id=u.cosmetic_id JOIN public.profiles p ON p.id=u.user_id
  WHERE u.user_id=uid AND c.active AND c.id=ANY(p_items) AND p.level>=c.required_level
   AND (c.keep_after_plan OR array_position(ARRAY['free','eternal','eternal_sunshine'],p.plan::text)
    >=array_position(ARRAY['free','eternal','eternal_sunshine'],c.required_plan::text)))
   THEN RAISE EXCEPTION 'unavailable piece'; END IF;
 IF p_tuning IS NOT NULL THEN
   SELECT slug INTO sku FROM public.cosmetics WHERE id=ANY(p_items) AND kind='frame';
   IF sku IS NULL OR (p_tuning?'stage' AND (p_tuning->>'stage')::integer>public.frame_rank(uid,sku))
     THEN RAISE EXCEPTION 'invalid stage'; END IF;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.check_aura_outfit(uuid[],jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.check_aura_outfit(uuid[],jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.tune_equipped_frame(p_frame uuid,p_tuning jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM public.check_aura_outfit(ARRAY[p_frame],p_tuning);
 UPDATE public.user_cosmetics u SET frame_tuning=p_tuning FROM public.cosmetics c WHERE
  u.user_id=auth.uid() AND u.equipped AND u.cosmetic_id=c.id AND c.id=p_frame AND c.kind='frame';
 IF NOT FOUND THEN RAISE EXCEPTION 'frame not equipped'; END IF;
END $$;
CREATE FUNCTION public.apply_aura_outfit(p_expected uuid[],p_items uuid[],p_tuning jsonb)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE frame uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,58));
 IF cardinality(p_items)>0 OR p_tuning IS NOT NULL THEN PERFORM public.check_aura_outfit(p_items,p_tuning); END IF;
 SELECT id INTO frame FROM public.cosmetics WHERE id=ANY(p_items) AND kind='frame';
 PERFORM public.save_cosmetic_outfit(p_expected,p_items);
 IF frame IS NOT NULL THEN PERFORM public.tune_equipped_frame(frame,p_tuning); END IF;
END $$;
REVOKE ALL ON FUNCTION public.apply_aura_outfit(uuid[],uuid[],jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.apply_aura_outfit(uuid[],uuid[],jsonb) TO authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.store_outfit_preset(p_name text,p_items uuid[],p_tuning jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid();
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,60));
 PERFORM public.check_aura_outfit(p_items,p_tuning);
 IF (SELECT count(*) FROM public.outfit_presets WHERE user_id=uid)>=10 THEN RAISE EXCEPTION 'preset limit'; END IF;
 INSERT INTO public.outfit_presets VALUES(uid,btrim(p_name),p_items,p_tuning);
END $$;
CREATE FUNCTION public.edit_aura_preset(p_old text,p_name text,p_copy boolean,p_items uuid[] DEFAULT NULL,p_tuning jsonb DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); saved public.outfit_presets;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,60));
 SELECT * INTO saved FROM public.outfit_presets WHERE user_id=uid AND name=p_old FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'unknown preset'; END IF;
 IF p_copy THEN
   PERFORM public.store_outfit_preset(p_name,saved.items,CASE WHEN saved.tuning IS NULL THEN NULL ELSE
    saved.tuning||jsonb_build_object('speed',least((saved.tuning->>'speed')::numeric,1.5),
      'intensity',least((saved.tuning->>'intensity')::numeric,1)) END);
 ELSIF p_items IS NULL THEN
   UPDATE public.outfit_presets SET name=btrim(p_name) WHERE user_id=uid AND name=p_old;
 ELSE
   PERFORM public.check_aura_outfit(p_items,p_tuning);
   UPDATE public.outfit_presets SET items=p_items,tuning=p_tuning,name=btrim(p_name) WHERE user_id=uid AND name=p_old;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.edit_aura_preset(text,text,boolean,uuid[],jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.edit_aura_preset(text,text,boolean,uuid[],jsonb) TO authenticated;
ALTER FUNCTION public.my_frame_atelier() RENAME TO frame_atelier_base;
CREATE FUNCTION public.my_frame_atelier() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT public.frame_atelier_base() || jsonb_build_object('thresholds',public.aura_milestones(),
 'unlisted',coalesce((SELECT jsonb_agg(w.cosmetic_id) FROM public.frame_wishes w WHERE w.user_id=auth.uid()
 AND NOT EXISTS(SELECT FROM public.cosmetics c WHERE c.id=w.cosmetic_id AND c.active AND c.in_shop)), '[]'::jsonb))
$$;
REVOKE ALL ON FUNCTION public.my_frame_atelier() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.my_frame_atelier() TO authenticated;
--> statement-breakpoint
-- Prices follow existing 0054 and 0059 tiers. Subscription awards are 500/1000 EC.
INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort,required_slots)
VALUES('ascensao-das-auras','Ascensão das Auras','Seis poderes adormecidos. Una uma moldura ao círculo astral para despertar a coroa das constelações.','original','#c5acff','#361a63',true,3,ARRAY['frame','border']);
INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT sku,'ascensao-das-auras',label,details,slot,tier,tint,'drift',
 CASE WHEN slot='frame' THEN (SELECT slug FROM public.frame_categories WHERE slug='fantasia') END,
 price,fx::jsonb,position,1,'free',true,true,'shop','keep',true FROM (VALUES
 ('aura-shadow','Monarca das Sombras','Um dragão de obsidiana acorda entre fendas violetas.','frame','mythic','#b887ff',3600,'{}',711),
 ('aura-ruby','Imperador Carmesim','Rubis racham sob a lua de sangue. Uma serpente rompe o selo.','frame','legendary','#ff335d',2400,'{}',712),
 ('aura-divine','Ascensão Divina','Penas de marfim se abrem sob a auréola de ouro.','frame','mythic','#ffcd77',3400,'{}',713),
 ('aura-void','Devorador de Universos','Uma singularidade captura estrelas em órbitas inclinadas.','frame','mythic','#85d8ff',3600,'{}',714),
 ('aura-phoenix','Fênix Imortal','A ave solar renasce das cinzas em uma espiral de fogo.','frame','legendary','#ff852e',2600,'{}',715),
 ('aura-swords','Soberano das Espadas','Espadas de jade cortam uma chuva de pétalas.','frame','legendary','#71efd0',2500,'{}',716),
 ('aura-circulo','Círculo astral','O selo das seis casas. Combine com qualquer moldura desta coleção.','border','rare','#decaff',550,'{"style":"orbit","speed":0.8,"intensity":0.8,"size":1}',717)
) AS a(sku,label,details,slot,tier,tint,price,fx,position);
NOTIFY pgrst,'reload schema';
