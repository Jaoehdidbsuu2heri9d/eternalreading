-- Each title is the only priced item in its set. The other four slots are exclusive.
INSERT INTO public.cosmetic_collections
 (slug,name,description,category,accent,secondary,active,sort,required_slots)
SELECT 'supreme-'||house,label,story,'original',ink,shade,true,pos,
 ARRAY['title','frame','border','banner','effect']::text[]
FROM (VALUES
 ('sol','Regente Solar','Ouro, louros e o fogo do amanhecer. A coroa do sol se abre sobre o retrato.','#ffcc69','#732c11',5),
 ('lua','Oráculo Lunar','Prata e safiras sob um céu de marés. Luas de cristal orbitam o retrato.','#83eeff','#204284',6),
 ('nox','Soberano do Abismo','Asas de obsidiana, espinhos e rubis. A fenda do abismo se abre em dois véus.','#ff6597','#501038',7)
) AS sets(house,label,story,ink,shade,pos);
--> statement-breakpoint
INSERT INTO public.cosmetics
 (slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT g.slug||'-'||piece,g.slug,
 CASE piece WHEN 'title' THEN g.name WHEN 'frame' THEN crown WHEN 'border' THEN rim
  WHEN 'banner' THEN scenery ELSE aura END,
 CASE piece
 WHEN 'title' THEN 'Conjunto supremo com cinco peças. O título ilumina o ranking, a borda anima seus comentários e a moldura revela a abertura do perfil.'
 WHEN 'frame' THEN 'Moldura e abertura animada de '||g.name||'.'
 WHEN 'border' THEN 'Borda de avatar e brilho nos comentários de '||g.name||'.'
 WHEN 'banner' THEN 'Banner panorâmico de '||g.name||'.'
 ELSE 'Efeito contínuo de perfil de '||g.name||'.' END,
 piece,'mythic',CASE piece WHEN 'banner' THEN sky WHEN 'effect' THEN mist ELSE g.accent END,
 CASE piece WHEN 'title' THEN 'shimmer' WHEN 'border' THEN 'glow' ELSE 'drift' END,
 CASE WHEN piece='frame' THEN (SELECT slug FROM public.frame_categories WHERE slug='fantasia') END,
 CASE WHEN piece='title' THEN 6000 END,
 CASE WHEN piece IN ('border','effect') THEN jsonb_build_object(
 'style',CASE WHEN piece='border' THEN edge ELSE scene END,'speed',0.9,'intensity',0.88,'size',1)
 ELSE '{}'::jsonb END,740+(g.sort-5)*5+ord,1,'free',true,piece='title',
 CASE WHEN piece='title' THEN 'shop' ELSE 'exclusive' END,'keep',true
FROM (VALUES
 ('sol','Diadema de Hélio','Pira real','Palácio da alvorada','Chuva de brasas','fire','embers',
 'radial-gradient(ellipse at 71% 110%,#fff5ad 0%,#ffb846 22%,#b3421e 41%,#41132d 68%,#130e28 94%)','linear-gradient(120deg,#d24916,#ffcc69,#fff7c6)'),
 ('lua','Crescente de safira','Maré de prata','Lago das luas','Constelação polar','ice','starfall',
 'radial-gradient(circle at 74% 32%,#f2ffff 0%,#a0faff 7%,#437aca 7.5%,#1a356b 24%,#0b1439 51%,#22174c 95%)','linear-gradient(130deg,#495ed2,#83eeff,#ecfaff)'),
 ('nox','Asas da ruína','Fendas de rubi','Catedral do vazio','Eclipse de sangue','lightning','eclipse',
 'radial-gradient(circle at 65% 70%,#130a20 0%,#240727 20%,#ff6690 21%,#920641 24%,#490d42 36%,#11091f 80%)','linear-gradient(120deg,#5a175b,#ff4583,#ffabb8)')
) AS themes(house,crown,rim,scenery,aura,edge,scene,sky,mist)
JOIN public.cosmetic_collections g ON g.slug='supreme-'||house
CROSS JOIN unnest(ARRAY['title','frame','border','banner','effect']) WITH ORDINALITY AS slots(piece,ord);
--> statement-breakpoint
-- buy_cosmetic_quoted locks the title, validates the price, debits once and emits
-- the purchase event in the same transaction. A missing piece rolls all of it back.
CREATE FUNCTION public.deliver_supreme_set() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE pack text; part uuid; total integer := 0;
BEGIN
 SELECT c.collection_slug INTO pack FROM public.cosmetics c
 WHERE c.id=NEW.cosmetic_id AND c.kind='title' AND c.slug=c.collection_slug||'-title'
   AND c.collection_slug IN ('supreme-sol','supreme-lua','supreme-nox');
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
CREATE TRIGGER deliver_supreme_set AFTER INSERT ON public.cosmetic_events
 FOR EACH ROW WHEN (NEW.action='purchase') EXECUTE FUNCTION public.deliver_supreme_set();
