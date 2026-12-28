-- Permanent additions only. Beta classes, accepted awakenings, XP and talents remain authoritative.
CREATE SCHEMA system_v2;
REVOKE ALL ON SCHEMA system_v2 FROM PUBLIC,anon,authenticated;
CREATE TABLE system_v2.heroes(
  owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  revision int NOT NULL DEFAULT 0, peak int NOT NULL DEFAULT 0,
  allocation int[] NOT NULL DEFAULT '{0,0,0,0,0,0}',
  unlocked text[] NOT NULL DEFAULT '{}', mantle text NOT NULL DEFAULT '',
  learned jsonb NOT NULL DEFAULT '{}', equipped text[] NOT NULL DEFAULT '{}',
  gear jsonb NOT NULL DEFAULT '{}', worn jsonb NOT NULL DEFAULT '{}'
);
ALTER TABLE system_v2.heroes ENABLE ROW LEVEL SECURITY;
CREATE TABLE system_v2.catalog(
  code text PRIMARY KEY, label text UNIQUE NOT NULL, kind text NOT NULL,
  school text, stat int NOT NULL CHECK(stat BETWEEN 1 AND 6),
  boost int NOT NULL, goal int NOT NULL, rarity int NOT NULL
);
REVOKE ALL ON ALL TABLES IN SCHEMA system_v2 FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Each school has eight techniques, six passives, three ultimates and three class arts.
WITH schools(role_id,affinity,names) AS (VALUES
 ('monarch',5,'Corte Real|Édito da Aurora|Passo Imperial|Selo de Ouro|Lanças do Sol|Ordem de Cerco|Prisão de Âmbar|Espada do Soberano|Voz do Rei|Sangue Azul|Guarda de Honra|Olho Divino|Vontade de Ferro|Autoridade Real|Queda do Império|Domínio Absoluto|Juízo dos Reis|Trono Solar|Coroa do Infinito|Legião Celestial'),
 ('mage',4,'Dardo Arcano|Lança de Gelo|Onda Etérea|Raio Astral|Correntes de Mana|Círculo de Cinzas|Cometa Azul|Corte Dimensional|Mente Clara|Fluxo Místico|Escudo Rúnico|Visão Astral|Reserva Arcana|Memória Infinita|Colapso Estelar|Tempestade de Éter|Zero Absoluto|Biblioteca Viva|Orbe da Criação|Eclipse Arcano'),
 ('assassin',2,'Golpe Duplo|Passo Fantasma|Faca de Névoa|Dança das Lâminas|Salto do Corvo|Marca Silenciosa|Agulha Lunar|Rasgo do Véu|Instinto Felino|Mãos Leves|Manto Escuro|Olhos de Águia|Reflexos de Aço|Sexto Sentido|Noite sem Fim|Mil Cortes|Execução Carmesim|Sombra Gêmea|Lótus de Sangue|Vazio entre Segundos'),
 ('paladin',3,'Escudo de Luz|Martelo Sagrado|Investida Radiante|Prece Solar|Muralha de Ferro|Círculo Santo|Lança da Justiça|Pilar Celeste|Regeneração|Coração Valente|Pele de Pedra|Vigília|Proteção Divina|Fé Inabalável|Última Fortaleza|Aurora Imortal|Segunda Vida|Juramento Branco|Égide do Amanhã|Santuário Eterno'),
 ('necromancer',6,'Toque Frio|Lança Óssea|Extração Sombria|Garra Espectral|Chamado dos Mortos|Vínculo das Almas|Chama Fúnebre|Maré de Ossos|Pacto Antigo|Fôlego Sombrio|Armadura Óssea|Olhar do Além|Eco das Almas|Sorte Macabra|Exército dos Caídos|Lua dos Mortos|Abismo Faminto|Rei dos Espectros|Grimório Proibido|Portão do Além')
)
INSERT INTO system_v2.catalog
SELECT role_id||'-'||i, title,
 CASE WHEN i<=8 THEN 'active' WHEN i<=14 THEN 'passive' WHEN i<=17 THEN 'ultimate' ELSE 'exclusive' END,
 role_id,CASE WHEN i>=15 THEN affinity ELSE 1+(i+affinity-2)%6 END,
 1+tier,goal,tier
FROM schools CROSS JOIN LATERAL unnest(string_to_array(names,'|')) WITH ORDINALITY t(title,i)
CROSS JOIN LATERAL (SELECT (ARRAY[0,2,5,12,25,45,80,150,0,5,15,35,70,120,20,90,200,0,50,180])[i] goal) g
CROSS JOIN LATERAL (SELECT CASE WHEN goal>=180 THEN 6 WHEN goal>=90 THEN 5 WHEN goal>=40 THEN 4 WHEN goal>=15 THEN 3 WHEN goal>=5 THEN 2 ELSE 1 END tier) r;
INSERT INTO system_v2.catalog VALUES
 ('dawn','Herdeiro da Aurora','class',NULL,1,3,3,1),
 ('mist','Dançarino da Névoa','class',NULL,2,5,10,2),
 ('bastion','Guardião da Citadela','class',NULL,3,7,25,3),
 ('oracle','Oráculo das Marés','class',NULL,4,9,50,4),
 ('abyss','Monarca do Abismo','class',NULL,5,12,100,5),
 ('fate','Tecelão do Destino','class',NULL,6,15,200,6),
 ('hidden','Arquivista do Fim','class',NULL,4,18,250,7),
 ('leather','Couraça do Errante','armor',NULL,3,2,0,1),
 ('mail','Malha do Vendaval','armor',NULL,2,4,15,2),
 ('sun','Armadura do Zênite','armor',NULL,1,7,50,4),
 ('moon','Manto da Lua Morta','armor',NULL,4,10,150,5),
 ('eye','Brinco de Vidro','accessory',NULL,5,2,3,1),
 ('ring','Anel de Jade','accessory',NULL,6,4,20,3),
 ('chain','Corrente do Titã','accessory',NULL,3,7,75,4),
 ('seal','Selo do Ocaso','accessory',NULL,4,10,175,5),
 ('quill','Pena do Primeiro Autor','relic',NULL,4,3,10,2),
 ('bell','Sino do Vazio','relic',NULL,5,6,35,3),
 ('star','Estrela Partida','relic',NULL,6,9,100,5),
 ('hour','Ampulheta Primordial','relic',NULL,2,12,200,6);
--> statement-breakpoint
CREATE FUNCTION public.system_v2_hub(p_action text DEFAULT 'view',p_code text DEFAULT '',p_revision int DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 u uuid:=auth.uid(); h system_v2.heroes%ROWTYPE; item system_v2.catalog%ROWTYPE;
 role_id text; n int; mastery int; weapon text; idx int; cap int; lvl int; spent int;
 points int; books int; fragments int; stones int; scrolls int;
 stats int[]; assets jsonb; bonus record;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 SELECT role_name INTO role_id FROM public.rpg_players WHERE player=u FOR SHARE;
 IF role_id IS NULL THEN RAISE EXCEPTION 'Escolha sua classe no salão.'; END IF;
 SELECT * INTO h FROM system_v2.heroes WHERE owner_id=u;
 IF NOT FOUND THEN
  INSERT INTO system_v2.heroes(owner_id) VALUES(u) ON CONFLICT DO NOTHING;
 END IF;
 SELECT * INTO h FROM system_v2.heroes WHERE owner_id=u FOR UPDATE;
 IF p_action IS NULL OR (p_action<>'view' AND p_revision IS DISTINCT FROM h.revision) THEN
  RAISE EXCEPTION 'Ficha alterada. Atualize antes de continuar.';
 END IF;
 SELECT greatest(h.peak,count(*)) INTO n FROM public.chapter_reads WHERE user_id=u;
 SELECT coalesce(max(mastery_level),0) INTO mastery FROM
 (SELECT a.mastery mastery_level FROM public.reader_awakenings a WHERE a.user_id=u) m;
 SELECT l.weapon INTO weapon FROM hunters.loadouts l WHERE l.uid=u;
 -- Lifetime budgets use confirmed chapters, not a repeatable claim or wallet balance.
 SELECT coalesce(sum(v),0) INTO spent FROM unnest(h.allocation) v;
 points:=3+least(600,n/3)-spent;
 SELECT 5+least(95,n/3)-count(*), n/2-coalesce(sum((value::int-1)*value::int/2),0)
 INTO books,fragments FROM jsonb_each_text(h.learned);
 SELECT n/5-coalesce(sum((value::int-1)*value::int/2),0) INTO stones FROM jsonb_each_text(h.gear);
 scrolls:=least(7,n/3)-cardinality(h.unlocked);
 IF p_action='allocate' THEN
  IF p_code IS NULL OR p_code !~ '^[1-6]:(1|5|10)$' THEN RAISE EXCEPTION 'Atributo inválido'; END IF;
  idx:=split_part(p_code,':',1)::int; spent:=split_part(p_code,':',2)::int;
  IF points<spent THEN RAISE EXCEPTION 'Pontos insuficientes'; END IF;
  h.allocation[idx]:=h.allocation[idx]+spent;
 ELSIF p_action='reset' THEN
  h.allocation:='{0,0,0,0,0,0}';
 ELSIF p_action<>'view' THEN
  SELECT * INTO item FROM system_v2.catalog WHERE code=p_code;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item inválido'; END IF;
  IF item.kind='class' THEN
   IF p_action='awaken' AND n>=item.goal AND scrolls>0 AND (item.code<>'hidden' OR mastery>=2)
     AND NOT item.code=ANY(h.unlocked) THEN
    h.unlocked:=array_append(h.unlocked,item.code);
   ELSIF p_action='equip' AND item.code=ANY(h.unlocked) THEN
    h.mantle:=CASE WHEN h.mantle=item.code THEN '' ELSE item.code END;
   ELSE RAISE EXCEPTION 'Despertar indisponível'; END IF;
  ELSIF item.school IS NOT NULL THEN
   lvl:=coalesce((h.learned->>item.code)::int,0);
   IF p_action='learn' AND lvl=0 AND n>=item.goal AND books>0 THEN
    h.learned:=h.learned||jsonb_build_object(item.code,1);
   ELSIF p_action='upgrade' AND lvl BETWEEN 1 AND 4 AND fragments>=lvl THEN
    h.learned:=h.learned||jsonb_build_object(item.code,lvl+1);
   ELSIF p_action='equip' AND lvl>0 THEN
    IF item.code=ANY(h.equipped) THEN
     h.equipped:=array_remove(h.equipped,item.code);
    ELSE
     IF item.kind='exclusive' AND item.school<>role_id THEN RAISE EXCEPTION 'Classe incompatível'; END IF;
     cap:=CASE item.kind WHEN 'active' THEN 4 WHEN 'passive' THEN 3 ELSE 1 END;
     IF (SELECT count(*) FROM system_v2.catalog WHERE code=ANY(h.equipped) AND kind=item.kind)>=cap THEN
      RAISE EXCEPTION 'Espaços ocupados'; END IF;
     h.equipped:=array_append(h.equipped,item.code);
    END IF;
   ELSE RAISE EXCEPTION 'Habilidade indisponível'; END IF;
  ELSE
   lvl:=coalesce((h.gear->>item.code)::int,0);
   IF p_action='claim' AND lvl=0 AND n>=item.goal THEN
    h.gear:=h.gear||jsonb_build_object(item.code,1);
   ELSIF p_action='upgrade' AND lvl BETWEEN 1 AND 4 AND stones>=lvl THEN
    h.gear:=h.gear||jsonb_build_object(item.code,lvl+1);
   ELSIF p_action='equip' AND lvl>0 THEN
    IF h.worn->>item.kind=item.code THEN h.worn:=h.worn-item.kind;
    ELSE h.worn:=h.worn||jsonb_build_object(item.kind,item.code); END IF;
   ELSE RAISE EXCEPTION 'Equipamento indisponível'; END IF;
  END IF;
 END IF;
 IF p_action<>'view' THEN
  UPDATE system_v2.heroes SET revision=h.revision+1,peak=n,allocation=h.allocation,unlocked=h.unlocked,
   mantle=h.mantle,learned=h.learned,equipped=h.equipped,gear=h.gear,worn=h.worn WHERE owner_id=u;
  RETURN public.system_v2_hub();
 END IF;
 IF n>h.peak THEN UPDATE system_v2.heroes SET peak=n WHERE owner_id=u; END IF;
 stats:=h.allocation;
 FOR idx IN 1..6 LOOP stats[idx]:=stats[idx]+10+least(100,n/10); END LOOP;
 idx:=array_position(ARRAY['monarch','assassin','paladin','mage','necromancer'],role_id);
 IF idx IS NOT NULL THEN stats[idx]:=stats[idx]+5; END IF;
 idx:=array_position(ARRAY['blade','daggers','lance','book','katana','scythe'],weapon);
 IF idx IS NOT NULL THEN stats[idx]:=stats[idx]+6; END IF;
 FOR bonus IN SELECT stat,boost+coalesce((h.learned->>code)::int,(h.gear->>code)::int,1)-1 amount
 FROM system_v2.catalog WHERE code=h.mantle OR code=h.worn->>kind OR
 (code=ANY(h.equipped) AND (kind<>'exclusive' OR school=role_id))
 LOOP stats[bonus.stat]:=stats[bonus.stat]+bonus.amount; END LOOP;
 SELECT jsonb_agg(to_jsonb(c) ORDER BY goal,code) INTO assets FROM system_v2.catalog c
 WHERE code<>'hidden' OR (n>=250 AND mastery>=2) OR code=ANY(h.unlocked);
 RETURN jsonb_build_object('revision',h.revision,'reads',n,'points',points,'books',books,'fragments',fragments,
 'stones',stones,'scrolls',scrolls,'stats',stats,'allocation',h.allocation,'unlocked',h.unlocked,'mantle',h.mantle,
 'learned',h.learned,'equipped',h.equipped,'gear',h.gear,'worn',h.worn,'catalog',assets,'role',role_id,
 'weapon',weapon,'hp',100+stats[3]*12+stats[1]*3,'mp',50+stats[4]*10+stats[5]*2);
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.system_v2_hub(text,text,int) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.system_v2_hub(text,text,int) TO authenticated;
