-- Ateliê Eternal. Preferences are private. Public equipment carries only the
-- selected visual parameters and collectible number, never the reading count.
ALTER TABLE public.cosmetics
  ADD COLUMN edition_size integer CHECK (edition_size IS NULL OR
    (kind='frame' AND availability='limited' AND edition_size>0 AND stock IS NOT NULL
     AND sold >= 0 AND sold + stock = edition_size)),
  ADD COLUMN frame_work_id uuid REFERENCES public.manga(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX frame_work_idx ON public.cosmetics(frame_work_id) WHERE frame_work_id IS NOT NULL;
ALTER TABLE public.user_cosmetics ADD COLUMN edition_no integer CHECK (edition_no>0),
  ADD COLUMN frame_tuning jsonb;
-- A reading receipt can reveal a reader's interests. Only expose it once equipped.
CREATE POLICY manhwa_receipt_visibility ON public.user_cosmetics AS RESTRICTIVE FOR SELECT TO authenticated
  USING (source<>'manhwa' OR equipped OR user_id=(SELECT auth.uid()) OR (SELECT public.has_role(auth.uid(),'admin')));
CREATE UNIQUE INDEX frame_edition_no_idx ON public.user_cosmetics(cosmetic_id,edition_no)
  WHERE edition_no IS NOT NULL;
--> statement-breakpoint
-- opt in only NEW limited frames that have a finite print run.
CREATE FUNCTION public.lock_frame_run() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    IF NEW.kind='frame' AND NEW.in_shop AND NEW.availability='limited' AND NEW.stock>0 AND NEW.sold=0 THEN
      NEW.edition_size := NEW.stock;
    END IF;
  ELSIF OLD.edition_size IS DISTINCT FROM NEW.edition_size OR
        (OLD.edition_size IS NOT NULL AND NEW.sold < OLD.sold) THEN
    RAISE EXCEPTION 'fixed edition';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.lock_frame_run() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER lock_frame_run BEFORE INSERT OR UPDATE ON public.cosmetics
  FOR EACH ROW EXECUTE FUNCTION public.lock_frame_run();
--> statement-breakpoint
-- buy_cosmetic locks the SKU, inserts ownership, then advances sold in the SAME transaction.
-- Re-equipping uses INSERT ON CONFLICT, so retain the original serial on a conflict.
CREATE FUNCTION public.stamp_frame_number() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE issued integer;
BEGIN
  IF NOT EXISTS (SELECT FROM public.cosmetics WHERE id=NEW.cosmetic_id AND edition_size IS NOT NULL)
    THEN RETURN NEW; END IF;
  SELECT sold INTO issued FROM public.cosmetics WHERE id=NEW.cosmetic_id FOR UPDATE;
  SELECT edition_no INTO NEW.edition_no FROM public.user_cosmetics
    WHERE user_id=NEW.user_id AND cosmetic_id=NEW.cosmetic_id;
  IF NEW.edition_no IS NULL THEN
    IF NEW.source IS DISTINCT FROM 'shop' THEN RAISE EXCEPTION 'numbered edition requires shop'; END IF;
    NEW.edition_no := issued+1;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.stamp_frame_number() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER stamp_frame_number BEFORE INSERT ON public.user_cosmetics
  FOR EACH ROW EXECUTE FUNCTION public.stamp_frame_number();
--> statement-breakpoint
CREATE TABLE public.frame_wishes (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  cosmetic_id uuid NOT NULL REFERENCES public.cosmetics(id) ON DELETE CASCADE,
  PRIMARY KEY(user_id,cosmetic_id)
);
CREATE INDEX frame_wishes_cosmetic_idx ON public.frame_wishes(cosmetic_id);
ALTER TABLE public.frame_wishes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.frame_wishes FROM PUBLIC,anon,authenticated;
GRANT SELECT,DELETE,INSERT(cosmetic_id) ON public.frame_wishes TO authenticated;
CREATE POLICY wishes_owner_read ON public.frame_wishes FOR SELECT TO authenticated
  USING (user_id=(SELECT auth.uid()));
CREATE POLICY wishes_owner_delete ON public.frame_wishes FOR DELETE TO authenticated
  USING (user_id=(SELECT auth.uid()));
CREATE POLICY wishes_owner_add ON public.frame_wishes FOR INSERT TO authenticated
  WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS
    (SELECT FROM public.cosmetics WHERE id=cosmetic_id AND active AND (in_shop OR kind='frame')));
--> statement-breakpoint
CREATE TABLE public.outfit_presets (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (name=btrim(name) AND length(name) BETWEEN 1 AND 32),
  items uuid[] NOT NULL CHECK (cardinality(items) BETWEEN 1 AND 8),
  tuning jsonb,
  PRIMARY KEY(user_id,name)
);
ALTER TABLE public.outfit_presets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.outfit_presets FROM PUBLIC,anon,authenticated;
GRANT SELECT,DELETE ON public.outfit_presets TO authenticated;
CREATE POLICY preset_owner_read ON public.outfit_presets FOR SELECT TO authenticated
  USING (user_id=(SELECT auth.uid()));
CREATE POLICY preset_owner_delete ON public.outfit_presets FOR DELETE TO authenticated
  USING (user_id=(SELECT auth.uid()));
--> statement-breakpoint
CREATE FUNCTION public.valid_frame_tuning(t jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
  SELECT t IS NULL OR coalesce(
    jsonb_typeof(t)='object' AND t - ARRAY['color','speed','intensity']::text[]='{}'::jsonb
    AND (t->'color'='null'::jsonb OR t->>'color' ~ '^#[a-fA-F0-9]{6}$')
    AND jsonb_typeof(t->'speed')='number' AND (t->>'speed')::numeric BETWEEN 0.5 AND 2
    AND jsonb_typeof(t->'intensity')='number' AND (t->>'intensity')::numeric BETWEEN 0.25 AND 1.5, false)
$$;
REVOKE ALL ON FUNCTION public.valid_frame_tuning(jsonb) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.store_outfit_preset(p_name text,p_items uuid[],p_tuning jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR p_name IS NULL OR p_items IS NULL OR array_ndims(p_items)<>1
     OR cardinality(p_items) NOT BETWEEN 1 AND 8 OR NOT public.valid_frame_tuning(p_tuning)
    THEN RAISE EXCEPTION 'invalid preset'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,60));
  IF (SELECT count(*) FROM public.outfit_presets WHERE user_id=uid)>=8 THEN RAISE EXCEPTION 'preset limit'; END IF;
  IF cardinality(p_items)<>(SELECT count(DISTINCT c.kind) FROM public.user_cosmetics u
    JOIN public.cosmetics c ON c.id=u.cosmetic_id WHERE u.user_id=uid AND c.active AND c.id=ANY(p_items))
    THEN RAISE EXCEPTION 'unavailable piece'; END IF;
  INSERT INTO public.outfit_presets VALUES(uid,btrim(p_name),p_items,p_tuning);
END $$;
REVOKE ALL ON FUNCTION public.store_outfit_preset(text,uuid[],jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.store_outfit_preset(text,uuid[],jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.tune_equipped_frame(p_frame uuid,p_tuning jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.valid_frame_tuning(p_tuning) THEN RAISE EXCEPTION 'invalid tuning'; END IF;
  UPDATE public.user_cosmetics u SET frame_tuning=p_tuning FROM public.cosmetics c
    WHERE u.user_id=auth.uid() AND u.equipped AND u.cosmetic_id=c.id
    AND c.id=p_frame AND c.active AND c.kind='frame';
  IF NOT FOUND THEN RAISE EXCEPTION 'frame not equipped'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.tune_equipped_frame(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tune_equipped_frame(uuid,jsonb) TO authenticated;
CREATE FUNCTION public.apply_styled_outfit(p_expected uuid[],p_items uuid[],p_frame uuid,p_tuning jsonb)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
  PERFORM public.save_cosmetic_outfit(p_expected,p_items);
  IF NOT coalesce(p_frame=ANY(p_items),false) THEN RAISE EXCEPTION 'wrong frame'; END IF;
  PERFORM public.tune_equipped_frame(p_frame,p_tuning);
END $$;
REVOKE ALL ON FUNCTION public.apply_styled_outfit(uuid[],uuid[],uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.apply_styled_outfit(uuid[],uuid[],uuid,jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.my_frame_atelier() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
  SELECT jsonb_build_object(
    'reads',(SELECT count(*) FROM public.chapter_reads WHERE user_id=auth.uid()),
    'wishes',coalesce((SELECT jsonb_agg(cosmetic_id) FROM public.frame_wishes WHERE user_id=auth.uid()),'[]'),
    'presets',coalesce((SELECT jsonb_agg(jsonb_build_object('name',name,'items',items,'tuning',tuning) ORDER BY name)
      FROM public.outfit_presets WHERE user_id=auth.uid()),'[]'),
    'frames',coalesce((SELECT jsonb_object_agg(cosmetic_id,jsonb_build_object('number',edition_no,'tuning',frame_tuning))
      FROM public.user_cosmetics WHERE user_id=auth.uid() AND (edition_no IS NOT NULL OR frame_tuning IS NOT NULL)),'{}')
  ) WHERE auth.uid() IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.my_frame_atelier() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.my_frame_atelier() TO authenticated;
--> statement-breakpoint
-- Bound the index scan and disclose only the public artwork stage.
CREATE FUNCTION public.equipped_frame_stage(p_reader uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT CASE WHEN n>=1000 THEN 4 WHEN n>=500 THEN 3 WHEN n>=100 THEN 2 WHEN n>=10 THEN 1 ELSE 0 END
    FROM (SELECT count(*) n FROM (SELECT 1 FROM public.chapter_reads WHERE user_id=p_reader LIMIT 1000) r) s
    WHERE auth.uid() IS NOT NULL AND EXISTS (SELECT FROM public.user_cosmetics u JOIN public.cosmetics c
      ON c.id=u.cosmetic_id WHERE u.user_id=p_reader AND u.equipped AND c.active
      AND c.slug IN ('ascensao-dragon','ascensao-phoenix'))
$$;
REVOKE ALL ON FUNCTION public.equipped_frame_stage(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.equipped_frame_stage(uuid) TO authenticated;
--> statement-breakpoint
-- Every active collection declares one slot per DISTINCT category, regardless of variants.
CREATE FUNCTION public.atelier_sets() RETURNS TABLE(slug text,name text,accent text,kinds text[])
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
  SELECT g.slug,g.name,g.accent,array_agg(DISTINCT c.kind ORDER BY c.kind)
    FROM public.cosmetic_collections g JOIN public.cosmetics c ON c.collection_slug=g.slug
    WHERE g.active AND c.active GROUP BY g.slug,g.name,g.accent HAVING count(DISTINCT c.kind)>=2
$$;
REVOKE ALL ON FUNCTION public.atelier_sets() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.atelier_sets() TO authenticated;
--> statement-breakpoint
-- Generate one collectible only when the first qualified reader requests it.
-- The admin may replace its media, but cannot accidentally turn the claim into a shop purchase.
CREATE FUNCTION public.manhwa_frame(p_manga uuid,p_claim boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); work_title text; ready boolean; art public.cosmetics;
  sku text; theme text; motif text; tint text;
  seed bytea:=decode(md5(p_manga::text),'hex');
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT title,lower(concat_ws(' ',title,array_to_string(tags,' '))) INTO work_title,theme
    FROM public.manga WHERE id=p_manga AND type='manhwa' AND published AND deleted_at IS NULL;
  IF NOT FOUND THEN RETURN NULL; END IF;
  -- Keep a bright, work-specific palette even for dark UUID hashes.
  motif:=CASE WHEN theme ~ '(dragão|dragon|murim|espada|guerreir|marci[aá]|dungeon)' THEN 'd'
              WHEN theme ~ '(romance|fênix|phoenix|imperatriz|vilã|princesa|fogo|flame)' THEN 'f'
              WHEN theme ~ '(oceano|água|sereia|carpa|mar |ocean|lago)' THEN 'k'
              ELSE (ARRAY['d','f','k'])[1+get_byte(seed,0)%3] END;
  sku:='obra-'||motif||'-'||replace(p_manga::text,'-','');
  tint:='#'||to_hex(90+get_byte(seed,1)%158)||to_hex(90+get_byte(seed,2)%158)||to_hex(90+get_byte(seed,3)%158);
  SELECT EXISTS(SELECT FROM public.chapter_reads WHERE user_id=uid AND manga_id=p_manga) INTO ready;
  IF p_claim AND NOT ready THEN RAISE EXCEPTION 'read required'; END IF;
  IF p_claim THEN
    INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,required_level,required_plan,
      active,in_shop,availability,after_event,keep_after_plan,frame_work_id,sort)
    VALUES (sku,left(work_title,60),'Moldura exclusiva de leitura · '||left(work_title,150),'frame','epic',tint,'drift',1,'free',
      true,false,'exclusive','keep',true,p_manga,800)
    ON CONFLICT(frame_work_id) WHERE frame_work_id IS NOT NULL DO NOTHING;
  END IF;
  SELECT * INTO art FROM public.cosmetics WHERE frame_work_id=p_manga;
  IF FOUND AND (NOT art.active OR art.kind<>'frame' OR art.in_shop OR art.availability<>'exclusive'
     OR art.required_plan<>'free' OR art.required_level>1 OR art.required_achievement_id IS NOT NULL
     OR NOT public.cosmetic_available(art)) THEN RETURN NULL; END IF;
  IF p_claim THEN
    INSERT INTO public.user_cosmetics(user_id,cosmetic_id,source) VALUES(uid,art.id,'manhwa')
      ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
  END IF;
  RETURN jsonb_build_object('ready',ready,'owned',EXISTS(SELECT FROM public.user_cosmetics WHERE user_id=uid AND cosmetic_id=art.id),
    'slug',coalesce(art.slug,sku),'preview',coalesce(art.preview,tint),'animation',coalesce(art.animation,'drift'),
    'media_url',art.media_url,'media_path',art.media_path,'media_type',art.media_type,'effect',art.effect,'rarity',coalesce(art.rarity,'epic'));
END $$;
REVOKE ALL ON FUNCTION public.manhwa_frame(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.manhwa_frame(uuid,boolean) TO authenticated;
--> statement-breakpoint
INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,required_level,required_plan,
  active,in_shop,coin_price,availability,after_event,keep_after_plan,sort,stock)
VALUES
 ('ascensao-dragon','Dragão da aurora','Do ovo à coroa de jade. Evolui com capítulos únicos lidos.','frame','mythic','#52e6c1','drift',1,'free',true,true,0,'shop','keep',true,701,NULL),
 ('ascensao-phoenix','Fênix do solstício','Das cinzas às asas solares. Evolui com capítulos únicos lidos.','frame','mythic','#ff9860','glow',1,'free',true,true,0,'shop','keep',true,702,NULL),
 ('celeste-carpa','Carpa de porcelana','Uma carpa de prata nada entre safiras. Edição numerada de 500 exemplares.','frame','legendary','#84cfff','shimmer',1,'free',true,true,0,'limited','keep',true,703,500);
NOTIFY pgrst, 'reload schema';
