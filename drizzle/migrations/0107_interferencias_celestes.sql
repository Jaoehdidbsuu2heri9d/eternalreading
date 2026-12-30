-- Only a validated chapter may originate an interference. Names and stories stay private until found.
CREATE TABLE divinity.skies (
 id int PRIMARY KEY, deity text UNIQUE NOT NULL, constellation text UNIQUE NOT NULL, school text NOT NULL
);
CREATE TABLE divinity.secrets (
 id int PRIMARY KEY CHECK(id BETWEEN 1 AND 50), sky int NOT NULL REFERENCES divinity.skies,
 title text UNIQUE NOT NULL, story text NOT NULL, skill text UNIQUE NOT NULL, stat int NOT NULL,
 chapters int NOT NULL, gate text NOT NULL CHECK(gate IN ('obra','obras','dias','destino','estagio','familiares')),
 required int NOT NULL, code text GENERATED ALWAYS AS ('sky-'||id) STORED UNIQUE
);
ALTER TABLE divinity.skies ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON divinity.skies,divinity.secrets FROM PUBLIC,anon,authenticated;
ALTER TABLE divinity.souls ADD COLUMN last_secret int NOT NULL DEFAULT 0,
 ADD COLUMN secret_misses int NOT NULL DEFAULT 0;
--> statement-breakpoint
INSERT INTO divinity.skies VALUES
 (1,'Aelion, deus da aurora','Falcão de Âmbar','paladin'),
 (2,'Névara, deusa dos sonhos','Lebre de Vidro','mage'),
 (3,'Tharos, deus das marés','Leviatã Azul','monarch'),
 (4,'Véspera, deusa do silêncio','Corvo sem Sombra','assassin'),
 (5,'Odran, deus dos exilados','Lobo Errante','necromancer'),
 (6,'Iriá, deusa das colheitas','Cerva dos Mil Sóis','paladin'),
 (7,'Kairon, deus dos instantes','Serpente do Meridiano','assassin'),
 (8,'Zaira, deusa das tempestades','Tigre de Cobalto','monarch'),
 (9,'Morven, deus dos epitáfios','Baleia de Ossos','necromancer'),
 (10,'Elyra, deusa da criação','Olho do Infinito','mage');
INSERT INTO divinity.secrets(id,sky,title,story,skill,stat,chapters,gate,required) VALUES
 (1,1,'O sol na margem','Um falcão risca a página. A pena que ele deixa ainda guarda a luz do primeiro dia.','Pluma do Alvorecer',5,3,'obra',1),
 (2,1,'A muralha de cera','A cidade derrete ao amanhecer. Um anjo pede que você sustente o sol por um instante.','Escudo de Âmbar',3,12,'obra',5),
 (3,1,'Cinzas do meio-dia','No pátio de um templo vazio, sua sombra empunha uma lança de fogo.','Estocada Solar',1,34,'estagio',1),
 (4,1,'O farol enterrado','Um faroleiro cego entrega a última chama aos seus cuidados. Ela aponta para casa.','Vigília dos Clarões',6,95,'dias',4),
 (5,1,'Aurora em julgamento','Os juízes da noite condenaram o sol. Só sua voz pode suspender a sentença.','Veredicto da Manhã',1,240,'destino',3),
 (6,2,'Um sonho emprestado','Uma lebre dorme entre duas palavras. Em seus olhos fechados, você vê um caminho.','Passo de Cristal',2,4,'obra',2),
 (7,2,'Travesseiro de estrelas','Uma criança oferece uma estrela em troca do pesadelo que você acaba de atravessar.','Sono de Safira',4,18,'dias',2),
 (8,2,'O teatro adormecido','As máscaras se viram para a plateia. Uma delas tem seu rosto e sussurra o próximo golpe.','Máscara Onírica',5,45,'obras',3),
 (9,2,'A décima terceira hora','No sonho de um gigante, seus passos acordam um exército de miniaturas.','Marcha dos Sonâmbulos',3,111,'familiares',1),
 (10,2,'O despertar impossível','Você acorda dentro da mesma página pela sétima vez. Uma rachadura aparece no céu.','Ruptura do Sonho',4,285,'estagio',3),
 (11,3,'Maré de tinta','A tinta sobe até seus dedos. Uma criatura imensa respira sob a superfície.','Pulso Abissal',1,6,'obra',3),
 (12,3,'O sino afogado','Um sino toca no fundo do oceano. A cada badalada seus pulmões se enchem de ar.','Fôlego das Fossas',3,22,'obra',10),
 (13,3,'A bússola de sal','O ponteiro gira entre três destinos e para no nome de um navio desaparecido.','Rota do Náufrago',6,58,'destino',2),
 (14,3,'Ilha à deriva','Sob a areia há escamas. O leviatã permite que você conduza sua próxima travessia.','Rédeas da Correnteza',2,132,'obras',5),
 (15,3,'A última costa','Toda a água recua. Na linha do horizonte, um tridente espera sua ordem.','Dilúvio das Sete Coroas',1,320,'dias',7),
 (16,4,'O espaço entre falas','Uma voz apaga o próprio som e deixa três pegadas no ar.','Gesto Mudo',2,9,'obra',4),
 (17,4,'Mensageiro sem rosto','O corvo traz uma carta em branco. A mensagem aparece quando você fecha os olhos.','Leitura às Cegas',5,28,'obras',2),
 (18,4,'O pacto das cortinas','Atrás do pano, um assassino oferece o segredo de caminhar sem fazer o mundo notar.','Véu do Intervalo',2,66,'dias',3),
 (19,4,'Biblioteca sem ecos','Um livro se abre sozinho. Cada som que entra nele se transforma em uma lâmina.','Adaga do Silêncio',1,145,'obra',32),
 (20,4,'O último aplauso','Uma rainha ergue a mão. O mundo inteiro prende a respiração, menos você.','Domínio da Quietude',5,360,'estagio',4),
 (21,5,'Estrada sem volta','Um lobo fareja a trilha de quem foi apagado da história. Ele aceita sua companhia.','Faro do Exílio',5,11,'obras',2),
 (22,5,'A fogueira vazia','Cinco tigelas cercam uma fogueira. Quando você se senta, uma sexta aparece.','Abrigo dos Sem Nome',3,32,'dias',2),
 (23,5,'A patrulha perdida','Seu familiar rosna para uma ponte vazia. Os guardas esquecidos voltam a marchar.','Alcateia Espectral',1,73,'familiares',1),
 (24,5,'Mapa de cicatrizes','Um andarilho desenha em seu braço a estrada que liga os mundos banidos.','Atalho dos Condenados',2,160,'destino',3),
 (25,5,'Retorno do rei ausente','Mil exilados ajoelham diante de um trono vazio. O manto se ergue e escolhe você.','Regência dos Esquecidos',4,405,'obras',8),
 (26,6,'O grão dourado','Uma semente brota onde sua sombra toca o chão. A primeira folha tem seu nome.','Sorte da Semeadura',6,14,'obra',6),
 (27,6,'Jardim de ferro','As flechas fincadas no solo florescem. A cerva ensina você a colher suas pontas.','Espinhos de Aço',1,39,'estagio',1),
 (28,6,'Fruto de inverno','Há uma única maçã na árvore congelada. Dentro dela ainda é verão.','Seiva Perene',3,88,'dias',4),
 (29,6,'A vinha suspensa','Raízes pendem do céu. Cada fruto guarda a lembrança de uma escolha sua.','Memória do Pomar',4,185,'destino',4),
 (30,6,'Safra dos cometas','O campo se ilumina. Seus companheiros encontram um sol adormecido em cada espiga.','Colheita de Supernovas',6,450,'familiares',2),
 (31,7,'Um segundo perdido','O relógio tropeça. Antes que o ponteiro volte ao lugar, você atravessa a distância.','Salto de Instante',2,17,'obra',8),
 (32,7,'O relógio invertido','Uma ampulheta devolve à sua mão um grão de areia que ainda vai cair.','Presságio de Quartzo',5,48,'obras',3),
 (33,7,'Duelo com o amanhã','Seu adversário é você um dia mais velho. Ele revela a abertura no próprio golpe.','Corte do Futuro',1,99,'dias',5),
 (34,7,'A serpente imóvel','Uma serpente dá a volta no horizonte. Entre as escamas, a passagem do tempo cessa.','Pele de Eternidade',3,200,'estagio',3),
 (35,7,'O minuto roubado','Todos os relógios param. O deus dos instantes devolve a você o minuto que faltava.','Reversão do Meridiano',4,500,'obra',60),
 (36,8,'Antes do trovão','Seu cabelo se arrepia. Um tigre corre pelo céu e pousa sobre a ponta de sua espada.','Garra de Cobalto',1,21,'destino',1),
 (37,8,'A chuva de baixo','As gotas sobem do chão. Entre elas, você encontra uma escada até as nuvens.','Degraus do Ciclone',2,55,'obra',16),
 (38,8,'O tambor da montanha','O trovão acompanha seu pulso. Um tambor esquecido responde de dentro da rocha.','Coração de Granito',3,118,'obras',4),
 (39,8,'A dança dos para-raios','Seu familiar desvia de cada raio antes de ele nascer. Por um instante vocês dividem a visão.','Reflexo da Tormenta',5,235,'familiares',2),
 (40,8,'O cetro partido','Dois relâmpagos disputam o céu. Você une as metades de um cetro e a tempestade se curva.','Soberania do Trovão',1,550,'dias',9),
 (41,9,'A lápide em branco','Uma pedra aguarda o nome de um herói. Você escreve uma promessa em seu lugar.','Juramento de Basalto',3,26,'dias',2),
 (42,9,'O barqueiro de ossos','O barqueiro dispensa a moeda. Em troca de uma história, oferece passagem entre as margens.','Travessia Pálida',6,62,'obras',4),
 (43,9,'Canto sob a terra','O canto de uma baleia atravessa o cemitério. Cada túmulo responde com uma memória.','Coro das Profundezas',4,128,'destino',3),
 (44,9,'O soldado de mármore','Uma estátua abandona a guarda do mausoléu. Sua espada ainda se lembra de lutar.','Gume do Epitáfio',1,280,'obra',45),
 (45,9,'A procissão celeste','Um cortejo de estrelas carrega a noite em um caixão. A baleia abre a boca e engole o fim.','Réquiem do Firmamento',6,620,'estagio',5),
 (46,10,'A página que observa','Um olho se abre no espaço entre os quadros. Ele pisca quando você pensa em virar a página.','Íris do Vazio',5,30,'obra',12),
 (47,10,'Constelação incompleta','Falta uma estrela para o desenho ganhar vida. A ponta do seu dedo começa a brilhar.','Traço Estelar',4,80,'destino',2),
 (48,10,'Rascunho do mundo','Montanhas de papel se dobram diante de você. Uma linha muda o curso de um rio.','Dobra da Realidade',2,175,'obras',6),
 (49,10,'A tinta primordial','Um frasco contém a primeira cor que existiu. Uma gota se desprende e flutua até você.','Pigmento da Origem',6,380,'dias',8),
 (50,10,'Interferência na criação','Uma existência atravessou a margem do universo. Por um segundo, você enxerga as mãos que escrevem o mundo.','Olhos do Criador',5,500,'destino',5);
--> statement-breakpoint
-- Same non-milestone goal as pacts. All schools may equip these skills.
INSERT INTO system_v2.catalog(code,label,kind,school,stat,boost,goal,rarity)
 SELECT e.code,e.skill,(ARRAY['passive','active','passive','active','ultimate'])[r],
 s.school,e.stat,(ARRAY[3,4,5,6,8])[r],2147483647,
 CASE WHEN e.id=50 THEN 11 ELSE (ARRAY[4,5,6,8,9])[r] END
 FROM divinity.secrets e JOIN divinity.skies s ON s.id=e.sky
 CROSS JOIN LATERAL (SELECT 1+(e.id-1)%5 AS r) pos;
--> statement-breakpoint
CREATE FUNCTION divinity.interference(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE s divinity.souls; e divinity.secrets; sky divinity.skies; art system_v2.catalog;
 pool int[]; works int; days int; here int; chance int; chosen int; gift uuid; item jsonb;
BEGIN
 SELECT * INTO STRICT s FROM divinity.souls WHERE uid=u FOR UPDATE;
 IF s.total<3 OR s.total-s.last_secret<3 THEN RETURN NULL; END IF;
 IF (SELECT count(*) FROM system_v2.drops WHERE owner_id=u AND milestone<0)>=50 THEN RETURN NULL; END IF;
 SELECT count(DISTINCT manga_id),count(DISTINCT read_on),count(*) FILTER(WHERE manga_id=w)
 INTO works,days,here FROM public.chapter_reads WHERE user_id=u;
 SELECT array_agg(x.id) INTO pool FROM divinity.secrets x
 WHERE x.chapters<=s.total AND x.required<=CASE x.gate
  WHEN 'obra' THEN here WHEN 'obras' THEN works WHEN 'dias' THEN days
  WHEN 'destino' THEN cardinality(s.choices) WHEN 'estagio' THEN s.stage
  WHEN 'familiares' THEN cardinality(s.pets) END
 AND NOT EXISTS(SELECT FROM system_v2.drops d WHERE d.owner_id=u AND d.milestone=-x.id)
 AND NOT EXISTS(SELECT FROM system_v2.heroes h WHERE h.owner_id=u AND h.learned ? x.code);
 IF pool IS NULL THEN RETURN NULL; END IF;

 -- The final gift rolls independently of luck and the ordinary guarantee.
 IF 50=ANY(pool) AND random()<0.0005 THEN
   chosen:=50;
 ELSE
   pool:=array_remove(pool,50);
   IF cardinality(pool)=0 THEN RETURN NULL; END IF;
   SELECT 15+least(10,greatest(0,stats[6]-10)/5) INTO chance FROM anomaly.build(u);
   IF s.last_secret>0 AND s.secret_misses<9 AND random()*100>=chance THEN
     UPDATE divinity.souls SET secret_misses=secret_misses+1 WHERE uid=u;
     RETURN NULL;
   END IF;
   chosen:=pool[1+floor(random()*cardinality(pool))::int];
 END IF;
 SELECT * INTO STRICT e FROM divinity.secrets WHERE id=chosen;
 SELECT * INTO STRICT sky FROM divinity.skies WHERE id=e.sky;
 SELECT * INTO STRICT art FROM system_v2.catalog WHERE code=e.code;
 item:=jsonb_build_object('code',art.code,'name',art.label,'rarity',art.rarity,'kind',art.kind,
   'secret',jsonb_build_object('title',e.title,'story',e.story,'sky',e.sky,'deity',sky.deity,
   'constellation',sky.constellation,'stat',art.stat,'boost',art.boost,'chapters',e.chapters,
   'gate',e.gate,'required',e.required,'total',s.total));
 -- Negative keys reserve a separate range from chapter milestones. Existing acceptance is idempotent.
 INSERT INTO system_v2.drops(owner_id,milestone,contents) VALUES(u,-chosen,jsonb_build_array(item))
 ON CONFLICT(owner_id,milestone) DO NOTHING RETURNING id INTO gift;
 IF gift IS NULL THEN RETURN NULL; END IF;
 UPDATE divinity.souls SET last_secret=total,secret_misses=CASE WHEN chosen=50 THEN secret_misses ELSE 0 END WHERE uid=u;
 RETURN jsonb_build_object('id',gift,'goal',s.total,'items',jsonb_build_array(item));
END $$;
REVOKE ALL ON FUNCTION divinity.interference(uuid,uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
ALTER FUNCTION divinity.advance(uuid,uuid) RENAME TO advance_106;
--> statement-breakpoint
CREATE FUNCTION divinity.advance(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; gift jsonb;
BEGIN
 result:=divinity.advance_106(u,w);
 IF result ? 'encounter' THEN RETURN result; END IF;
 BEGIN
   gift:=divinity.interference(u,w);
   IF gift IS NOT NULL THEN RETURN result||jsonb_build_object('secret',gift); END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Interference deferred (%)',SQLSTATE;
 END;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION divinity.advance(uuid,uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Reject only an outstanding secret. It can be drawn again with a fresh id.
CREATE FUNCTION public.decline_interference(p_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid();
BEGIN
 PERFORM 1 FROM system_v2.heroes WHERE owner_id=u FOR UPDATE;
 DELETE FROM system_v2.drops WHERE owner_id=u AND id=p_id AND milestone BETWEEN -50 AND -1
 AND accepted_at IS NULL AND contents->0 ? 'secret';
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE system_v2.heroes SET revision=revision+1 WHERE owner_id=u;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.decline_interference(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.decline_interference(uuid) TO authenticated;
--> statement-breakpoint
-- Keep unrevealed skills out of the public sheet. Preserve the event in the Codex after acceptance.
ALTER FUNCTION public.system_v2_hub(text,text,int) RENAME TO hub_before_skies;
ALTER FUNCTION public.hub_before_skies(text,text,int) SET SCHEMA divinity;
REVOKE ALL ON FUNCTION divinity.hub_before_skies(text,text,int) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.system_v2_hub(p_action text DEFAULT 'view',p_code text DEFAULT '',p_revision int DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE sheet jsonb; known jsonb; assets jsonb; waiting jsonb;
BEGIN
 IF p_action IS NULL THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 sheet:=divinity.hub_before_skies(p_action,p_code,p_revision);
 IF p_action IS DISTINCT FROM 'view' THEN RETURN sheet; END IF;
 SELECT coalesce(jsonb_object_agg(contents->0->>'code',contents->0->'secret'),'{}') INTO known
 FROM system_v2.drops WHERE owner_id=auth.uid() AND milestone<0;
 SELECT jsonb_agg(item ORDER BY pos) INTO assets FROM jsonb_array_elements(sheet->'catalog') WITH ORDINALITY a(item,pos)
 WHERE item->>'code' NOT LIKE 'sky-%' OR known ? (item->>'code') OR (sheet->'learned') ? (item->>'code');
 SELECT coalesce(jsonb_agg(CASE WHEN item->'items'->0 ? 'secret'
   THEN jsonb_set(item,'{goal}',item->'items'->0->'secret'->'total') ELSE item END ORDER BY pos),'[]')
 INTO waiting FROM jsonb_array_elements(sheet->'pending') WITH ORDINALITY a(item,pos);
 RETURN sheet||jsonb_build_object('catalog',assets,'pending',waiting,'skies',known);
END $$;
REVOKE ALL ON FUNCTION public.system_v2_hub(text,text,int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.system_v2_hub(text,text,int) TO authenticated;
--> statement-breakpoint
-- Triple only the beta finale, preserving the adaptive baseline and any damage already dealt.
CREATE FUNCTION era.final_strength(base int) RETURNS int LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
 SELECT least(2147483647,base::bigint*3)::int
$$;
CREATE FUNCTION era.strengthen_finale() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 NEW.hp:=era.final_strength(NEW.maximum)-(NEW.maximum-NEW.hp);
 NEW.maximum:=era.final_strength(NEW.maximum);
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION era.final_strength(int),era.strengthen_finale() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER strengthen_finale BEFORE INSERT ON anomaly.events
 FOR EACH ROW WHEN (NEW.finale) EXECUTE FUNCTION era.strengthen_finale();
UPDATE anomaly.events SET maximum=era.final_strength(maximum),hp=era.final_strength(maximum)-(maximum-hp)
 WHERE finale AND hp>0 AND NOT cancelled AND ends_at>now();
