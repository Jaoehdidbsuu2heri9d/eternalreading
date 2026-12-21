-- All eight native slots. Only the title is sold, through the existing quoted checkout.
INSERT INTO public.cosmetic_collections
 (slug,name,description,category,accent,secondary,active,sort,required_slots)
SELECT 'supreme-'||house,label,story,'original',ink,shade,true,pos,
 ARRAY['title','frame','border','banner','effect','badge','background','theme']::text[]
FROM (VALUES
 ('umbra','Monarca do Abismo','Eternal Presence · A legião desperta sob o eclipse. Dragão, coroa e trilha exclusiva com as oito peças equipadas.','#c996ff','#5014a2',20)
) AS sets(house,label,story,ink,shade,pos);
--> statement-breakpoint
INSERT INTO public.cosmetics
 (slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT g.slug||'-'||piece,g.slug,
 CASE piece WHEN 'title' THEN g.name WHEN 'frame' THEN crown WHEN 'border' THEN rim
  WHEN 'banner' THEN scenery WHEN 'badge' THEN emblem WHEN 'background' THEN landscape
  WHEN 'theme' THEN interface ELSE aura END,
 CASE piece
 WHEN 'title' THEN ''||g.description||' Personaliza perfil, leitor, menus, mensagens, comentários e ranking.'
 WHEN 'theme' THEN 'Tema de navegação, controles de leitura e balões das suas mensagens.'
 WHEN 'background' THEN 'Fundo de perfil de '||g.name||'.'
 WHEN 'badge' THEN 'Emblema de avatar de '||g.name||'.'
 WHEN 'frame' THEN 'Moldura e abertura animada de '||g.name||'.'
 WHEN 'border' THEN 'Borda de avatar e brilho nos comentários de '||g.name||'.'
 WHEN 'banner' THEN 'Banner panorâmico de '||g.name||'.'
 ELSE 'Efeito contínuo de perfil de '||g.name||'.' END,
 piece,'mythic',CASE WHEN piece IN ('background','theme') THEN
   'radial-gradient(ellipse at 88% 0%,'||g.secondary||',#0d0d1b 52%,#070710)'
 WHEN piece='banner' THEN 'radial-gradient(ellipse at 70% 30%,'||g.accent||','||g.secondary||',#100d21)' WHEN piece='effect' THEN 'linear-gradient(120deg,'||g.secondary||','||g.accent||')' ELSE g.accent END,
 CASE piece WHEN 'title' THEN 'shimmer' WHEN 'border' THEN 'glow' ELSE 'drift' END,
 CASE WHEN piece='frame' THEN (SELECT slug FROM public.frame_categories WHERE slug='fantasia') END,
 CASE WHEN piece='title' THEN 15000 END,
 CASE WHEN piece IN ('border','effect') THEN jsonb_build_object(
 'style',CASE WHEN piece='border' THEN edge ELSE scene END,'speed',0.9,'intensity',0.88,'size',1)
 ELSE '{}'::jsonb END,900+(g.sort-14)*8+ord,1,'free',true,piece='title',
 CASE WHEN piece='title' THEN 'shop' ELSE 'exclusive' END,'keep',true
FROM (VALUES
 ('umbra','Diadema de obsidiana','Fenda umbral','O último eclipse','Legião espectral','Selo do monarca','Cidadela da noite','Trono de ametista','dark','eclipse')
) AS themes(house,crown,rim,scenery,aura,emblem,landscape,interface,edge,scene)
JOIN public.cosmetic_collections g ON g.slug='supreme-'||house
CROSS JOIN unnest(g.required_slots) WITH ORDINALITY AS slots(piece,ord);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.deliver_supreme_set() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE pack text; extras text[] := ARRAY['frame','border','banner','effect']; part uuid; total integer := 0;
BEGIN
 SELECT c.collection_slug INTO pack FROM public.cosmetics c
 WHERE c.id=NEW.cosmetic_id AND c.kind='title' AND c.slug=c.collection_slug||'-title'
   AND c.collection_slug IN ('supreme-sol','supreme-lua','supreme-nox',
     'supreme-ronin','supreme-jade','supreme-chrono','supreme-kitsune','supreme-astral','supreme-ignis',
     'supreme-volta','supreme-corvus','supreme-lyra','supreme-tora','supreme-umbra');
 IF NOT FOUND THEN RETURN NEW; END IF;
 IF NOT EXISTS (SELECT FROM public.cosmetic_collections WHERE slug=pack AND active FOR SHARE)
 THEN RAISE EXCEPTION 'unavailable set'; END IF;
 IF pack IN ('supreme-volta','supreme-corvus','supreme-lyra','supreme-tora','supreme-umbra') THEN
   extras:=extras||ARRAY['badge','background','theme'];
 END IF;
 FOR part IN SELECT c.id FROM public.cosmetics c
   WHERE c.collection_slug=pack AND c.kind=ANY(extras)
    AND c.slug=pack||'-'||c.kind AND c.active AND NOT c.in_shop AND c.coin_price IS NULL
    AND c.availability='exclusive' AND c.stock IS NULL AND c.required_level=1
    AND c.required_plan='free' AND c.required_achievement_id IS NULL
   ORDER BY c.id FOR SHARE
 LOOP
   INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
    VALUES(NEW.user_id,part,false,'shop') ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
   total:=total+1;
 END LOOP;
 IF total<>cardinality(extras) THEN RAISE EXCEPTION 'unavailable set'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.deliver_supreme_set() FROM PUBLIC,anon,authenticated;

--> statement-breakpoint
-- Only display choices. Ownership, purchases and equipment remain in their original tables.
CREATE TABLE public.profile_presence (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 styles text[] NOT NULL DEFAULT '{}' CHECK (cardinality(styles)<=20 AND
 styles <@ ARRAY['name','sky','guardian','pet','cursor','touch','orbit','signature','theme','card','aura','entry','couple','music','crown','quiet']),
 palette text NOT NULL DEFAULT 'violet' CHECK(palette IN ('violet','ice','ember','rose')),
 melody text NOT NULL DEFAULT 'stars' CHECK(melody IN ('stars','rain','umbra')),
 favorite uuid,
 spotlight text CHECK(spotlight IN ('frame','border','banner','background','badge','title','effect','theme'))
);
ALTER TABLE public.profile_presence ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.profile_presence FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.profile_presence TO authenticated;
CREATE POLICY presence_read ON public.profile_presence FOR SELECT TO authenticated USING (true);
CREATE POLICY presence_insert ON public.profile_presence FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid());
CREATE POLICY presence_update ON public.profile_presence FOR UPDATE TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
