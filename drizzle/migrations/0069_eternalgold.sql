-- The numbered frame is the sole offer. Use the existing edition lock and coin ledger.
INSERT INTO public.cosmetic_collections
 (slug,name,description,category,accent,secondary,active,sort,required_slots)
SELECT 'supreme-'||house,label,story,'original',ink,shade,true,pos,
 ARRAY['title','frame','border','banner','effect','badge','background','theme']::text[]
FROM (VALUES
 ('aureon','Leão do Eclipse','Sob o sol negro, a lâmina desperta o leão de fogo.','#ffbe52','#85320d',18),
 ('seraphine','Serafim da Alvorada','Uma lança de luz rompe o céu da cidade suspensa.','#ffde93','#203d8d',19)
) AS sets(house,label,story,ink,shade,pos);
--> statement-breakpoint
INSERT INTO public.cosmetics
 (slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan,stock)
SELECT g.slug||'-'||piece,g.slug,
 CASE piece WHEN 'frame' THEN g.name WHEN 'title' THEN crown WHEN 'border' THEN rim
  WHEN 'banner' THEN scenery WHEN 'badge' THEN emblem WHEN 'background' THEN landscape
  WHEN 'theme' THEN interface ELSE aura END,
 CASE piece
 WHEN 'frame' THEN 'EternalGold · 8 peças · 100 cópias numeradas. Entrada em tela cheia. '||g.description||' Personaliza perfil, leitor, menus, mensagens, comentários e ranking.'
 WHEN 'theme' THEN 'Tema de navegação, controles de leitura e balões das suas mensagens.'
 WHEN 'background' THEN 'Fundo de perfil de '||g.name||'.'
 WHEN 'badge' THEN 'Emblema de avatar de '||g.name||'.'
 WHEN 'title' THEN 'Título de '||g.name||'.'
 WHEN 'border' THEN 'Borda de avatar e brilho nos comentários de '||g.name||'.'
 WHEN 'banner' THEN 'Banner panorâmico de '||g.name||'.'
 ELSE 'Efeito contínuo de perfil de '||g.name||'.' END,
 piece,'mythic',CASE WHEN piece IN ('background','theme') THEN
   'radial-gradient(ellipse at 88% 0%,'||g.secondary||',#0d0d1b 52%,#070710)'
 WHEN piece='banner' THEN 'radial-gradient(ellipse at 70% 30%,'||g.accent||','||g.secondary||',#100d21)' WHEN piece='effect' THEN 'linear-gradient(120deg,'||g.secondary||','||g.accent||')' ELSE g.accent END,
 CASE piece WHEN 'title' THEN 'shimmer' WHEN 'border' THEN 'glow' ELSE 'drift' END,
 CASE WHEN piece='frame' THEN (SELECT slug FROM public.frame_categories WHERE slug='fantasia') END,
 CASE WHEN piece='frame' THEN 10000 END,
 CASE WHEN piece IN ('border','effect') THEN jsonb_build_object(
 'style',CASE WHEN piece='border' THEN edge ELSE scene END,'speed',0.9,'intensity',0.88,'size',1)
 ELSE '{}'::jsonb END,940+(g.sort-18)*8+ord,1,'free',true,piece='frame',
 CASE WHEN piece='frame' THEN 'limited' ELSE 'exclusive' END,'keep',true,CASE WHEN piece='frame' THEN 100 END
FROM (VALUES
 ('aureon','Herdeiro do sol negro','Corte solar','Eclipse de fogo','Faíscas do leão','Presa de ouro','Fortaleza em chamas','Aço e âmbar','fire','embers'),
 ('seraphine','Guardiã do firmamento','Asas de safira','Trono dos céus','Chuva de estrelas','Estrela da manhã','Catedral suspensa','Ouro e cobalto','galaxy','starfall')
) AS themes(house,crown,rim,scenery,aura,emblem,landscape,interface,edge,scene)
JOIN public.cosmetic_collections g ON g.slug='supreme-'||house
CROSS JOIN unnest(g.required_slots) WITH ORDINALITY AS slots(piece,ord);
--> statement-breakpoint
-- Also deliver the set for purchases from older clients using buy_cosmetic.
CREATE FUNCTION public.deliver_eternalgold() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE pack text; part uuid; total integer := 0;
BEGIN
 SELECT c.collection_slug INTO pack FROM public.cosmetics c
 WHERE c.id=NEW.cosmetic_id AND c.kind='frame' AND c.slug=c.collection_slug||'-frame'
   AND c.collection_slug IN ('supreme-aureon','supreme-seraphine');
 IF NOT FOUND THEN RETURN NEW; END IF;
 IF NEW.price IS DISTINCT FROM 10000 OR NOT EXISTS (
   SELECT FROM public.cosmetic_collections g JOIN public.cosmetics c ON g.slug=c.collection_slug
    WHERE c.id=NEW.cosmetic_id AND c.edition_size=100 AND g.active FOR SHARE OF g
 ) THEN RAISE EXCEPTION 'unavailable set'; END IF;
 FOR part IN SELECT c.id FROM public.cosmetics c
   WHERE c.collection_slug=pack AND c.kind IN ('title','border','banner','effect','badge','background','theme')
    AND c.slug=pack||'-'||c.kind AND c.active AND NOT c.in_shop AND c.coin_price IS NULL
    AND c.availability='exclusive' AND c.stock IS NULL AND c.required_level=1
    AND c.required_plan='free' AND c.required_achievement_id IS NULL
   ORDER BY c.id FOR SHARE
 LOOP
   INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
    VALUES(NEW.user_id,part,false,'shop') ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
   total:=total+1;
 END LOOP;
 IF total<>7 THEN RAISE EXCEPTION 'unavailable set'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.deliver_eternalgold() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER deliver_eternalgold AFTER INSERT ON public.cosmetic_events
 FOR EACH ROW WHEN (NEW.action='purchase') EXECUTE FUNCTION public.deliver_eternalgold();
--> statement-breakpoint
-- Return the buyer's immutable serial, never a stock estimate.
CREATE FUNCTION public.buy_eternalgold_quoted(p_cosmetic uuid, p_expected_price integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE ticket integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
 IF NOT EXISTS (SELECT FROM public.cosmetics WHERE id=p_cosmetic
   AND slug IN ('supreme-aureon-frame','supreme-seraphine-frame')
   AND slug=collection_slug||'-frame' AND edition_size=100 FOR UPDATE)
 THEN RAISE EXCEPTION 'unavailable set'; END IF;
 PERFORM public.buy_cosmetic_quoted(p_cosmetic,p_expected_price);
 SELECT edition_no INTO ticket FROM public.user_cosmetics
   WHERE user_id=auth.uid() AND cosmetic_id=p_cosmetic;
 IF ticket IS NULL OR ticket NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'invalid edition'; END IF;
 RETURN ticket;
END $$;
REVOKE ALL ON FUNCTION public.buy_eternalgold_quoted(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.buy_eternalgold_quoted(uuid,integer) TO authenticated;
