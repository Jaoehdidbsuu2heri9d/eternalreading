-- Baile do Eclipse uses the existing catalog, inventory and Eternal Coins.
INSERT INTO public.cosmetic_collections (slug,name,description,category,accent,secondary,active,sort)
VALUES ('baile-do-eclipse','Baile do Eclipse','Quando a última estrela se apaga, uma borboleta branca pousa na luva da dama de rubi. Começa a valsa.','manhwa','#ffe09c','#771736',true,5);
--> statement-breakpoint
INSERT INTO public.cosmetics
  (slug,collection_slug,name,description,kind,rarity,preview,animation,media_url,frame_category,
   coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT sku,collection,name,description,kind,rarity,preview,animation,
       CASE WHEN asset IS NOT NULL THEN '/collections/' || asset END,
       CASE WHEN kind = 'frame' THEN (SELECT slug FROM public.frame_categories WHERE slug = category) END,
       price,coalesce(fx::jsonb,'{}'::jsonb),position,1,'free',true,true,'shop','keep',true
FROM (VALUES
 ('baile-tiara','baile-do-eclipse','Diadema de estrelas','Sete estrelas sobre fios de ouro, pérolas e um rubi em forma de gota.','frame','legendary','#ffdf92','glow','tiara.png','fantasia',1650,null,621),
 ('baile-safira','baile-do-eclipse','Ordem da safira','Asas de prata e cordões de gala guardam uma ametista sob o aro azul.','frame','legendary','#bca5ff','shimmer','safira.png','fantasia',1650,null,622),
 ('baile-renda','baile-do-eclipse','Rosas de veludo','Rosas vermelhas, renda preta e um laço de cetim com pingentes de rubi.','frame','rare','#ff627d','none','renda.png','classica',450,null,623),
 ('baile-eclipse','baile-do-eclipse','Sol da meia-noite','Duas borboletas emolduram um eclipse de ouro e madrepérola.','frame','epic','#ffd995','drift','eclipse.png','fantasia',950,null,624),
 ('baile-valsa','baile-do-eclipse','A última valsa','Sob a coroa de estrelas, os dois se encontram no salão azul.','banner','epic','#202447','drift','baile.jpg',null,950,null,625),
 ('baile-rubi','baile-do-eclipse','Dama de rubi','Uma borboleta branca ilumina a renda da luva entre pétalas escarlates.','banner','rare','#5a1123','none','rubi.jpg',null,550,null,626),
 ('baile-borboletas','baile-do-eclipse','Valsa das borboletas','Asas de pérola e ametista dançam entre estrelas suspensas em fios de ouro.','effect','legendary','linear-gradient(135deg,#7248ce,#bc94ff,#fff0bd)','drift',null,null,1900,'{"style":"butterflies","speed":0.9,"intensity":1,"size":1}',627),
 ('baile-aura','baile-do-eclipse','Órbita de ouro','Pequenos pontos de luz dourada acompanham o contorno do avatar.','border','rare','#ffd576','glow',null,null,550,'{"style":"orbit","speed":0.7,"intensity":0.88,"size":1}',628),
 ('baile-brocado','baile-do-eclipse','Brocado real','Fios de ouro formam um bordado sobre seda azul e vinho.','background','epic','#19162d','shimmer','brocado.svg',null,950,null,629),
 ('baile-insignia','baile-do-eclipse','Convite de marfim','Uma pequena borboleta perolada guarda um rubi entre as asas.','badge','uncommon','#ffdf9f','none','borboleta.svg',null,0,null,630)
) AS art(sku,collection,name,description,kind,rarity,preview,animation,asset,category,price,fx,position);
