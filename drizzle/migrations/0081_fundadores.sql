-- Eternal 1.0. The paid beta supporter badge is independent of this edition.
INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort,required_slots)
VALUES ('first-dawn','Primeiro Alvorecer','Oito relíquias numeradas da fundação da Eternal. Edição encerrada em 30/12/2026.',
 'original','#ffd680','#844ef5',true,0,ARRAY['frame','banner','badge','title','effect','border','background','theme']);

INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,exclusive_tag,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT 'first-dawn-'||slot,'first-dawn',label,'Primeiro Alvorecer · Edição dos fundadores da beta. Fora de venda.',
 slot,'mythic',paint,motion,CASE WHEN slot='frame' THEN 'fantasia' END,NULL,
 CASE WHEN aura IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('style',aura,'speed',1,'intensity',0.8,'size',1) END,
 pos,'founder',1,'free',true,false,'exclusive','keep',true
FROM (VALUES
 ('frame','Fundador da Eternal','#ffd680','pulse',NULL,1010),
 ('title','Primeira Geração','#ffdb91','shimmer',NULL,1011),
 ('badge','Brasão da Beta','#efc77b','glow',NULL,1012),
 ('banner','Trono do Primeiro Sol','linear-gradient(110deg,#181028,#7543a9,#28174a)','drift',NULL,1013),
 ('effect','Constelação dos pioneiros','linear-gradient(120deg,#ffcf77,#a169ff)','drift','starfall',1014),
 ('border','Círculo dos imortais','#c399ff','glow','magic',1015),
 ('background','Céu primordial','radial-gradient(ellipse at 80% 0%,#412667,transparent 55%),linear-gradient(145deg,#140c22,#080611)','drift',NULL,1016),
 ('theme','Ouro do alvorecer','linear-gradient(110deg,#201338,#673e9d,#efc36a)','shimmer',NULL,1017)
) AS items(slot,label,paint,motion,aura,pos);

-- A single durable seal even if the last founder later deletes their account.
CREATE TABLE public.launch_seal (sealed boolean PRIMARY KEY CHECK(sealed));
ALTER TABLE public.launch_seal ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.launch_seal FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.eternal_launch(action text DEFAULT 'view') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 u uuid:=auth.uid();
 opening constant timestamptz:='2026-12-31 00:00:00 America/Sao_Paulo';
 stamp timestamptz:=clock_timestamp();
 d int:=(stamp AT TIME ZONE 'America/Sao_Paulo')::date - DATE '2026-12-31' + 1;
 serial_no int; reads bigint:=0; prize int; prefix text:='launch-v1:'||u::text||':';
BEGIN
 IF u IS NULL OR NOT EXISTS(SELECT FROM public.profiles WHERE id=u) THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 IF d<1 THEN
   IF action IS DISTINCT FROM 'view' THEN RAISE EXCEPTION 'Aguarde o lançamento.'; END IF;
   RETURN jsonb_build_object('day',0,'seconds',ceil(extract(epoch FROM opening-stamp)));
 END IF;
 IF NOT EXISTS(SELECT FROM public.launch_seal) THEN
   INSERT INTO public.launch_seal VALUES(true) ON CONFLICT DO NOTHING;
   IF FOUND THEN
     IF (SELECT count(*) FROM public.cosmetics WHERE collection_slug='first-dawn' AND active AND NOT in_shop
         AND coin_price IS NULL AND availability='exclusive' AND slug='first-dawn-'||kind)<>8
     THEN RAISE EXCEPTION 'Coleção incompleta.'; END IF;
     WITH founders AS (
       SELECT a.id,row_number() OVER(ORDER BY a.created_at,a.id)::int AS n
       FROM auth.users a JOIN public.profiles p ON p.id=a.id WHERE a.created_at<opening
     )
     INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source,edition_no)
       SELECT f.id,c.id,false,'beta_v1',CASE WHEN c.kind='frame' THEN f.n END
       FROM founders f CROSS JOIN public.cosmetics c
       WHERE c.collection_slug='first-dawn' AND c.slug='first-dawn-'||c.kind
       ON CONFLICT(user_id,cosmetic_id) DO UPDATE SET edition_no=excluded.edition_no,source='beta_v1';
   END IF;
 END IF;
 SELECT a.edition_no INTO serial_no FROM public.user_cosmetics a JOIN public.cosmetics c ON c.id=a.cosmetic_id
 WHERE a.user_id=u AND c.slug='first-dawn-frame' AND a.source='beta_v1';
 IF d<=7 THEN
   SELECT count(*) INTO reads FROM (SELECT 1 FROM public.chapter_reads
    WHERE read_on>=DATE '2026-12-31' AND read_on<DATE '2027-01-07' LIMIT 1000) x;
 END IF;
 IF action IS DISTINCT FROM 'view' THEN
   IF d>7 THEN RAISE EXCEPTION 'Evento encerrado.'; END IF;
   prize:=CASE
     WHEN action='beta' AND serial_no IS NOT NULL THEN 30
     WHEN action='launch' THEN 20
     WHEN action='day-'||d THEN (ARRAY[2,3,4,5,6,7,10])[d]
     WHEN action='goal-100' AND reads>=100 THEN 5
     WHEN action='goal-500' AND reads>=500 THEN 10
     WHEN action='goal-1000' AND reads>=1000 THEN 15 END;
   IF prize IS NULL THEN RAISE EXCEPTION 'Recompensa indisponível.'; END IF;
   PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
   IF EXISTS(SELECT FROM public.coin_transactions WHERE ref=prefix||action) THEN
     RAISE EXCEPTION 'Recompensa já recebida.';
   END IF;
   PERFORM public.coins_apply(u,prize,'event','Eternal 1.0 · '||action,prefix||action,NULL,NULL);
 END IF;
 RETURN jsonb_build_object('day',d,'number',serial_no,'reads',reads,'amount',prize,
   'claimed',ARRAY(SELECT substr(ref,length(prefix)+1) FROM public.coin_transactions
                    WHERE user_id=u AND ref LIKE prefix||'%'));
END $$;
REVOKE ALL ON FUNCTION public.eternal_launch(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_launch(text) TO authenticated;
