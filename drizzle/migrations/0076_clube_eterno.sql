INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort,required_slots)
VALUES ('supreme-jubileu','Clube Eterno · 3 anos','Presente de aniversário da Eternal. Resgate as cinco peças grátis em Personalizar.',
 'original','#a7eaff','#52429e',true,1,ARRAY['title','frame','border','banner','effect']);

INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT 'supreme-jubileu-'||slot,'supreme-jubileu',label,'Clube Eterno · 3 anos. Presente permanente em Personalizar.',
 slot,'mythic',paint,motion,CASE WHEN slot='frame' THEN 'fantasia' END,NULL,
 CASE WHEN aura IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('style',aura,'speed',1,'intensity',0.85,'size',1) END,
 pos,1,'free',true,false,'exclusive','keep',true
FROM (VALUES
 ('title','Clube Eterno · 3 anos','#ffe4a6','shimmer',NULL,990),
 ('frame','Estrela do terceiro ano','#abddff','pulse',NULL,991),
 ('border','Pétalas de safira','#bfa7ff','glow','magic',992),
 ('banner','Noite do Clube Eterno','linear-gradient(120deg,#0b133f,#504994,#193c75)','drift',NULL,993),
 ('effect','Chuva de constelações','linear-gradient(125deg,#413a88,#8ddaff)','drift','starfall',994)
) AS items(slot,label,paint,motion,aura,pos);

CREATE FUNCTION public.claim_clube_eterno_3() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); part uuid; total integer:=0;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre para resgatar o presente.'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Complete seu perfil.'; END IF;
  FOR part IN SELECT c.id FROM public.cosmetics c JOIN public.cosmetic_collections g ON g.slug=c.collection_slug
    WHERE g.slug='supreme-jubileu' AND g.active AND c.active AND NOT c.in_shop
      AND c.slug='supreme-jubileu-'||c.kind AND c.kind IN ('title','frame','border','banner','effect')
      AND c.availability='exclusive' AND c.coin_price IS NULL AND c.required_plan='free' AND c.required_level=1
    ORDER BY c.id FOR SHARE OF c,g
  LOOP
    INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
      VALUES(uid,part,false,'clube_eterno_3') ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
    total:=total+1;
  END LOOP;
  IF total<>5 THEN RAISE EXCEPTION 'O presente está indisponível.'; END IF;
  RETURN total;
END $$;
REVOKE ALL ON FUNCTION public.claim_clube_eterno_3() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_clube_eterno_3() TO authenticated;
