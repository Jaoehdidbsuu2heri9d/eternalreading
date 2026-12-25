-- Six civil dates in São Paulo. Event-only balances are derived from an append-only ledger.
CREATE TABLE public.ball_rules(
 id text PRIMARY KEY CHECK(id ~ '^[a-z0-9_-]{1,48}$'),
 kind text NOT NULL CHECK(kind IN ('event','day','letter','mission','riddle','hunt','poll','shop','draw','honor')),
 day int NOT NULL CHECK(day BETWEEN 1 AND 6),
 name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 90),
 body text NOT NULL DEFAULT '' CHECK(length(body)<=800),
 active boolean NOT NULL DEFAULT true,
 spec jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(spec)='object' AND octet_length(spec::text)<8000)
);
CREATE TABLE public.ball_guests(
 uid uuid PRIMARY KEY REFERENCES public.profiles ON DELETE CASCADE,
 joined timestamptz NOT NULL DEFAULT now(), introduced boolean NOT NULL DEFAULT false,
 last_try timestamptz
);
CREATE TABLE public.ball_log(
 uid uuid REFERENCES public.ball_guests ON DELETE CASCADE, ref text NOT NULL,
 kind text NOT NULL, label text NOT NULL, amount int NOT NULL DEFAULT 0, token text, result text,
 items text[] NOT NULL DEFAULT '{}', stamp timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(uid,ref)
);
CREATE INDEX ball_votes ON public.ball_log(ref,result) WHERE kind='poll';
CREATE INDEX ball_recent ON public.ball_log(stamp DESC);
CREATE TABLE public.ball_mail(uid uuid REFERENCES public.ball_guests ON DELETE CASCADE,
 letter text REFERENCES public.ball_rules, received timestamptz DEFAULT now(), opened timestamptz, PRIMARY KEY(uid,letter));
CREATE TABLE public.ball_memories(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 uid uuid NOT NULL REFERENCES public.ball_guests ON DELETE CASCADE, body text NOT NULL CHECK(length(trim(body)) BETWEEN 3 AND 360),
 featured boolean NOT NULL DEFAULT false, hidden boolean NOT NULL DEFAULT false, stamp timestamptz NOT NULL DEFAULT now(), UNIQUE(uid,body));
CREATE TABLE public.ball_reactions(uid uuid REFERENCES public.ball_guests ON DELETE CASCADE,
 memory uuid REFERENCES public.ball_memories ON DELETE CASCADE, kind text CHECK(kind IN ('heart','report')), PRIMARY KEY(uid,memory,kind));
CREATE INDEX ball_reactions_memory ON public.ball_reactions(memory);
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['ball_rules','ball_guests','ball_log','ball_mail','ball_memories','ball_reactions'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC,anon,authenticated',t);
 END LOOP;
END $$;

INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort)
VALUES ('royal-masquerade','ROYAL MASQUERADE','O baile das máscaras de cristal.','original','#efb4e3','#522751',true,2),
('memorias-celebracao','Memórias da Celebração','Nossa História · dezembro de 2026.','original','#ffdb95','#433180',true,3);

INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,media_url,
 effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT 'ball-'||code,CASE WHEN royal THEN 'royal-masquerade' ELSE 'memorias-celebracao' END,
 label,'The Anniversary · '||label,slot,tier,color,CASE WHEN slot='banner' THEN 'drift' ELSE 'glow' END,
 CASE WHEN slot='frame' THEN 'fantasia' END,image,
 CASE WHEN slot IN ('border','effect') THEN jsonb_build_object('style',CASE WHEN slot='border' THEN 'magic' ELSE 'starfall' END,'speed',1,'size',1,'intensity',0.8) ELSE '{}'::jsonb END,
 1200+row_number() over(order by code),1,'free',true,false,'exclusive','keep',true
FROM (VALUES
 ('iris',false,'Íris, a anfitriã','badge','epic','#ecaaff','/anniversary/iris.webp'),
 ('explorer',false,'Explorador das Histórias','title','rare','#8edffe',NULL),
 ('key',false,'Relíquia da biblioteca','badge','legendary','#fbe292','/collections/tiara.png'),
 ('mask',true,'Valsa de ametista','frame','epic','#ecc0ff','/anniversary/valsa.svg'),
 ('rose',true,'Pétalas do salão','border','epic','#ff9adc',NULL),
 ('ballroom',true,'Salão dos espelhos','banner','legendary','#5d3969','/collections/baile.jpg'),
 ('stars',true,'Véu de estrelas','effect','mythic','#c9a9ff',NULL),
 ('night',true,'À meia-luz','background','rare','linear-gradient(130deg,#35143d,#101229,#58406d)',NULL),
 ('duke',true,'Duque da meia-noite','title','epic','#ebb7de',NULL),
 ('moon',true,'Lua da valsa','badge','rare','#b4cfff','/collections/lua.png'),
 ('court',false,'Biblioteca dos astros','banner','epic','#b69cef','/anniversary/biblioteca.webp'),
 ('queen',false,'Coroa de aurora','frame','legendary','#ffda91','/anniversary/coroa.svg'),
 ('history',false,'Parte da Nossa História','title','mythic','#ffd698',NULL),
 ('castle',false,'Palácio das memórias','banner','legendary','#987edb','/anniversary/castelo.webp'),
 ('reader',false,'Leitor dedicado','title','rare','#ecaaff',NULL),
 ('wander',false,'Viajante dos mundos','title','epic','#9adfff',NULL),
 ('collector',false,'Colecionador real','title','epic','#ee92ea',NULL),
 ('guest',false,'Convidado de honra','title','legendary','#ffda9a',NULL),
 ('keeper',false,'Guardião da comunidade','title','legendary','#ffda9a',NULL),
 ('founder',false,'Selo dos Fundadores','badge','mythic','#ffda9a','/collections/ouro.png')
) pieces(code,royal,label,slot,tier,color,image);
INSERT INTO public.ball_rules(id,kind,day,name,body,spec) VALUES
('ball','event','1','The Anniversary','Nossa História','{"start": "2026-12-26", "image": "/anniversary/castelo.webp", "reads": 2, "activity": 10, "limit": 3}'),
('day1','day','1','O Convite Real','Ao tocar o lacre, seu nome surge no livro do palácio. Íris espera por você nos portões.','{"amount": 200, "items": ["ball-iris"], "token": "spin"}'),
('day2','day','2','A Biblioteca Secreta','Três objetos guardam as palavras que abrem a passagem da biblioteca.','{"amount": 300, "items": ["ball-explorer"], "token": "chest"}'),
('day3','day','3','O Baile de Máscaras','À terceira badalada, os espelhos revelam as histórias que carregamos.','{"amount": 250, "items": ["ball-mask", "ball-rose"], "token": ""}'),
('day4','day','4','O Portal dos Desejos','Deixe dois desejos nas águas do portal. Observe o que as estrelas devolvem.','{"amount": 400, "items": [], "token": "double"}'),
('day5','day','5','A Coroação','No trono, um livro aberto. Cada leitor escreveu uma linha desta história.','{"amount": 500, "items": ["ball-court"], "token": "epic"}'),
('day6','day','6','A Última Página','A última página ficou em branco para que você pudesse escrever o próximo capítulo. Obrigado por estar aqui.','{"amount": 1000, "items": ["ball-queen", "ball-history", "ball-castle"], "token": "founder"}'),
('welcome','letter','1','Carta de Íris','{nome}, guardei um lugar para você na varanda. Quando a música parar, siga a luz que escapa da biblioteca. Seu próximo capítulo começa ali.','{"amount": 50}'),
('coupon','letter','3','O selo da costureira','{nome}, leve meu selo à loja. Ele vale 100 Cristais de desconto na próxima compra.','{"coupon": 100}'),
('last','letter','6','Para quem ficou até o fim','{nome}, todas as vezes em que você voltou para ler mais uma página, este castelo cresceu um pouco. Até a próxima história.','{"token": "chest"}'),
('first','mission','1','A primeira página','Conclua um capítulo durante a festa.','{"metric": "reads", "goal": 1, "amount": 75}'),
('shelves','mission','3','Entre estantes','Leia capítulos de três obras diferentes durante o evento.','{"metric": "works", "goal": 3, "amount": 150}'),
('sages','mission','3','O segredo dos sábios','Resolva os três enigmas da biblioteca.','{"metric": "riddles", "goal": 3, "token": "chest"}'),
('seek','mission','2','Caçador de estrelas','Descubra os três visitantes escondidos pela Eternal.','{"metric": "hunts", "goal": 3, "amount": 175, "items": ["ball-moon"]}'),
('honor0','honor','5','Leitor dedicado','','{"metric": "reads", "goal": 6, "items": ["ball-reader"]}'),
('honor1','honor','5','Explorador de histórias','','{"metric": "works", "goal": 4, "items": ["ball-wander"]}'),
('honor2','honor','5','Colecionador','','{"metric": "items", "goal": 7, "items": ["ball-collector"]}'),
('honor3','honor','5','Participante especial','','{"metric": "days", "goal": 3, "items": ["ball-guest"]}'),
('honor4','honor','5','Guardião da comunidade','','{"metric": "votes", "goal": 1, "items": ["ball-keeper"]}'),
('puzzle0','riddle','2','O grimório','Tenho folhas, mas não sou árvore. Tenho lombada, mas não sou rua. O que sou?','{"answer": "livro", "hint": "Procure na estante.", "amount": 50, "items": []}'),
('puzzle1','riddle','2','O pergaminho','A cada volta dobro o número de estrelas. 3, 6, 12, 24… quantas vêm depois?','{"answer": "48", "hint": "Some o último número com ele mesmo.", "amount": 50, "items": []}'),
('puzzle2','riddle','2','A porta lunar','Leia o começo de cada verso. Luz entre torres. Um céu de prata. Amanheço e desapareço.','{"answer": "lua", "hint": "Junte a primeira letra das três frases após a instrução.", "amount": 50, "items": ["ball-key"]}'),
('hunt0','hunt','2','Íris','Onde a jornada começa.','{"path": "/inicio", "amount": 40, "image": "/anniversary/iris.webp"}'),
('hunt1','hunt','2','Luna','Entre os cosméticos do reino.','{"path": "/loja", "amount": 40, "image": "/collections/lua.png"}'),
('hunt2','hunt','2','Aurora','Onde você veste suas novas cores.','{"path": "/personalizar", "amount": 40, "image": "/collections/tiara.png"}'),
('poll0','poll','1','Melhor protagonista','','{"options": []}'),
('poll1','poll','1','Melhor antagonista','','{"options": []}'),
('poll2','poll','1','Melhor casal','','{"options": []}'),
('poll3','poll','1','Melhor romance','','{"options": []}'),
('poll4','poll','1','Melhor obra','','{"options": []}'),
('poll5','poll','1','Melhor desenvolvimento de personagem','','{"options": []}'),
('shop0','shop','3','Palácio das máscaras','ROYAL MASQUERADE · Peças permanentes para seu perfil.','{"items": ["ball-ballroom"], "price": 500}'),
('shop1','shop','3','Véu de estrelas','ROYAL MASQUERADE · Peças permanentes para seu perfil.','{"items": ["ball-stars"], "price": 750}'),
('shop2','shop','3','À meia-luz','ROYAL MASQUERADE · Peças permanentes para seu perfil.','{"items": ["ball-night"], "price": 240}'),
('shop3','shop','3','Duque da meia-noite','ROYAL MASQUERADE · Peças permanentes para seu perfil.','{"items": ["ball-duke"], "price": 200}'),
('shop4','shop','3','Lua da valsa','ROYAL MASQUERADE · Peças permanentes para seu perfil.','{"items": ["ball-moon"], "price": 150}'),
('shop5','shop','3','Traje de gala','ROYAL MASQUERADE · Peças permanentes para seu perfil.','{"items": ["ball-night", "ball-ballroom", "ball-stars", "ball-duke"], "price": 1250}'),
('shop6','shop','3','Valsa de ametista','ROYAL MASQUERADE · Peças permanentes para seu perfil.','{"items": ["ball-mask"], "price": 280}'),
('shop7','shop','3','Retrato de Íris','ROYAL MASQUERADE · Peças permanentes para seu perfil.','{"items": ["ball-iris"], "price": 100}'),
('spin','draw','1','Roleta dos desejos','','{"token": "spin", "drops": [{"rarity": "Comum", "weight": 45, "amount": 35, "items": []}, {"rarity": "Raro", "weight": 30, "amount": 70, "items": ["ball-moon"]}, {"rarity": "Épico", "weight": 16, "amount": 110, "items": ["ball-duke"]}, {"rarity": "Lendário", "weight": 7, "amount": 160, "items": ["ball-ballroom"]}, {"rarity": "Mítico", "weight": 2, "amount": 220, "items": ["ball-stars"]}], "items": []}'),
('chest','draw','2','Baú surpresa','','{"token": "chest", "drops": [{"rarity": "Comum", "weight": 45, "amount": 35, "items": []}, {"rarity": "Raro", "weight": 30, "amount": 70, "items": ["ball-moon"]}, {"rarity": "Épico", "weight": 16, "amount": 110, "items": ["ball-duke"]}, {"rarity": "Lendário", "weight": 7, "amount": 160, "items": ["ball-ballroom"]}, {"rarity": "Mítico", "weight": 2, "amount": 220, "items": ["ball-stars"]}], "items": []}'),
('epic','draw','5','Baú épico','','{"token": "epic", "drops": [{"rarity": "Épico", "weight": 16, "amount": 110, "items": ["ball-duke"]}, {"rarity": "Lendário", "weight": 7, "amount": 160, "items": ["ball-ballroom"]}, {"rarity": "Mítico", "weight": 2, "amount": 220, "items": ["ball-stars"]}], "items": []}'),
('founder','draw','6','Baú dos Fundadores','','{"token": "founder", "drops": [{"rarity": "Épico", "weight": 16, "amount": 110, "items": ["ball-duke"]}, {"rarity": "Lendário", "weight": 7, "amount": 160, "items": ["ball-ballroom"]}, {"rarity": "Mítico", "weight": 2, "amount": 220, "items": ["ball-stars"]}], "items": ["ball-founder"]}');

CREATE FUNCTION public.ball_metrics(who uuid, first_day date) RETURNS jsonb
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT jsonb_build_object('reads',count(*),'works',count(DISTINCT manga_id)) ||
 (SELECT jsonb_build_object('days',count(*) FILTER(WHERE kind='day'),
   'riddles',count(*) FILTER(WHERE kind='riddle'),'hunts',count(*) FILTER(WHERE kind='hunt'),
   'votes',count(*) FILTER(WHERE kind='poll'),'activity',count(*) FILTER(WHERE kind IN ('mission','riddle','day','hunt','poll','honor')))
  FROM public.ball_log WHERE uid=who) ||
 jsonb_build_object('items',(SELECT count(*) FROM public.user_cosmetics uc JOIN public.cosmetics c ON uc.cosmetic_id=c.id WHERE uc.user_id=who AND c.collection_slug IN ('royal-masquerade','memorias-celebracao')))
 FROM public.chapter_reads WHERE user_id=who AND read_on>=first_day AND read_on<first_day+6
$$;
REVOKE ALL ON FUNCTION public.ball_metrics(uuid,date) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.ball_action(op text, key_id text DEFAULT '', payload jsonb DEFAULT '{}')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 u uuid:=auth.uid(); cfg public.ball_rules; r public.ball_rules; actor public.ball_guests;
 today date:=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
 d int; origin date; admin boolean; msg text:=btrim(payload->>'value');
 val jsonb; prize jsonb; total int; balance int; credit int:=0; discount int:=0;
 ids text[]; item text; ticket text; receipt text; outcome text; attempts int;
BEGIN
 IF u IS NULL OR NOT EXISTS(SELECT FROM public.profiles WHERE id=u) THEN RAISE EXCEPTION 'Entre na sua conta.';END IF;
 admin:=coalesce(public.has_role(u,'admin'),false);
 SELECT * INTO cfg FROM public.ball_rules WHERE id='ball';
 origin:=(cfg.spec->>'start')::date;
 d:=today-origin+1;

 IF op IN ('configure','moderate','cosmetic') THEN
  IF NOT admin THEN RAISE EXCEPTION 'Acesso restrito.'; END IF;
  IF op='configure' THEN
   SELECT * INTO r FROM jsonb_populate_record(NULL::public.ball_rules,payload);
   IF key_id IS DISTINCT FROM r.id OR (r.kind='event') IS DISTINCT FROM (r.id='ball')
     OR (r.kind='day' AND r.id<>'day'||r.day) OR EXISTS(SELECT FROM public.ball_rules WHERE id=r.id AND kind<>r.kind)
     THEN RAISE EXCEPTION 'Regra inválida.';END IF;
   val:=r.spec;
   IF (r.kind='event' AND ((val->>'start')::date IS NULL OR coalesce((val->>'limit')::int,0) NOT BETWEEN 1 AND 10
      OR coalesce((val->>'reads')::int,-1) NOT BETWEEN 0 AND 100000 OR coalesce((val->>'activity')::int,-1) NOT BETWEEN 0 AND 100000))
    OR (val ? 'image' AND (val->>'image' !~ '^(/[^/]|https://)[^"() ]+$' OR length(val->>'image')>500))
    OR (r.kind='draw' AND coalesce(val->>'token','') NOT IN ('spin','chest','epic','founder'))
    OR (r.kind='letter' AND coalesce((val->>'coupon')::int,0)>0 AND coalesce(val->>'token','')<>'')
    OR (r.kind='poll' AND (SELECT count(*)<>count(DISTINCT btrim(choice)) OR coalesce(max(length(choice)),0)>90 OR coalesce(min(length(btrim(choice))),1)=0 FROM jsonb_array_elements_text(val->'options') choice))
    OR (r.kind='riddle' AND coalesce(trim(val->>'answer'),'')='')
    OR (r.kind='hunt' AND coalesce(val->>'path','')!~'^/[a-z0-9_/-]+$')
    OR (r.kind='poll' AND jsonb_typeof(val->'options') IS DISTINCT FROM 'array')
    OR (r.kind='shop' AND (coalesce((val->>'price')::int,-1) NOT BETWEEN 1 AND 100000 OR coalesce(jsonb_array_length(val->'items'),0)=0))
    OR coalesce((val->>'amount')::int,0) NOT BETWEEN 0 AND 100000
    OR coalesce((val->>'coupon')::int,0) NOT BETWEEN 0 AND 100000
    OR (r.kind IN ('honor','mission') AND (coalesce((val->>'goal')::int,0)<1 OR coalesce(val->>'metric','') NOT IN ('reads','works','days','items','hunts','votes','riddles','activity')))
    OR (r.kind='draw' AND (coalesce(jsonb_array_length(val->'drops'),0) NOT BETWEEN 1 AND 30 OR EXISTS(
      SELECT FROM jsonb_array_elements(val->'drops') x WHERE coalesce((x->>'weight')::int,0) NOT BETWEEN 1 AND 10000 OR coalesce((x->>'amount')::int,0) NOT BETWEEN 0 AND 100000)))
    THEN RAISE EXCEPTION 'Confira valores, opções e metas.'; END IF;
   IF EXISTS(SELECT FROM jsonb_array_elements_text(val->'items') AS wanted(slug)
     WHERE NOT EXISTS (SELECT FROM public.cosmetics c WHERE c.slug=wanted.slug AND c.active AND c.collection_slug IN ('royal-masquerade','memorias-celebracao')))
     THEN RAISE EXCEPTION 'Confira as peças da recompensa.';END IF;
   IF r.kind='poll' AND EXISTS(SELECT FROM public.ball_log WHERE ref=r.id AND NOT (val->'options' ? result)) THEN
    RAISE EXCEPTION 'Preserve as opções que já receberam votos.'; END IF;
   INSERT INTO public.ball_rules SELECT r.* ON CONFLICT(id) DO UPDATE SET day=r.day,name=r.name,body=r.body,active=r.active,spec=r.spec;
  ELSIF op='moderate' THEN
   UPDATE public.ball_memories SET hidden=msg='hide',featured=msg='feature' WHERE id=key_id::uuid;
  ELSE
   IF key_id !~ '^ball-[a-z0-9-]{1,36}$' OR payload->>'slot' NOT IN ('frame','banner','title','effect','border','background','badge')
    OR payload->>'color' !~ '^#[A-Fa-f0-9]{6}$' OR length(trim(payload->>'name')) NOT BETWEEN 2 AND 60
    OR (coalesce(payload->>'image','')<>'' AND payload->>'image' !~ '^(/[^/]|https://)[^"() ]+$')
    THEN RAISE EXCEPTION 'Confira a peça.';END IF;
   INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,media_url,frame_category,effect,
    required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
   VALUES(key_id,'royal-masquerade',payload->>'name',payload->>'body',payload->>'slot',payload->>'rarity',payload->>'color','glow',
    nullif(payload->>'image',''),CASE WHEN payload->>'slot'='frame' THEN 'fantasia' END,
    CASE WHEN payload->>'slot' IN ('effect','border') THEN jsonb_build_object('style',CASE WHEN payload->>'slot'='effect' THEN 'starfall' ELSE 'magic' END,'speed',1,'size',1,'intensity',0.8) ELSE '{}' END,
    1,'free',true,false,'exclusive','keep',true);
  END IF;
  PERFORM public.write_admin_log('ball_'||op,NULL,jsonb_build_object('key',key_id));
  RETURN '{"ok":true}';
 END IF;

 IF NOT cfg.active THEN RAISE EXCEPTION 'Evento pausado.';END IF;
 IF op='enter' THEN
  INSERT INTO public.ball_guests(uid) VALUES(u) ON CONFLICT DO NOTHING;
  INSERT INTO public.ball_mail(uid,letter) SELECT u,id FROM public.ball_rules WHERE kind='letter' AND day<=d AND active AND d<=6 ON CONFLICT DO NOTHING;
  RETURN '{"ok":true}';
 END IF;
 SELECT * INTO actor FROM public.ball_guests WHERE uid=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Entre no salão primeiro.';END IF;
 IF op='intro' THEN UPDATE public.ball_guests SET introduced=true WHERE uid=u;RETURN '{"ok":true}';END IF;
 IF op='report' OR (op='heart' AND d BETWEEN 1 AND 6) THEN
  IF NOT EXISTS(SELECT FROM public.ball_memories WHERE id=key_id::uuid AND NOT hidden AND uid<>u) THEN RAISE EXCEPTION 'Mensagem indisponível.';END IF;
  INSERT INTO public.ball_reactions VALUES(u,key_id::uuid,op) ON CONFLICT DO NOTHING;
  RETURN '{"ok":true}';
 END IF;
 IF d NOT BETWEEN 1 AND 6 THEN RAISE EXCEPTION 'Fora do período do baile.';END IF;
 IF op='post' THEN
  IF (SELECT count(*) FROM public.ball_memories WHERE uid=u)>=coalesce((cfg.spec->>'limit')::int,3)
    OR EXISTS(SELECT FROM public.ball_memories WHERE uid=u AND stamp>now()-interval '1 minute')
    OR msg ~* '(https?://|www\.)' THEN RAISE EXCEPTION 'Limite atingido, mensagem muito rápida ou com link.';END IF;
  INSERT INTO public.ball_memories(uid,body) VALUES(u,msg);RETURN '{"ok":true}';
 END IF;
 SELECT * INTO r FROM public.ball_rules WHERE id=key_id AND active AND day<=d FOR SHARE;
 IF NOT FOUND OR op IS DISTINCT FROM r.kind OR r.kind='event' THEN RAISE EXCEPTION 'Atividade indisponível.';END IF;
 val:=r.spec;receipt:=r.id;ticket:=nullif(val->>'token','');
 credit:=coalesce((val->>'amount')::int,0);
 SELECT coalesce(sum(amount),0) INTO balance FROM public.ball_log WHERE uid=u;
 IF op='day' AND r.day<>d THEN RAISE EXCEPTION 'O presente é exclusivo do dia.';END IF;
 IF op='letter' THEN
  UPDATE public.ball_mail SET opened=now() WHERE uid=u AND letter=r.id AND opened IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Carta indisponível.';END IF;
  IF (val->>'coupon')::int>0 THEN ticket:='discount:'||(val->>'coupon');END IF;
 ELSIF op='riddle' THEN
  IF actor.last_try>now()-interval '2 seconds' THEN RAISE EXCEPTION 'Espere dois segundos.';END IF;
  IF lower(msg) IS DISTINCT FROM lower(btrim(val->>'answer')) THEN
   UPDATE public.ball_guests SET last_try=now() WHERE uid=u;RETURN '{"error":"Ainda não. Consulte a pista e tente outra vez."}';
  END IF;
 ELSIF op='hunt' THEN
  IF msg IS DISTINCT FROM val->>'path' THEN RAISE EXCEPTION 'Procure em outra sala.';END IF;
 ELSIF op IN ('mission','honor') THEN
  IF coalesce((public.ball_metrics(u,origin)->>(val->>'metric'))::int,-1)<(val->>'goal')::int THEN RAISE EXCEPTION 'Meta ainda não alcançada.';END IF;
 ELSIF op='poll' THEN
  IF msg IS NULL OR NOT (val->'options' ? msg) THEN RAISE EXCEPTION 'Opção inválida.';END IF;
  outcome:=msg;
 ELSIF op='shop' THEN
  SELECT coalesce(sum(CASE WHEN token LIKE 'discount:%' THEN split_part(token,':',2)::int WHEN token='used' THEN -result::int ELSE 0 END),0)
   INTO discount FROM public.ball_log WHERE uid=u;
  discount:=least(discount,(val->>'price')::int);
  credit:=discount-(val->>'price')::int;
  IF (payload->>'quote')::int IS DISTINCT FROM -credit OR balance+credit<0 THEN RAISE EXCEPTION 'Preço atualizado ou saldo insuficiente.'; END IF;
  ticket:='used';outcome:=discount::text;
  IF NOT EXISTS(SELECT FROM public.cosmetics c WHERE val->'items' ? c.slug AND NOT EXISTS(SELECT FROM public.user_cosmetics WHERE cosmetic_id=c.id AND user_id=u))
    THEN RAISE EXCEPTION 'Você já possui todas as peças.';END IF;
 ELSIF op='draw' THEN
  SELECT count(*) FILTER(WHERE kind='draw' AND token=ticket),coalesce(sum(CASE WHEN kind='draw' THEN 0 WHEN token=ticket THEN 1 WHEN token='double' AND ticket='spin' THEN 2 ELSE 0 END),0)
   INTO attempts,total FROM public.ball_log WHERE uid=u;
  IF attempts>=total OR (payload->>'turn')::int IS DISTINCT FROM attempts+1 THEN RAISE EXCEPTION 'Não há tentativa disponível.';END IF;
  receipt:=r.id||':'||(attempts+1);
  SELECT sum((x->>'weight')::int) INTO total FROM jsonb_array_elements(val->'drops') x;
  SELECT x INTO prize FROM (SELECT x,sum((x->>'weight')::int) OVER(ORDER BY ord) lim FROM jsonb_array_elements(val->'drops') WITH ORDINALITY AS drops(x,ord)) q
    CROSS JOIN (SELECT (('x'||left(gen_random_uuid()::text,8))::bit(32)::bigint*total)/4294967296 AS roll) roll
    WHERE lim>roll.roll ORDER BY lim LIMIT 1;
  IF prize IS NULL THEN RAISE EXCEPTION 'Sorteio indisponível.';END IF;
  outcome:=prize->>'rarity';credit:=coalesce((prize->>'amount')::int,0);
  val:=jsonb_set(val,'{items}',coalesce(val->'items','[]')||coalesce(prize->'items','[]'));
 END IF;
 IF EXISTS(SELECT FROM public.ball_log WHERE uid=u AND ref=receipt) THEN RAISE EXCEPTION 'Atividade já concluída.';END IF;
 ids:=ARRAY(SELECT DISTINCT jsonb_array_elements_text(val->'items'));
 FOREACH item IN ARRAY ids LOOP
  INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
    SELECT u,c.id,false,'anniversary_2026' FROM public.cosmetics c
    WHERE c.slug=item AND c.collection_slug IN ('royal-masquerade','memorias-celebracao') AND c.active AND NOT c.in_shop
    AND c.availability='exclusive' AND c.coin_price IS NULL AND c.required_plan='free' AND c.required_level=1
    AND c.stock IS NULL AND c.required_achievement_id IS NULL
    ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
  IF NOT FOUND AND NOT EXISTS(SELECT FROM public.user_cosmetics a JOIN public.cosmetics c ON c.id=a.cosmetic_id WHERE a.user_id=u AND c.slug=item)
    THEN RAISE EXCEPTION 'Recompensa indisponível.';END IF;
 END LOOP;
 INSERT INTO public.ball_log(uid,ref,kind,label,amount,token,result,items) VALUES(u,receipt,r.kind,r.name,credit,ticket,outcome,ids);
 RETURN jsonb_build_object('ok',true,'amount',credit,'items',ids,'result',outcome);
END $$;
REVOKE ALL ON FUNCTION public.ball_action(text,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ball_action(text,text,jsonb) TO authenticated;

-- Public projections are scoped to a tab. Never send answers or individual ballots.
CREATE FUNCTION public.ball_view(section text DEFAULT 'home', page_no int DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); cfg public.ball_rules; origin date; d int; manager boolean; data jsonb; skip int:=greatest(0,page_no)*30;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.';END IF;
 manager:=coalesce(public.has_role(u,'admin'),false);
 SELECT * INTO cfg FROM public.ball_rules WHERE id='ball';
 origin:=(cfg.spec->>'start')::date;
 d:=(now() AT TIME ZONE 'America/Sao_Paulo')::date-origin+1;
 IF section='brief' THEN
  RETURN jsonb_build_object('active',cfg.active,'day',d,'start',origin,'image',cfg.spec->>'image','admin',manager,'hunt',
    (SELECT jsonb_agg(jsonb_build_object('id',id,'name',name,'image',spec->>'image','path',spec->>'path')) FROM public.ball_rules
      WHERE kind='hunt' AND active AND d BETWEEN day AND 6 AND cfg.active AND NOT EXISTS(SELECT FROM public.ball_log WHERE uid=u AND ref=id)));
 END IF;
 IF section='admin' THEN
  IF NOT manager THEN RAISE EXCEPTION 'Acesso restrito.';END IF;
  RETURN jsonb_build_object('rules',(SELECT jsonb_agg(r ORDER BY kind,day,id) FROM public.ball_rules r),
   'transactions',(SELECT jsonb_agg(t) FROM (SELECT p.username,l.* FROM public.ball_log l JOIN public.profiles p ON p.id=l.uid ORDER BY stamp DESC OFFSET skip LIMIT 30)t),
   'guests',(SELECT jsonb_agg(t) FROM (SELECT p.username,g.joined,g.uid FROM public.ball_guests g JOIN public.profiles p ON p.id=g.uid ORDER BY joined DESC OFFSET skip LIMIT 30)t));
 END IF;
 IF section='wall' THEN
  SELECT jsonb_agg(t) INTO data FROM (
   SELECT m.id,p.username,m.body,m.stamp,m.featured,m.hidden,m.uid=u mine,count(*) FILTER(WHERE a.kind='heart') hearts,
    bool_or(a.uid=u AND a.kind='heart') liked,bool_or(a.uid=u AND a.kind='report') reported,
    CASE WHEN manager THEN count(*) FILTER(WHERE a.kind='report') END reports
   FROM public.ball_memories m JOIN public.profiles p ON m.uid=p.id LEFT JOIN public.ball_reactions a ON a.memory=m.id
   WHERE NOT m.hidden OR manager GROUP BY m.id,p.username ORDER BY reports DESC,m.featured DESC,m.stamp DESC,m.id OFFSET skip LIMIT 30)t;
  RETURN coalesce(data,'[]');
 END IF;
 IF section='rank' THEN
  WITH reads AS (SELECT user_id,count(*) n FROM public.chapter_reads WHERE read_on>=origin AND read_on<origin+6 GROUP BY user_id),
  acts AS (SELECT uid,count(*) n,array_agg(label) FILTER(WHERE kind='honor') titles FROM public.ball_log WHERE kind IN ('mission','riddle','day','hunt','poll','honor') GROUP BY uid),
  scores AS (SELECT p.username,p.avatar_path,p.avatar_url,g.uid,g.joined,a.titles,
    coalesce(r.n,0)*(cfg.spec->>'reads')::int+coalesce(a.n,0)*(cfg.spec->>'activity')::int score
    FROM public.ball_guests g JOIN public.profiles p ON p.id=g.uid LEFT JOIN reads r ON r.user_id=g.uid LEFT JOIN acts a ON a.uid=g.uid WHERE a.n>0 OR r.n>0)
  SELECT jsonb_agg(t) INTO data FROM (SELECT * FROM scores ORDER BY score DESC,joined,uid OFFSET skip LIMIT 30)t;
  RETURN coalesce(data,'[]');
 END IF;
 IF section='recap' THEN
  RETURN jsonb_build_object('reads',(SELECT count(*) FROM public.chapter_reads WHERE read_on>=origin AND read_on<origin+6),
    'people',(SELECT count(DISTINCT uid) FROM public.ball_log),'activities',(SELECT count(*) FROM public.ball_log),
    'honors',(SELECT count(*) FROM public.ball_log WHERE kind='honor'),
    'books',(SELECT jsonb_agg(t) FROM (SELECT m.title,count(*) n FROM public.chapter_reads r JOIN public.manga m ON m.id=r.manga_id
      WHERE r.read_on>=origin AND r.read_on<origin+6 AND m.published AND m.deleted_at IS NULL AND coalesce(m.age_rating,'') NOT LIKE '%18%' GROUP BY m.id ORDER BY n DESC,m.title LIMIT 5)t),
    'saved',(SELECT jsonb_agg(t) FROM (SELECT m.title,count(*) n FROM public.library_entries r JOIN public.manga m ON m.id=r.manga_id
      WHERE m.published AND m.deleted_at IS NULL AND coalesce(m.age_rating,'') NOT LIKE '%18%' GROUP BY m.id ORDER BY n DESC,m.title LIMIT 5)t));
 END IF;
 RETURN jsonb_build_object('active',cfg.active,'admin',manager,'day',d,'serverTime',now(),'start',origin,
   'introduced',coalesce((SELECT introduced FROM public.ball_guests WHERE uid=u),false),
   'rules',(SELECT jsonb_agg(to_jsonb(r)||jsonb_build_object('spec',r.spec-'answer') ORDER BY day,id) FROM public.ball_rules r WHERE active OR kind='event'),
   'log',coalesce((SELECT jsonb_agg(to_jsonb(l)-'uid' ORDER BY stamp DESC) FROM public.ball_log l WHERE uid=u),'[]'),
   'mail',coalesce((SELECT jsonb_agg(to_jsonb(m)-'uid') FROM public.ball_mail m WHERE uid=u),'[]'),
   'metrics',public.ball_metrics(u,origin),
   'votes',(SELECT jsonb_object_agg(ref,counts) FROM (SELECT ref,jsonb_object_agg(result,n) counts FROM
      (SELECT ref,result,count(*) n FROM public.ball_log WHERE kind='poll' GROUP BY ref,result) v GROUP BY ref) t),
   'items',coalesce((SELECT jsonb_agg(to_jsonb(c)||jsonb_build_object('owned',a.user_id IS NOT NULL,'equipped',coalesce(a.equipped,false)) ORDER BY c.sort)
     FROM public.cosmetics c LEFT JOIN public.user_cosmetics a ON a.cosmetic_id=c.id AND a.user_id=u
     WHERE c.collection_slug IN ('memorias-celebracao','royal-masquerade') AND c.active),'[]'));
END $$;
REVOKE ALL ON FUNCTION public.ball_view(text,int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ball_view(text,int) TO authenticated;
