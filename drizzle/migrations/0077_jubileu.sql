-- Serialize the upgrade with any in-flight five-piece claims.
LOCK TABLE public.user_cosmetics IN SHARE ROW EXCLUSIVE MODE;
UPDATE public.cosmetic_collections
 SET required_slots=ARRAY['title','frame','border','banner','effect','badge','background','theme'],
 description='Clube Eterno · 3 anos. Oito peças permanentes. Resgate gratuito até 07/01/2027, horário de Brasília.'
 WHERE slug='supreme-jubileu';

INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT 'supreme-jubileu-'||slot,'supreme-jubileu',label,story,slot,'mythic',paint,motion,
 NULL,'{}'::jsonb,pos,1,'free',true,false,'exclusive','keep',true
FROM (VALUES
 ('badge','Estrela do Clube','Insígnia da terceira volta ao sol.','#a7eaff','glow',995),
 ('background','Horizonte de safira','O céu da noite em que a Eternal completou três anos.',
 'radial-gradient(ellipse at 80% 0%,#424e99,transparent 52%),linear-gradient(155deg,#29194b,#0a102b 48%,#112943)','drift',996),
 ('theme','Céu Eterno','Luz de safira nos menus, controles do leitor e mensagens.',
 'linear-gradient(115deg,#111739,#483779,#97ddff)','shimmer',997)
) AS items(slot,label,story,paint,motion,pos);

-- Complete previous gifts without equipping or replacing anything.
INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
SELECT old.user_id,extra.id,false,'clube_eterno_3'
FROM public.user_cosmetics old JOIN public.cosmetics title ON title.id=old.cosmetic_id
CROSS JOIN public.cosmetics extra
WHERE old.source='clube_eterno_3' AND title.slug='supreme-jubileu-title'
 AND extra.slug IN ('supreme-jubileu-badge','supreme-jubileu-background','supreme-jubileu-theme')
ON CONFLICT(user_id,cosmetic_id) DO NOTHING;

CREATE FUNCTION public.clube_eterno_3_available() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT auth.uid() IS NOT NULL AND now() < TIMESTAMPTZ '2027-01-08 00:00:00 America/Sao_Paulo'
 AND EXISTS (SELECT FROM public.profiles WHERE id=auth.uid())
 AND (SELECT count(*)=8 AND count(uc.cosmetic_id)<8
   FROM public.cosmetics c JOIN public.cosmetic_collections g ON g.slug=c.collection_slug
   LEFT JOIN public.user_cosmetics uc ON uc.cosmetic_id=c.id AND uc.user_id=auth.uid()
   WHERE g.slug='supreme-jubileu' AND g.active AND c.active AND NOT c.in_shop
     AND c.slug='supreme-jubileu-'||c.kind AND c.kind=ANY(g.required_slots)
     AND c.availability='exclusive' AND c.coin_price IS NULL AND c.required_plan='free' AND c.required_level=1)
$$;
REVOKE ALL ON FUNCTION public.clube_eterno_3_available() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.clube_eterno_3_available() TO authenticated;

CREATE OR REPLACE FUNCTION public.claim_clube_eterno_3() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); part uuid; total integer:=0;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre para resgatar o presente.'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Complete seu perfil.'; END IF;
  IF clock_timestamp() >= TIMESTAMPTZ '2027-01-08 00:00:00 America/Sao_Paulo' THEN
    RAISE EXCEPTION 'O resgate de aniversário terminou.';
  END IF;
  FOR part IN SELECT c.id FROM public.cosmetics c JOIN public.cosmetic_collections g ON g.slug=c.collection_slug
    WHERE g.slug='supreme-jubileu' AND g.active AND c.active AND NOT c.in_shop
      AND c.slug='supreme-jubileu-'||c.kind AND c.kind IN ('title','frame','border','banner','effect','badge','background','theme')
      AND c.availability='exclusive' AND c.coin_price IS NULL AND c.required_plan='free' AND c.required_level=1
    ORDER BY c.id FOR SHARE OF c,g
  LOOP
    INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
      VALUES(uid,part,false,'clube_eterno_3') ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
    total:=total+1;
  END LOOP;
  IF total<>8 THEN RAISE EXCEPTION 'O presente está indisponível.'; END IF;
  RETURN total;
END $$;
REVOKE ALL ON FUNCTION public.claim_clube_eterno_3() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_clube_eterno_3() TO authenticated;
