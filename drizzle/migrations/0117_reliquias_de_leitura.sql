-- A single exhibited relic grants a passive. Older decorations keep their identity.
CREATE TABLE divinity.artifacts (
 n int PRIMARY KEY, label text NOT NULL UNIQUE, rarity text NOT NULL, technique text NOT NULL,
 power int NOT NULL, period int NOT NULL CHECK(period>0)
);
ALTER TABLE divinity.artifacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON divinity.artifacts FROM PUBLIC,anon,authenticated;
INSERT INTO divinity.artifacts VALUES
 (1,'Amuleto do Leitor Suado','Comum','Segundo fôlego',3,1),
 (2,'Pena do Escriba','Comum','Linha de corte',6,2),
 (3,'Luva do Aprendiz','Comum','Punho de pedra',10,3),
 (4,'Lanterna do Vigia','Comum','Facho lunar',4,1),
 (5,'Moeda do Andarilho','Comum','Cara ou coroa',8,2),
 (6,'Chave da Biblioteca','Comum','Página selada',15,4),
 (7,'Gume da Tempestade','Rara','Raio duplo',12,2),
 (8,'Dente do Lobo Branco','Rara','Mordida glacial',6,1),
 (9,'Máscara do Corvo','Rara','Emboscada',20,3),
 (10,'Cálice do Oráculo','Rara','Profecia',32,5),
 (11,'Olho do Basilisco','Rara','Petrificar',24,4),
 (12,'Asas de Mercúrio','Épica','Corte celeste',9,1),
 (13,'Ampulheta Rubra','Épica','Tempo partido',19,2),
 (14,'Rosa do Abismo','Épica','Jardim de espinhos',30,3),
 (15,'Sino da Ruptura','Épica','Ressonância',40,4),
 (16,'Escama do Rei Dragão','Lendária','Sopro imperial',13,1),
 (17,'Coroa da Estrela Morta','Lendária','Supernova',65,5),
 (18,'Espada do Amanhecer','Lendária','Primeira luz',27,2),
 (19,'Coração do Vazio','Mítica','Colapso',48,3),
 (20,'Última Página da Eternidade','Mítica','Reescrever o destino',16,1);
ALTER TABLE divinity.paths ADD COLUMN relic_due int NOT NULL DEFAULT 0;
ALTER TABLE divinity.relics ADD COLUMN art text REFERENCES system_v2.catalog(code);
CREATE UNIQUE INDEX listed_art ON divinity.relics(owner,art) WHERE art IS NOT NULL;
--> statement-breakpoint
ALTER FUNCTION divinity.walk(uuid,uuid,uuid,jsonb) RENAME TO walk_before_relics;
CREATE FUNCTION divinity.walk(u uuid,w uuid,chapter uuid,attack jsonb) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; countdown int; roll int; pick int; prize divinity.artifacts;
BEGIN
 result:=divinity.walk_before_relics(u,w,chapter,attack);
 BEGIN
  SELECT relic_due-steps INTO STRICT countdown FROM divinity.paths WHERE uid=u;
  IF countdown<=0 OR random()<0.08 THEN
   roll:=floor(random()*100)::int;
   pick:=CASE WHEN countdown<0 THEN 1
      WHEN roll<50 THEN 1+floor(random()*6)::int
      WHEN roll<80 THEN 7+floor(random()*5)::int
      WHEN roll<94 THEN 12+floor(random()*4)::int
      WHEN roll<99 THEN 16+floor(random()*3)::int
      ELSE 19+floor(random()*2)::int END;
   SELECT * INTO STRICT prize FROM divinity.artifacts WHERE n=pick;
   INSERT INTO divinity.relics(owner,label) VALUES(u,prize.label);
   UPDATE divinity.paths SET relic_due=steps+12,journal=(ARRAY['Relíquia · '||prize.label]||journal)[1:24] WHERE uid=u;
   result:=result||jsonb_build_object('artifact',to_jsonb(prize));
  END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Relic drop deferred (%)',SQLSTATE;
 END;
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION divinity.strength(p divinity.paths) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT divinity.strength_before_origin(p)+divinity.creator_bonus(p)+
 CASE WHEN p.exhibit IS NULL THEN 0 ELSE coalesce((
   SELECT a.power FROM divinity.relics r JOIN divinity.artifacts a ON a.label=r.label
   WHERE r.id=p.exhibit AND r.owner=p.uid AND r.offer IS NULL AND (p.steps+1)%a.period=0
 ),0) END
$$;
REVOKE ALL ON FUNCTION divinity.walk(uuid,uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Only unbound, ordinary techniques. Keep the skill until the sale commits.
CREATE VIEW divinity.tradable_arts AS
 SELECT code,label,stat,boost FROM system_v2.catalog WHERE bundle IS NULL
 AND kind IN ('active','passive','ultimate') AND school IS NOT NULL AND goal<2147483647
 AND code ~ '^(monarch|assassin|paladin|mage|necromancer)-[0-9]+$';
REVOKE ALL ON divinity.tradable_arts FROM PUBLIC,anon,authenticated;
CREATE FUNCTION divinity.unlist_art() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 DELETE FROM divinity.relics WHERE owner=NEW.owner_id AND art IS NOT NULL
  AND (art=ANY(NEW.equipped) OR NEW.learned->>art IS DISTINCT FROM '1');
 RETURN NEW;
END $$;
CREATE TRIGGER unlist_art AFTER UPDATE OF learned,equipped ON system_v2.heroes
 FOR EACH ROW WHEN (OLD.learned IS DISTINCT FROM NEW.learned OR OLD.equipped IS DISTINCT FROM NEW.equipped)
 EXECUTE FUNCTION divinity.unlist_art();
CREATE FUNCTION divinity.list_art(u uuid,k text,quote int) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT divinity.trader(u) OR quote IS NULL OR quote NOT BETWEEN 1 AND 30000 THEN RAISE EXCEPTION 'Confira o preço e os requisitos'; END IF;
 IF (SELECT count(*) FROM divinity.relics WHERE owner=u AND offer IS NOT NULL)>=3 THEN RAISE EXCEPTION 'Limite de três ofertas'; END IF;
 INSERT INTO divinity.relics(owner,label,art,offer,listed,price)
 SELECT u,a.label,k,gen_random_uuid(),divinity.today(),quote FROM divinity.tradable_arts a
 JOIN system_v2.heroes h ON h.owner_id=u WHERE a.code=k AND h.learned->>k='1' AND NOT k=ANY(h.equipped)
 FOR UPDATE OF h;
 IF NOT FOUND THEN RAISE EXCEPTION 'Escolha uma habilidade comum de nível 1 fora do equipamento'; END IF;
END $$;
ALTER FUNCTION divinity.trade(uuid,text,uuid,int) RENAME TO trade_item;
CREATE FUNCTION divinity.trade(u uuid,action text,item uuid,quote int) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r divinity.relics;
BEGIN
 IF action='withdraw' THEN
   DELETE FROM divinity.relics WHERE owner=u AND id=item AND art IS NOT NULL;
   IF FOUND THEN RETURN; END IF;
 ELSIF action='buy' THEN
   SELECT * INTO r FROM divinity.relics WHERE offer=item AND art IS NOT NULL;
   IF FOUND THEN
     IF r.owner=u THEN RAISE EXCEPTION 'Oferta própria'; END IF;
     INSERT INTO system_v2.heroes(owner_id) VALUES(u) ON CONFLICT DO NOTHING;
     PERFORM 1 FROM system_v2.heroes WHERE owner_id IN (u,r.owner) ORDER BY owner_id FOR UPDATE;
     IF EXISTS(SELECT FROM system_v2.heroes WHERE owner_id=u AND learned ? r.art)
       OR EXISTS(SELECT FROM system_v2.drops WHERE owner_id=u AND accepted_at IS NULL AND contents @> jsonb_build_array(jsonb_build_object('code',r.art)))
       THEN RAISE EXCEPTION 'Você já tem esta habilidade ou uma descoberta pendente'; END IF;
     PERFORM divinity.trade_item(u,action,item,quote);
     DELETE FROM divinity.relics WHERE id=r.id AND owner=u;
     UPDATE system_v2.heroes SET learned=learned-r.art,revision=revision+1
       WHERE owner_id=r.owner AND learned->>r.art='1' AND NOT r.art=ANY(equipped);
     IF NOT FOUND THEN RAISE EXCEPTION 'Oferta encerrada'; END IF;
     UPDATE system_v2.heroes SET learned=learned||jsonb_build_object(r.art,1),revision=revision+1 WHERE owner_id=u;
     RETURN;
   END IF;
 END IF;
 PERFORM divinity.trade_item(u,action,item,quote);
END $$;
REVOKE ALL ON FUNCTION divinity.trade(uuid,text,uuid,int),divinity.list_art(uuid,text,int),divinity.unlist_art() FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.living_system(op text DEFAULT 'hub',arg text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); p divinity.paths; d date:=divinity.today(); wk date:=divinity.week();
 visit jsonb; total_read int; target uuid; msg text;
BEGIN
 IF u IS NULL OR NOT EXISTS(SELECT FROM public.profiles WHERE id=u) THEN RAISE EXCEPTION 'Login necessário'; END IF;
 PERFORM divinity.init(u);
 PERFORM divinity.ensure_path(u);
 IF op NOT IN ('hub','visit','inventory','offers') THEN
  SELECT * INTO STRICT p FROM divinity.paths WHERE uid=u FOR UPDATE;
  IF op='answer' AND p.voice IS NOT NULL AND arg IN ('resistir','permitir') THEN
   msg:=CASE WHEN arg='permitir' THEN 'A voz habita em você. +1 de poder.' ELSE 'Você protegeu sua vontade. A voz se retirou.' END;
   UPDATE divinity.paths SET voice=NULL,reply=arg,revisit=steps+12,encounters=encounters+1,
     alignment=CASE WHEN arg='permitir' THEN 'Vilão' ELSE 'Herói' END,journal=(ARRAY[msg]||journal)[1:24] WHERE uid=u;
  ELSIF op='build' AND arg IN ('Observatório','Templo','Castelo','Reino') THEN
   IF p.steps<(CASE arg WHEN 'Reino' THEN 45 WHEN 'Castelo' THEN 30 WHEN 'Templo' THEN 15 ELSE 0 END) THEN RAISE EXCEPTION 'Domínio bloqueado'; END IF;
   UPDATE divinity.paths SET domain=arg WHERE uid=u;
  ELSIF op='privacy' AND arg IN ('open','close') THEN
   UPDATE divinity.paths SET visitors=(arg='open') WHERE uid=u;
  ELSIF op='vote' AND p.fulfilled THEN
   INSERT INTO divinity.ballots VALUES(wk,u,arg);
  ELSIF op='sell_art' THEN PERFORM divinity.list_art(u,split_part(arg,':',1),split_part(arg,':',2)::int);
  ELSIF op IN ('sell','buy','display','withdraw') THEN PERFORM divinity.trade(u,op,split_part(arg,':',1)::uuid,coalesce(nullif(split_part(arg,':',2),'')::int,10));
  ELSIF op IN ('reclass','rebirth') THEN PERFORM divinity.exchange(u,op,arg::jsonb);
  ELSIF op IN ('invite','accept','cancel','settle') THEN PERFORM divinity.rival(u,op,arg::uuid);
  ELSE RAISE EXCEPTION 'Decisão indisponível'; END IF;
 ELSIF op='visit' THEN
  target:=arg::uuid;
  IF NOT EXISTS(SELECT FROM divinity.friends(u) JOIN divinity.paths ON uid=friend WHERE friend=target AND visitors) THEN
   RAISE EXCEPTION 'Visita indisponível';
  END IF;
  visit:=divinity.realm(target);
 END IF;
 SELECT * INTO STRICT p FROM divinity.paths WHERE uid=u;
 SELECT total INTO total_read FROM divinity.souls WHERE uid=u;
 RETURN jsonb_build_object(
  'path',to_jsonb(p)-'uid'-'last_chapter','total',total_read,'bonus',divinity.strength(p),'day',d,
  'eclipse',divinity.eclipse_active(),'edict',divinity.edict(),'realm',divinity.realm(u),'visit',visit,
  'crowns',(SELECT jsonb_agg(jsonb_build_object('name',c.name,'owner',f.username,'until',c.until_day,'mine',c.holder=u AND c.until_day>d) ORDER BY c.name)
   FROM divinity.crowns c LEFT JOIN public.profiles f ON f.id=c.holder AND c.until_day>d),
  'news',(SELECT jsonb_agg(x) FROM (SELECT f.username AS name,h.feat FROM divinity.headlines h JOIN public.profiles f ON f.id=h.owner ORDER BY h.id DESC LIMIT 12)x),
  'vote',(SELECT vote FROM divinity.ballots WHERE voter=u AND week=wk),
  'votes',(SELECT jsonb_object_agg(vote,n) FROM (SELECT vote,count(*) n FROM divinity.ballots WHERE week=wk GROUP BY vote)x),
  'trade',divinity.trader(u),'balance',coalesce((SELECT balance FROM public.coin_wallets WHERE user_id=u),0),
  'role',(SELECT role_name FROM public.rpg_players WHERE player=u),
  'accountDays',(SELECT greatest(0,floor(extract(epoch FROM now()-created_at)/86400)::int) FROM auth.users WHERE id=u),
  'readingDays',(SELECT count(*) FROM (SELECT DISTINCT read_on FROM public.chapter_reads WHERE user_id=u LIMIT 5) days),
  'listings',(SELECT count(*) FROM divinity.relics WHERE owner=u AND offer IS NOT NULL),
  'arts',(SELECT jsonb_agg(jsonb_build_object('id',a.code,'label',a.label,'stat',a.stat,'boost',a.boost,
     'equipped',a.code=ANY(h.equipped),'level',(h.learned->>a.code)::int) ORDER BY a.label)
     FROM system_v2.heroes h JOIN divinity.tradable_arts a ON h.learned ? a.code WHERE h.owner_id=u
     AND NOT EXISTS(SELECT FROM divinity.relics WHERE owner=u AND art=a.code)),
  'items',(SELECT jsonb_agg(x) FROM (SELECT r.id,r.label,r.offer,r.price,r.acquired,r.art,c.stat,c.boost,to_jsonb(a) AS artifact
     FROM divinity.relics r LEFT JOIN divinity.artifacts a ON a.label=r.label LEFT JOIN system_v2.catalog c ON c.code=r.art
     WHERE r.owner=u ORDER BY (r.offer IS NOT NULL) DESC,r.acquired DESC,r.id
     LIMIT 41 OFFSET CASE WHEN op='inventory' THEN greatest(0,arg::int) ELSE 0 END)x),
  'market',(SELECT jsonb_agg(x) FROM (SELECT r.offer,r.label,r.price,r.art,c.stat,c.boost,to_jsonb(a) AS artifact,f.username AS seller
     FROM divinity.relics r JOIN public.profiles f ON f.id=r.owner
     LEFT JOIN divinity.artifacts a ON a.label=r.label LEFT JOIN system_v2.catalog c ON c.code=r.art
     WHERE r.offer IS NOT NULL AND r.owner<>u ORDER BY r.listed DESC,r.offer
     LIMIT 41 OFFSET CASE WHEN op='offers' THEN greatest(0,arg::int) ELSE 0 END)x),
  'friends',(SELECT jsonb_agg(x) FROM (SELECT friend AS id,f.username AS name,coalesce(a.visitors,false) AS open,
    EXISTS(SELECT FROM divinity.rivals WHERE player=friend AND opponent=u AND week=wk AND pending) AS invited
    FROM divinity.friends(u) JOIN public.profiles f ON f.id=friend LEFT JOIN divinity.paths a ON a.uid=friend ORDER BY invited DESC,name LIMIT 100)x),
  'duels',(SELECT jsonb_agg(x) FROM (SELECT r.week,r.opponent,f.username AS name,r.pending,r.score,b.score AS other,r.week=wk AS current_week,r.settled
   FROM divinity.rivals r JOIN public.profiles f ON f.id=r.opponent LEFT JOIN divinity.rivals b ON b.player=r.opponent AND b.week=r.week AND b.opponent=u
   WHERE r.player=u AND (r.week=wk OR NOT r.pending) ORDER BY r.week DESC LIMIT 12)x));
END $$;
