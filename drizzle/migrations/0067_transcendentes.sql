-- One priced title per cinematic collection. Reuse the existing atomic purchase trigger.
INSERT INTO public.cosmetic_collections
 (slug,name,description,category,accent,secondary,active,sort,required_slots)
SELECT 'supreme-'||house,label,story,'original',ink,shade,true,pos,
 ARRAY['title','frame','border','banner','effect']::text[]
FROM (VALUES
 ('ronin','Ronin Carmesim','Duas lâminas cruzam o luar e revelam o selo do guerreiro.','#ff584d','#671129',8),
 ('jade','Imperatriz de Jade','Um dragão de jade atravessa as nuvens e circula o retrato.','#59ffe0','#075558',9),
 ('chrono','Mestre das Horas','O relógio celeste gira ao contrário e paralisa o instante.','#ffcf56','#83501e',10),
 ('kitsune','Guardiã das Cerejeiras','O portal da raposa branca se abre em uma tempestade de pétalas.','#ff9eca','#8d2355',11),
 ('astral','Leviatã Astral','Uma baleia de luz mergulha numa maré de constelações.','#69cdff','#16368c',12),
 ('ignis','Fênix do Ocaso','Asas de fogo violeta se abrem sobre o horizonte.','#ff9a46','#672890',13)
) AS sets(house,label,story,ink,shade,pos);
--> statement-breakpoint
INSERT INTO public.cosmetics
 (slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT g.slug||'-'||piece,g.slug,
 CASE piece WHEN 'title' THEN g.name WHEN 'frame' THEN crown WHEN 'border' THEN rim
  WHEN 'banner' THEN scenery ELSE aura END,
 CASE piece
 WHEN 'title' THEN 'Conjunto transcendente · 5 peças com entrada cinematográfica. '||g.description||' Inclui efeitos nos comentários e no ranking.'
 WHEN 'frame' THEN 'Moldura e abertura animada de '||g.name||'.'
 WHEN 'border' THEN 'Borda de avatar e brilho nos comentários de '||g.name||'.'
 WHEN 'banner' THEN 'Banner panorâmico de '||g.name||'.'
 ELSE 'Efeito contínuo de perfil de '||g.name||'.' END,
 piece,'mythic',CASE piece WHEN 'banner' THEN 'radial-gradient(ellipse at 70% 30%,'||g.accent||','||g.secondary||',#100d21)' WHEN 'effect' THEN 'linear-gradient(120deg,'||g.secondary||','||g.accent||')' ELSE g.accent END,
 CASE piece WHEN 'title' THEN 'shimmer' WHEN 'border' THEN 'glow' ELSE 'drift' END,
 CASE WHEN piece='frame' THEN (SELECT slug FROM public.frame_categories WHERE slug='fantasia') END,
 CASE WHEN piece='title' THEN 6000 END,
 CASE WHEN piece IN ('border','effect') THEN jsonb_build_object(
 'style',CASE WHEN piece='border' THEN edge ELSE scene END,'speed',0.9,'intensity',0.88,'size',1)
 ELSE '{}'::jsonb END,800+(g.sort-8)*5+ord,1,'free',true,piece='title',
 CASE WHEN piece='title' THEN 'shop' ELSE 'exclusive' END,'keep',true
FROM (VALUES
 ('ronin','Elmo do Oni','Corte duplo','Lua do exílio','Folhas de brasa','lightning','embers'),
 ('jade','Dragão da névoa','Escamas imperiais','Montes suspensos','Céu de jade','electric','aurora'),
 ('chrono','Relicário alado','Órbita solar','Torre das eras','Segundos de ouro','orbit','starfall'),
 ('kitsune','Máscara da guardiã','Laços do santuário','Jardim dos espíritos','Florada eterna','magic','aurora'),
 ('astral','Baleia celeste','Ondas de safira','Oceano sideral','Plâncton de luz','galaxy','starfall'),
 ('ignis','Plumas da fênix','Círculo de fogo','Fortaleza do ocaso','Cinzas violetas','fire','embers')
) AS themes(house,crown,rim,scenery,aura,edge,scene)
JOIN public.cosmetic_collections g ON g.slug='supreme-'||house
CROSS JOIN unnest(ARRAY['title','frame','border','banner','effect']) WITH ORDINALITY AS slots(piece,ord);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.deliver_supreme_set() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE pack text; part uuid; total integer := 0;
BEGIN
 SELECT c.collection_slug INTO pack FROM public.cosmetics c
 WHERE c.id=NEW.cosmetic_id AND c.kind='title' AND c.slug=c.collection_slug||'-title'
   AND c.collection_slug IN ('supreme-sol','supreme-lua','supreme-nox',
     'supreme-ronin','supreme-jade','supreme-chrono','supreme-kitsune','supreme-astral','supreme-ignis');
 IF NOT FOUND THEN RETURN NEW; END IF;
 IF NOT EXISTS (SELECT FROM public.cosmetic_collections WHERE slug=pack AND active FOR SHARE)
 THEN RAISE EXCEPTION 'unavailable set'; END IF;
 FOR part IN SELECT c.id FROM public.cosmetics c
   WHERE c.collection_slug=pack AND c.kind IN ('frame','border','banner','effect')
    AND c.slug=pack||'-'||c.kind AND c.active AND NOT c.in_shop AND c.coin_price IS NULL
    AND c.availability='exclusive' AND c.stock IS NULL AND c.required_level=1
    AND c.required_plan='free' AND c.required_achievement_id IS NULL
   ORDER BY c.id FOR SHARE
 LOOP
   INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
    VALUES(NEW.user_id,part,false,'shop') ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
   total:=total+1;
 END LOOP;
 IF total<>4 THEN RAISE EXCEPTION 'unavailable set'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.deliver_supreme_set() FROM PUBLIC,anon,authenticated;
