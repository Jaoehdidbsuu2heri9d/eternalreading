-- Uma única instrução atômica. A reexecução preserva edições do catálogo.
WITH collection AS (
  INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort)
  VALUES ('reliquias-do-crepusculo','Relíquias do Crepúsculo',
    'Entre o último raio de sol e a primeira estrela, oito sonhos e oito pesadelos ganham vida. Cada moldura invoca uma animação própria.',
    'original','#ffb9dd','#422467',true,4)
  ON CONFLICT (slug) DO NOTHING
)
INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT 'relic-' || sku,'reliquias-do-crepusculo',label,details,'frame',tier,tint,'drift',
 (SELECT slug FROM public.frame_categories WHERE slug='fantasia'),
 price,'{}'::jsonb,position,1,'free',true,true,'shop','keep',true FROM (VALUES
 ('cat','Miau de Algodão','Gatinhos saltam de um arco de orelhas rosadas.','rare','#ff92c1',550,721),
 ('bunny','Coelho de Mochi','Coelhinhos de leite pulam em pares sob as estrelas.','rare','#c8a1ff',550,722),
 ('berry','Morango de Mel','Morangos maduros caem entre folhas de hortelã.','rare','#ff536e',500,723),
 ('jelly','Água-viva de Neon','Pequenas águas-vivas sobem numa corrente luminosa.','epic','#58e6ff',1200,724),
 ('sakura','Primavera de Seda','Uma brisa espalha flores de cerejeira pelo perfil.','epic','#ffafcb',1100,725),
 ('heart','Correio de Cupido','Corações alados pulsam em dois tempos.','rare','#ff628c',600,726),
 ('koi','Lago de Âmbar','Carpas douradas giram ao redor do retrato.','epic','#ff9946',1200,727),
 ('moth','Mariposa Lunar','Asas de turquesa se abrem à luz das estrelas.','legendary','#79ffdf',2400,728),
 ('bolt','Raio do Caos','Descargas de âmbar cruzam o céu em zigue-zague.','epic','#ffcf39',1250,729),
 ('frost','Trono Glacial','Cristais de gelo brotam em uma coroa de seis pontas.','legendary','#80cfff',2400,730),
 ('oni','Máscara do Exílio','Máscaras de guerra avançam entre chifres de brasa.','mythic','#ff4938',3400,731),
 ('eclipse','Sol do Abismo','Astros escuros se alinham e revelam uma coroa solar.','legendary','#ffbc63',2600,732),
 ('raven','Corvos do Ocaso','Uma revoada de corvos atravessa o crepúsculo.','legendary','#a487ff',2500,733),
 ('kraken','Kraken Espectral','Tentáculos de jade emergem das profundezas.','mythic','#2fe0b7',3400,734),
 ('rose','Rosa de Sangue','Rosas carmesim desabrocham entre espinhos de ouro.','epic','#ff315f',1300,735),
 ('time','Ampulheta do Fim','Ampulhetas de safira viram ao mesmo tempo e reiniciam o ciclo.','mythic','#839cff',3600,736)
) AS art(sku,label,details,tier,tint,price,position)
ON CONFLICT (slug) DO NOTHING;
