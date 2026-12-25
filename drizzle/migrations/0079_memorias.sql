INSERT INTO public.cosmetic_collections
 (slug,name,description,category,accent,secondary,active,sort,required_slots)
SELECT 'supreme-'||house,label,story,'original',ink,shade,true,pos,
 ARRAY['title','frame','border','banner','effect','badge','background','theme']::text[]
FROM (VALUES
 ('rosal','Luar das Rosas','Uma valsa entre pétalas e espinhos sob a lua crescente.','#ffadc5','#80224b',22),
 ('glacio','Dragão de Safira','O guardião das neves desperta na cidadela de cristal.','#83edff','#143b99',23),
 ('fenix','Fênix da Alvorada','O último braseiro do baile acende um novo sol.','#ffca70','#ae2413',24)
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
 NULL,
 CASE WHEN piece IN ('border','effect') THEN jsonb_build_object(
 'style',CASE WHEN piece='border' THEN edge ELSE scene END,'speed',0.9,'intensity',0.88,'size',1)
 ELSE '{}'::jsonb END,900+(g.sort-14)*8+ord,1,'free',true,false,
 'exclusive','keep',true
FROM (VALUES
 ('rosal','Diadema de rosas','Espinhos de ouro','Jardim da meia-noite','Chuva de pétalas','Rosa lunar','Terraço do luar','Renda de rubi','magic','magic'),
 ('glacio','Serpente de safira','Escamas de gelo','Palácio boreal','Tempestade de cristal','Presa glacial','Montes de vidro','Trono do inverno','ice','ice'),
 ('fenix','Asas da alvorada','Anel de brasas','Templo do primeiro sol','Centelhas imortais','Pena solar','Horizonte em chamas','Ouro incandescente','fire','fire')
) AS themes(house,crown,rim,scenery,aura,emblem,landscape,interface,edge,scene)
JOIN public.cosmetic_collections g ON g.slug='supreme-'||house
CROSS JOIN unnest(g.required_slots) WITH ORDINALITY AS slots(piece,ord);
--> statement-breakpoint
INSERT INTO public.ball_rules(id,kind,day,name,body,spec)
SELECT g.slug,'shop',d,g.name,g.description,jsonb_build_object('price',price,'items',
 (SELECT jsonb_agg(slug ORDER BY sort) FROM public.cosmetics WHERE collection_slug=g.slug))
FROM (VALUES ('supreme-rosal',1,200),('supreme-glacio',3,650),('supreme-fenix',6,1000)) p(slug,d,price)
JOIN public.cosmetic_collections g USING(slug);
--> statement-breakpoint
-- Extend only the existing event allowlists. Keep the transactional checkout and grants.
DO $$
DECLARE fn regprocedure; src text; old_list text;
BEGIN
 FOREACH fn IN ARRAY ARRAY['public.ball_action(text,text,jsonb)'::regprocedure,
  'public.ball_metrics(uuid,date)'::regprocedure,'public.ball_view(text,integer)'::regprocedure] LOOP
  src:=pg_get_functiondef(fn);
  old_list:=CASE WHEN fn='public.ball_view(text,integer)'::regprocedure
    THEN '''memorias-celebracao'',''royal-masquerade''' ELSE '''royal-masquerade'',''memorias-celebracao''' END;
  IF position(old_list IN src)=0 THEN RAISE EXCEPTION 'Lista de coleções ausente em %',fn; END IF;
  EXECUTE replace(src,old_list,old_list||',''supreme-rosal'',''supreme-glacio'',''supreme-fenix''');
 END LOOP;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.eternal_year_story(p_year int DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); today date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
 y int:=coalesce(p_year,extract(year from today)::int); first_date date; last_date date;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 IF y<>0 AND y NOT BETWEEN 1900 AND extract(year from today) THEN RAISE EXCEPTION 'Ano inválido.';END IF;
 first_date:=CASE WHEN y=0 THEN '-infinity'::date ELSE make_date(y,1,1) END;
 last_date:=CASE WHEN y=0 THEN today ELSE least(today,make_date(y,12,31)) END;
 RETURN (
 WITH mine AS (SELECT read_on,manga_id FROM public.chapter_reads WHERE user_id=u AND read_on BETWEEN first_date AND last_date),
 days AS (SELECT read_on,count(*) n,read_on-row_number() OVER(ORDER BY read_on)::int island FROM mine GROUP BY read_on),
 books AS (SELECT manga_id,count(*) n FROM mine GROUP BY manga_id),
 popular AS (SELECT manga_id,count(*) n FROM public.chapter_reads WHERE read_on BETWEEN first_date AND last_date GROUP BY manga_id),
 visible AS (SELECT id,title FROM public.manga WHERE published AND deleted_at IS NULL AND coalesce(age_rating,'') NOT LIKE '%18%')
 SELECT jsonb_build_object('year',y,'through',last_date,
 'years',ARRAY(SELECT DISTINCT extract(year from read_on)::int FROM public.chapter_reads WHERE user_id=u AND read_on<=today
 UNION SELECT extract(year from today)::int ORDER BY 1 DESC),
 'reads',(SELECT count(*) FROM mine),'works',(SELECT count(*) FROM books),'days',(SELECT count(*) FROM days),
 'first',(SELECT min(read_on) FROM days),'streak',coalesce((SELECT count(*) FROM days GROUP BY island ORDER BY 1 DESC LIMIT 1),0),
 'peak',(SELECT jsonb_build_object('date',read_on,'n',n) FROM days ORDER BY n DESC,read_on LIMIT 1),
 'months',(SELECT jsonb_object_agg(k,n) FROM (SELECT to_char(read_on,CASE WHEN y=0 THEN 'YYYY' ELSE 'MM' END) k,count(*) n FROM mine GROUP BY 1) a),
 'top',ARRAY(SELECT jsonb_build_object('name',title,'n',n) FROM books JOIN visible ON id=manga_id ORDER BY n DESC,title LIMIT 5),
 'genres',ARRAY(SELECT g.name FROM books b JOIN public.manga_genres mg USING(manga_id) JOIN public.genres g ON g.id=mg.genre_id GROUP BY g.name ORDER BY sum(n) DESC,g.name LIMIT 3),
 'total',coalesce((SELECT sum(n) FROM popular),0),
 'community',ARRAY(SELECT jsonb_build_object('name',title,'n',n) FROM popular JOIN visible ON id=manga_id ORDER BY n DESC,title LIMIT 5))
 );
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.eternal_year_story(int) FROM PUBLIC,anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.eternal_year_story(int) TO authenticated;
