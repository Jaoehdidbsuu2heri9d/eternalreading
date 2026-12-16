-- Collections are an editorial grouping. Availability and ownership stay on each item.
CREATE TABLE public.cosmetic_collections (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 60),
  description text NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 220),
  category text NOT NULL CHECK (category IN ('original','anime','manhwa','manga','game','character')),
  accent text NOT NULL CHECK (accent ~ '^#[a-fA-F0-9]{6}$'),
  secondary text NOT NULL CHECK (secondary ~ '^#[a-fA-F0-9]{6}$'),
  active boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 0 CHECK (sort BETWEEN 0 AND 100000)
);
--> statement-breakpoint
ALTER TABLE public.cosmetic_collections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cosmetic_collections FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE (name,description,category,accent,secondary,active,sort)
  ON public.cosmetic_collections TO authenticated;
GRANT ALL ON public.cosmetic_collections TO service_role;
CREATE POLICY collections_read ON public.cosmetic_collections FOR SELECT TO authenticated
  USING (active OR (SELECT public.has_role(auth.uid(),'admin')));
CREATE POLICY collections_create ON public.cosmetic_collections FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role(auth.uid(),'admin')));
CREATE POLICY collections_edit ON public.cosmetic_collections FOR UPDATE TO authenticated
  USING ((SELECT public.has_role(auth.uid(),'admin')))
  WITH CHECK ((SELECT public.has_role(auth.uid(),'admin')));
--> statement-breakpoint
ALTER TABLE public.cosmetics ADD COLUMN collection_slug text
  REFERENCES public.cosmetic_collections(slug) ON DELETE SET NULL;
CREATE INDEX cosmetics_collection_sort_idx ON public.cosmetics(collection_slug, sort)
  WHERE collection_slug IS NOT NULL;
-- The existing cosmetics admin RLS policies still govern every catalog edit.
GRANT INSERT, UPDATE ON public.cosmetics TO authenticated;
--> statement-breakpoint
-- Serialize editor saves per reader. Reject stale outfits and duplicate slots.
-- Existing RPCs enforce ownership, level, achievement, dates and membership.
CREATE FUNCTION public.save_cosmetic_outfit(p_expected uuid[], p_items uuid[])
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  reader uuid := auth.uid();
  current_ids uuid[];
  item uuid;
  banner_path text;
BEGIN
  IF reader IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF p_expected IS NULL OR p_items IS NULL OR cardinality(p_expected) > 64 OR cardinality(p_items) > 8
     OR array_ndims(p_items) > 1 OR array_ndims(p_expected) > 1 THEN
    RAISE EXCEPTION 'invalid outfit';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(reader::text, 58));
  SELECT coalesce(array_agg(c.id ORDER BY c.id),'{}'::uuid[]) INTO current_ids
    FROM public.user_cosmetics u JOIN public.cosmetics c ON c.id = u.cosmetic_id
    WHERE u.user_id = reader AND u.equipped AND c.active;
  IF current_ids IS DISTINCT FROM ARRAY(SELECT id FROM unnest(p_expected) AS ids(id) ORDER BY id) THEN
    RAISE EXCEPTION 'outfit changed';
  END IF;
  IF cardinality(p_items) <> (SELECT count(DISTINCT c.kind) FROM public.cosmetics c
                              WHERE c.id = ANY(p_items) AND c.active) THEN
    RAISE EXCEPTION 'invalid outfit';
  END IF;
  FOREACH item IN ARRAY current_ids LOOP
    IF NOT (item = ANY(p_items)) THEN PERFORM public.unequip_cosmetic(item); END IF;
  END LOOP;
  FOREACH item IN ARRAY p_items LOOP
    IF NOT (item = ANY(current_ids)) THEN
      PERFORM public.equip_cosmetic(item);
      IF EXISTS (SELECT FROM public.cosmetics WHERE id = item AND kind = 'banner') THEN
        SELECT gif_banner_path INTO banner_path FROM public.profiles
          WHERE id = reader AND gif_banner_equipped AND plan <> 'free';
        IF banner_path IS NOT NULL THEN PERFORM public.set_gif_banner(banner_path, false); END IF;
      END IF;
    END IF;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.save_cosmetic_outfit(uuid[],uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_cosmetic_outfit(uuid[],uuid[]) TO authenticated;
--> statement-breakpoint
INSERT INTO public.cosmetic_collections (slug,name,description,category,accent,secondary,active,sort)
VALUES
 ('mare-lunar','Maré Lunar','Uma carpa de prata cruza o céu. A cada mergulho, as ondas deixam um rastro de estrelas.','original','#83eeff','#20397d',true,10),
 ('santuario-rubro','Santuário Rubro','Atravesse o portal ao entardecer, entre lanternas de papel, folhas de bordo e brasas douradas.','original','#ffc487','#8e1e33',true,20);
--> statement-breakpoint
-- New SKUs only. The free crests use the same fixed-price claim, with no wallet debit.
INSERT INTO public.cosmetics
  (slug,collection_slug,name,description,kind,rarity,preview,animation,media_url,frame_category,
   coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT sku,collection,name,description,kind,rarity,preview,animation,
       CASE WHEN asset IS NOT NULL THEN '/collections/' || asset END,
       CASE WHEN kind = 'frame' THEN (SELECT slug FROM public.frame_categories WHERE slug = category) END,
       price,coalesce(fx::jsonb,'{}'::jsonb),position,1,'free',true,true,'shop','keep',true
FROM (VALUES
 ('lunar-carpa','mare-lunar','Carpa celeste','Escamas de turquesa, barbatanas de luz e correntes de espuma ao redor da foto.','frame','legendary','#51d6ff','glow','koi.png','fantasia',1650,null,601),
 ('lunar-espelho','mare-lunar','Espelho da lua','Um arco de prata com pérolas e um crescente lapidado.','frame','rare','#acebff','none','lua.png','classica',450,null,602),
 ('lunar-mar','mare-lunar','Além da maré','A guardiã das águas desliza diante da lua cheia.','banner','epic','#142949','drift','mare.jpg',null,950,null,603),
 ('lunar-ilhas','mare-lunar','Ilhas de cristal','Picos de jade e névoa no horizonte de um mar tranquilo.','banner','rare','#153154','none','ilhas.jpg',null,550,null,604),
 ('lunar-chuva','mare-lunar','Cardume de estrelas','Constelações e rastros de luz azul percorrem as margens do perfil.','effect','epic','linear-gradient(120deg,#157fcb,#63eaff,#f3fdff)','drift',null,null,1600,'{"style":"starfall","speed":0.65,"intensity":0.95,"size":1.1}',605),
 ('lunar-bolhas','mare-lunar','Correnteza','Partículas de luz fria orbitam a sua foto.','border','rare','#62dbff','glow',null,null,550,'{"style":"orbit","speed":0.8,"intensity":1,"size":1}',606),
 ('lunar-ceu','mare-lunar','Profundezas','Reflexos de água sobre um fundo de azul profundo.','background','epic','radial-gradient(ellipse at 80% 0%,#164a63,#10182f 42%,#060e1c 85%)','drift',null,null,950,null,607),
 ('lunar-perola','mare-lunar','Pérola lunar','Um crescente prateado abraça uma pérola de luz.','badge','uncommon','#80e5ff','none','perola.svg',null,0,null,608),
 ('rubro-bordo','santuario-rubro','Coroa de bordo','Folhas escarlates, ouro e lanternas acesas em torno do avatar.','frame','legendary','#ff9845','glow','bordo.png','elemental',1650,null,611),
 ('rubro-selo','santuario-rubro','Lacre imperial','Aro de ouro martelado com um cristal de fogo.','frame','rare','#ffc586','none','ouro.png','classica',450,null,612),
 ('rubro-portao','santuario-rubro','Portal do ocaso','O caminho das lanternas sob o último sol do outono.','banner','epic','#621c2b','drift','portal.jpg',null,950,null,613),
 ('rubro-picos','santuario-rubro','Montes de cinábrio','O sol vermelho se põe atrás de silhuetas de montanhas.','banner','rare','#531426','none','montes.jpg',null,550,null,614),
 ('rubro-nevoa','santuario-rubro','Fogo dos guardiões','Faíscas escarlates sobem pelas bordas do perfil.','effect','legendary','linear-gradient(120deg,#d03741,#ff983f,#ffed97)','drift',null,null,1900,'{"style":"embers","speed":1.2,"intensity":1,"size":1.1}',615),
 ('rubro-chama','santuario-rubro','Chama votiva','Uma aura de chamas douradas envolve sua foto.','border','epic','#ff833d','glow',null,null,1250,'{"style":"fire","speed":0.85,"intensity":1,"size":1}',616),
 ('rubro-noite','santuario-rubro','Depois do crepúsculo','Vermelho profundo e luz âmbar atrás do perfil.','background','epic','radial-gradient(ellipse at 16% 0%,#612435,#25131e 42%,#110d17 85%)','drift',null,null,950,null,617),
 ('rubro-lanterna','santuario-rubro','Luz peregrina','Uma pequena lanterna de papel vermelho com detalhes em ouro.','badge','uncommon','#ffaf68','none','lanterna.svg',null,0,null,618)
) AS art(sku,collection,name,description,kind,rarity,preview,animation,asset,category,price,fx,position);
