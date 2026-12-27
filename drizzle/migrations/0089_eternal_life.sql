CREATE SCHEMA life;
REVOKE ALL ON SCHEMA life FROM PUBLIC,anon,authenticated;
CREATE TABLE life.art(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), creator uuid REFERENCES auth.users ON DELETE SET NULL,
 title text NOT NULL CHECK(length(title) BETWEEN 2 AND 38),
 hue int NOT NULL CHECK(hue BETWEEN 0 AND 359), accent int NOT NULL CHECK(accent BETWEEN 0 AND 359),
 motif text NOT NULL CHECK(motif IN ('moon','rose','ice','star','flame','wave')),
 speed int NOT NULL CHECK(speed BETWEEN 2 AND 12),
 signature text NOT NULL CHECK(length(signature)<=48),
 state text DEFAULT 'private' CHECK(state IN ('private','review','shop','rejected','market')),
 price int DEFAULT 0 CHECK(price BETWEEN 0 AND 5000), slot int, created timestamptz DEFAULT now()
);
INSERT INTO life.art(title,hue,accent,motif,speed,signature,state,price,slot) VALUES
('Rosa de Obsidiana',335,14,'rose',7,'Entre espinhos e estrelas','market',90,0),
('Inverno Boreal',193,262,'ice',9,'O frio também floresce','market',75,1),
('Lua de Cobre',31,349,'moon',5,'Guardião do poente','market',80,2),
('Maré Espectral',164,221,'wave',8,'A maré sempre volta','market',70,3),
('Estrela de Vésper',266,48,'star',4,'Acima das nuvens','market',100,4),
('Cinzas do Sol',12,49,'flame',3,'Renasço em cada página','market',95,5);
CREATE TABLE life.owned(uid uuid REFERENCES auth.users ON DELETE CASCADE, art uuid REFERENCES life.art ON DELETE CASCADE,
 receipt uuid UNIQUE REFERENCES public.loot_openings ON DELETE SET NULL,PRIMARY KEY(uid,art));
CREATE TABLE life.reader(uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE, equipped uuid REFERENCES life.art ON DELETE SET NULL, share boolean DEFAULT false);
CREATE TABLE life.stamps(uid uuid REFERENCES auth.users ON DELETE CASCADE, manga uuid REFERENCES public.manga ON DELETE CASCADE, serial bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 finished timestamptz NOT NULL, chapters int NOT NULL, PRIMARY KEY(uid,manga));
CREATE TABLE life.bonds(thread uuid PRIMARY KEY REFERENCES public.peer_links(thread) ON UPDATE RESTRICT ON DELETE CASCADE,
 proposer uuid NOT NULL, ring int NOT NULL CHECK(ring BETWEEN 0 AND 3), wedding boolean NOT NULL,
 serial bigint GENERATED ALWAYS AS IDENTITY UNIQUE, sealed timestamptz);
CREATE TABLE life.guests(thread uuid REFERENCES life.bonds ON DELETE CASCADE, uid uuid REFERENCES auth.users ON DELETE CASCADE, PRIMARY KEY(thread,uid));
CREATE TABLE life.album(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,thread uuid REFERENCES life.bonds ON DELETE CASCADE,uid uuid REFERENCES auth.users ON DELETE CASCADE,
 moment text NOT NULL CHECK(length(moment) BETWEEN 1 AND 160), created timestamptz DEFAULT now());
CREATE TABLE life.houses(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), surname text NOT NULL CHECK(surname ~ '^[[:alnum:]À-ÿ ]{3,24}$'), crest int NOT NULL CHECK(crest BETWEEN 0 AND 5),
 color int NOT NULL CHECK(color BETWEEN 0 AND 359), manor int NOT NULL CHECK(manor BETWEEN 0 AND 2), founded timestamptz DEFAULT now());
CREATE UNIQUE INDEX life_surname ON life.houses(lower(surname));
CREATE TABLE life.members(uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,house uuid NOT NULL REFERENCES life.houses ON DELETE CASCADE,
 mentor uuid REFERENCES auth.users ON DELETE SET NULL, joined timestamptz DEFAULT now(), heirloom int CHECK(heirloom BETWEEN 0 AND 5));
CREATE INDEX life_members_house ON life.members(house,joined);
CREATE TABLE life.invites(house uuid REFERENCES life.houses ON DELETE CASCADE,uid uuid REFERENCES auth.users ON DELETE CASCADE,
 mentor uuid REFERENCES life.members ON DELETE CASCADE, PRIMARY KEY(house,uid));
CREATE TABLE life.chronicle(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,house uuid REFERENCES life.houses ON DELETE CASCADE,entry text,created timestamptz DEFAULT now());
CREATE TABLE life.duels(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),host uuid REFERENCES life.houses ON DELETE CASCADE,guest uuid REFERENCES life.houses ON DELETE CASCADE,starts timestamptz, sent timestamptz DEFAULT now(),CHECK(host<>guest));
CREATE TABLE life.contenders(duel uuid REFERENCES life.duels ON DELETE CASCADE,uid uuid REFERENCES auth.users ON DELETE CASCADE,house uuid REFERENCES life.houses ON DELETE CASCADE,PRIMARY KEY(duel,uid));
--> statement-breakpoint
CREATE FUNCTION life.unlink() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF OLD.thread IS DISTINCT FROM NEW.thread OR (OLD.together_since IS NOT NULL AND NEW.together_since IS NULL) THEN
 DELETE FROM life.bonds WHERE thread=OLD.thread AND (OLD.thread IS DISTINCT FROM NEW.thread OR wedding);
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER life_unlink BEFORE UPDATE ON public.peer_links FOR EACH ROW EXECUTE FUNCTION life.unlink();
--> statement-breakpoint
CREATE TABLE public.life_audio(
 comment_id uuid PRIMARY KEY REFERENCES public.comments ON DELETE CASCADE,
 mime text NOT NULL CHECK(mime IN('audio/ogg','audio/webm','audio/mp4')),
 clip text NOT NULL CHECK(length(clip) BETWEEN 80 AND 350000 AND clip ~ '^[A-Za-z0-9+/]+=*$'),
 peaks int[] NOT NULL CHECK(cardinality(peaks)=24 AND 0<=ALL(peaks) AND 100>=ALL(peaks))
);
ALTER TABLE public.life_audio ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.life_audio FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT ON public.life_audio TO authenticated;
CREATE POLICY voice_visible ON public.life_audio FOR SELECT TO authenticated USING(
 EXISTS(SELECT FROM public.comments c WHERE c.id=comment_id AND (NOT c.hidden OR public.has_role(auth.uid(),'admin'))));
CREATE POLICY voice_author ON public.life_audio FOR INSERT TO authenticated WITH CHECK(
 EXISTS(SELECT FROM public.comments c WHERE c.id=comment_id AND c.user_id=auth.uid() AND NOT c.hidden AND c.created_at>now()-interval '1 minute'));
--> statement-breakpoint
-- Invoker preserves comments_guard, report handling and existing row policies.
CREATE FUNCTION public.life_voice(args jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE cid uuid;
BEGIN
 INSERT INTO public.comments(user_id,manga_id,chapter_id,parent_id,body,is_spoiler)
 VALUES(auth.uid(),(args->>'manga_id')::uuid,(args->>'chapter_id')::uuid,(args->>'parent_id')::uuid,args->>'body',(args->>'is_spoiler')::boolean) RETURNING id INTO cid;
 INSERT INTO public.life_audio VALUES(cid,args->>'mime',args->>'clip',ARRAY(SELECT jsonb_array_elements_text(args->'peaks')::int));
 RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.life_voice(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.life_voice(jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION life.badge(who uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT jsonb_build_object('id',who,'art',(SELECT to_jsonb(a)-'creator' FROM life.reader r JOIN life.art a ON r.equipped=a.id WHERE r.uid=who),
 'house',(SELECT to_jsonb(h)||jsonb_build_object('heirloom',m.heirloom) FROM life.members m JOIN life.houses h ON h.id=m.house WHERE m.uid=who),
 'bonds',coalesce((SELECT jsonb_agg(jsonb_build_object('name',f.username,'peer',f.id,'serial',b.serial,'ring',b.ring,'wedding',b.wedding,'left',l.a=who)) FROM public.peer_links l JOIN life.bonds b USING(thread)
 JOIN public.profiles f ON f.id=CASE WHEN who=l.a THEN l.b ELSE l.a END WHERE who IN(l.a,l.b) AND b.sealed IS NOT NULL AND (NOT b.wedding OR (l.show_a AND l.show_b))),'[]'))
$$;
CREATE FUNCTION life.book(who uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('serial',s.serial,'finished',s.finished,'chapters',s.chapters,'title',m.title,'slug',m.slug,'rating',e.rating) ORDER BY s.finished DESC),'[]')
 FROM life.stamps s JOIN public.manga m ON m.id=s.manga LEFT JOIN public.library_entries e ON e.user_id=s.uid AND e.manga_id=s.manga
 WHERE s.uid=who AND m.published AND m.deleted_at IS NULL AND (who=auth.uid() OR EXISTS(SELECT FROM life.reader r WHERE r.uid=who AND r.share))
$$;
CREATE FUNCTION life.score(d uuid,h uuid) RETURNS bigint LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT count(*) FROM life.duels x JOIN life.contenders c ON c.duel=x.id JOIN public.chapter_reads r ON r.user_id=c.uid AND r.read_at>=x.starts AND r.read_at<x.starts+interval '7 days'
 WHERE x.id=d AND c.house=h
$$;
--> statement-breakpoint
CREATE FUNCTION public.eternal_life(op text,args jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); k uuid:=(args->>'id')::uuid; t uuid:=(args->>'peer')::uuid; pair public.peer_links; bond life.bonds; design life.art;
 h uuid; leader uuid; other uuid; parent uuid; sid uuid; who text; family text; day date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
 cycle int:=floor((day-date '2025-01-03')/7.0)::int; visiting boolean:=extract(isodow FROM day) IN (5,6,7);
 admin boolean:=coalesce(public.has_role(u,'admin'),false); result jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 IF op='comments' THEN
 RETURN jsonb_build_object('authors',coalesce((SELECT jsonb_agg(life.badge(v)) FROM (SELECT DISTINCT value::uuid v FROM jsonb_array_elements_text(args->'authors') LIMIT 150) x),'[]'),
 'voices',coalesce((SELECT jsonb_agg(a.comment_id) FROM public.life_audio a JOIN public.comments c ON c.id=a.comment_id WHERE (NOT c.hidden OR admin) AND c.id IN(SELECT value::uuid FROM jsonb_array_elements_text(args->'comments') LIMIT 200)),'[]'));
 ELSIF op='profile' THEN RETURN life.badge(k)||jsonb_build_object('book',life.book(k));
 ELSIF op='passport' THEN
 INSERT INTO life.stamps(uid,manga,finished,chapters)
 SELECT u,m.id,max(r.read_at),count(*)::int FROM public.manga m JOIN public.chapters c ON c.manga_id=m.id
 LEFT JOIN public.chapter_reads r ON r.chapter_id=c.id AND r.user_id=u
 WHERE m.published AND m.deleted_at IS NULL AND m.status::text='completed' AND c.status='published' AND c.published_at<=now() AND c.deleted_at IS NULL
 AND EXISTS(SELECT FROM public.chapter_reads cr WHERE cr.manga_id=m.id AND cr.user_id=u)
 AND NOT EXISTS(SELECT FROM life.stamps s WHERE s.uid=u AND s.manga=m.id)
 GROUP BY m.id HAVING count(*)=count(r.chapter_id) ON CONFLICT DO NOTHING;
 RETURN jsonb_build_object('book',life.book(u),'shared',coalesce((SELECT share FROM life.reader WHERE uid=u),false));
 ELSIF op='share' THEN
 INSERT INTO life.reader(uid,share) VALUES(u,(args->>'share')::boolean) ON CONFLICT(uid) DO UPDATE SET share=excluded.share;
 RETURN 'true';
 ELSIF op='studio' THEN
 RETURN jsonb_build_object('admin',admin,'equipped',(SELECT equipped FROM life.reader WHERE uid=u),
 'items',coalesce((SELECT jsonb_agg(to_jsonb(a)||jsonb_build_object('mine',a.creator=u,'owned',a.creator=u OR o.uid IS NOT NULL) ORDER BY created DESC)
 FROM life.art a LEFT JOIN life.owned o ON a.id=o.art AND o.uid=u WHERE a.creator=u OR o.uid IS NOT NULL OR a.state='shop' OR (admin AND a.state='review') OR
 (a.state='market' AND mod(a.slot+cycle,6)<3)),'[]'),
 'visiting',visiting,'today',day,'tickets',(SELECT count(*) FROM public.loot_openings l WHERE user_id=u AND duplicate_converted AND NOT EXISTS(SELECT FROM life.owned o WHERE o.receipt=l.id)),
 'balance',coalesce((SELECT balance FROM public.coin_wallets WHERE user_id=u),0));
 ELSIF op IN ('save','equip','buy','trade','review','approve','reject','remove') THEN
 PERFORM pg_advisory_xact_lock(hashtextextended('life-art:'||u,0));
 IF op='save' THEN
 IF (SELECT count(*) FROM life.art WHERE creator=u)>=30 THEN RAISE EXCEPTION 'Limite de 30 criações. Exclua um rascunho.'; END IF;
 INSERT INTO life.art(creator,title,hue,accent,motif,speed,signature) VALUES(u,trim(args->>'title'),(args->>'hue')::int,(args->>'accent')::int,args->>'motif',(args->>'speed')::int,trim(args->>'signature'));
 ELSIF op='equip' THEN
 IF k IS NOT NULL AND NOT EXISTS(SELECT FROM life.art a WHERE a.id=k AND (a.creator=u OR EXISTS(SELECT FROM life.owned WHERE art=k AND uid=u))) THEN RAISE EXCEPTION 'Estilo indisponível.'; END IF;
 INSERT INTO life.reader(uid,equipped) VALUES(u,k) ON CONFLICT(uid) DO UPDATE SET equipped=k;
 ELSIF op='remove' THEN DELETE FROM life.art WHERE id=k AND creator=u AND state IN('private','rejected');
 ELSIF op='review' THEN UPDATE life.art SET state='review' WHERE id=k AND creator=u AND state IN('private','rejected');
 ELSIF op IN ('approve','reject') THEN
 IF NOT admin THEN RAISE EXCEPTION 'Acesso restrito.'; END IF;
 UPDATE life.art SET state=CASE WHEN op='approve' THEN 'shop' ELSE 'rejected' END,price=coalesce((args->>'price')::int,0) WHERE id=k AND state='review';
 ELSE
 SELECT * INTO design FROM life.art WHERE id=k FOR SHARE;
 IF NOT FOUND OR design.creator=u OR NOT (design.state='shop' OR (design.state='market' AND visiting AND mod(design.slot+cycle,6)<3)) THEN RAISE EXCEPTION 'Oferta indisponível.'; END IF;
 IF op='trade' THEN
 SELECT id INTO sid FROM public.loot_openings l WHERE user_id=u AND duplicate_converted AND NOT EXISTS(SELECT FROM life.owned WHERE receipt=l.id) ORDER BY created_at LIMIT 1 FOR UPDATE;
 IF sid IS NULL OR design.state<>'market' THEN RAISE EXCEPTION 'Troca indisponível.'; END IF;
 END IF;
 INSERT INTO life.owned VALUES(u,k,sid);
 IF op='buy' AND design.price>0 THEN
 PERFORM public.coins_apply(u,-design.price,'purchase',design.title,'life:'||u||':'||k,NULL,u);
 END IF;
 END IF;
 RETURN 'true';
 END IF;
 IF op='bonds' THEN
 RETURN jsonb_build_object('friends',coalesce((SELECT jsonb_agg(jsonb_build_object('id',l.thread,'peer',f.id,'name',f.username,'since',l.friends_since,'couple',l.together_since,'visible',l.show_a AND l.show_b,
 'bond',to_jsonb(b),'album',coalesce((SELECT jsonb_agg(x ORDER BY x.created DESC) FROM (SELECT m.moment,m.created,p.username,m.id FROM life.album m JOIN public.profiles p ON m.uid=p.id WHERE m.thread=l.thread ORDER BY m.id DESC LIMIT 50)x),'[]')) ORDER BY f.username)
 FROM public.peer_links l JOIN public.profiles f ON f.id=CASE WHEN u=l.a THEN l.b ELSE l.a END LEFT JOIN life.bonds b USING(thread)
 WHERE u IN(l.a,l.b) AND l.thread IS NOT NULL),'[]'),
 'guests',coalesce((SELECT jsonb_agg(jsonb_build_object('serial',b.serial,'ring',b.ring,'names',pa.username||' & '||pb.username,'sealed',b.sealed))
 FROM life.guests g JOIN life.bonds b USING(thread) JOIN public.peer_links l USING(thread) JOIN public.profiles pa ON pa.id=l.a JOIN public.profiles pb ON pb.id=l.b
 WHERE g.uid=u AND l.show_a AND l.show_b AND EXISTS(SELECT FROM public.peer_links x WHERE x.thread IS NOT NULL AND u IN(x.a,x.b) AND (l.a IN(x.a,x.b) OR l.b IN(x.a,x.b)))),'[]'));
 ELSIF op IN('offer','accept','undo','memory','forget','invite') THEN
 SELECT * INTO pair FROM public.peer_links WHERE thread=k AND u IN(a,b) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Amizade indisponível.'; END IF;
 other:=CASE WHEN pair.a=u THEN pair.b ELSE pair.a END;
 SELECT * INTO bond FROM life.bonds WHERE thread=k;
 IF op='offer' THEN
 IF (args->>'wedding')::boolean AND pair.together_since IS NULL THEN RAISE EXCEPTION 'Confirme o casal em Amigos.'; END IF;
 INSERT INTO life.bonds(thread,proposer,ring,wedding) VALUES(k,u,(args->>'ring')::int,(args->>'wedding')::boolean);
 INSERT INTO public.notifications(user_id,title,link) VALUES(other,'Novo convite de laço','/vida#lacos');
 ELSIF op='undo' THEN DELETE FROM life.bonds WHERE thread=k;
 ELSIF op='accept' AND bond.proposer=other AND bond.sealed IS NULL THEN
 UPDATE life.bonds SET sealed=now() WHERE thread=k;
 INSERT INTO public.notifications(user_id,title,link) VALUES(other,'Laço confirmado · veja a cerimônia','/vida#lacos');
 ELSIF bond.sealed IS NULL THEN RAISE EXCEPTION 'Confirme o laço primeiro.';
 ELSIF op='memory' THEN
 IF EXISTS(SELECT FROM life.album WHERE uid=u AND thread=k AND created>now()-interval '10 seconds') THEN RAISE EXCEPTION 'Aguarde alguns segundos.'; END IF;
 INSERT INTO life.album(thread,uid,moment) VALUES(k,u,trim(args->>'moment'));
 ELSIF op='forget' THEN DELETE FROM life.album WHERE thread=k AND id=(args->>'memory')::bigint;
 ELSIF op='invite' AND bond.wedding AND pair.show_a AND pair.show_b AND t<>other AND EXISTS(SELECT FROM public.peer_links WHERE a=least(u,t) AND b=greatest(u,t) AND thread IS NOT NULL) AND NOT EXISTS(SELECT FROM public.peer_links WHERE a=least(other,t) AND b=greatest(other,t) AND (block_a OR block_b)) THEN
 INSERT INTO life.guests VALUES(k,t);
 INSERT INTO public.notifications(user_id,title,link) VALUES(t,'Convite para uma cerimônia','/vida#lacos');
 ELSE RAISE EXCEPTION 'Convite indisponível. Confira a visibilidade do casal.'; END IF;
 RETURN 'true';
 END IF;
 IF op<>'family' THEN PERFORM pg_advisory_xact_lock(hashtextextended('life:families',0)); END IF;
 SELECT house INTO h FROM life.members WHERE uid=u;
 SELECT uid INTO leader FROM life.members WHERE house=h ORDER BY joined,uid LIMIT 1;
 SELECT username INTO who FROM public.profiles WHERE id=u;
 IF op='family' THEN
 RETURN jsonb_build_object('house',(SELECT to_jsonb(f) FROM life.houses f WHERE id=h),'leader',leader,
 'members',coalesce((SELECT jsonb_agg(to_jsonb(m)||jsonb_build_object('name',p.username) ORDER BY joined,uid) FROM life.members m JOIN public.profiles p ON p.id=m.uid WHERE house=h),'[]'),
 'invites',coalesce((SELECT jsonb_agg(f) FROM life.invites i JOIN life.houses f ON f.id=i.house WHERE i.uid=u),'[]'),
 'log',coalesce((SELECT jsonb_agg(x) FROM (SELECT entry,created FROM life.chronicle WHERE house=h ORDER BY id DESC LIMIT 50)x),'[]'),
 'duels',coalesce((SELECT jsonb_agg(x) FROM (SELECT d.id,d.host=h home,f.surname,d.starts,life.score(d.id,h) ours,life.score(d.id,f.id) theirs FROM life.duels d JOIN life.houses f ON f.id=CASE WHEN d.host=h THEN d.guest ELSE d.host END WHERE h IN(d.host,d.guest) ORDER BY d.sent DESC LIMIT 10)x),'[]'));
 ELSIF op='found' AND h IS NULL THEN
 INSERT INTO life.houses(surname,color,crest,manor) VALUES(trim(args->>'name'),(args->>'color')::int,(args->>'crest')::int,(args->>'manor')::int) RETURNING id INTO h;
 INSERT INTO life.members(uid,house) VALUES(u,h); DELETE FROM life.invites WHERE uid=u;
 family:=who||' fundou a dinastia';
 ELSIF op='join' AND h IS NULL THEN
 SELECT mentor INTO parent FROM life.invites WHERE uid=u AND house=k;
 IF parent IS NULL OR NOT EXISTS(SELECT FROM public.peer_links WHERE a=least(parent,u) AND b=greatest(parent,u) AND thread IS NOT NULL) THEN RAISE EXCEPTION 'Convite inválido.'; END IF;
 h:=k; INSERT INTO life.members(uid,house,mentor) VALUES(u,h,parent);DELETE FROM life.invites WHERE uid=u;
 family:=who||' entrou na família';
 ELSIF op='decline' THEN DELETE FROM life.invites WHERE uid=u AND house=k;
 ELSIF op='leave' AND h IS NOT NULL THEN
 UPDATE life.members SET mentor=NULL WHERE mentor=u AND house=h;
 DELETE FROM life.members WHERE uid=u;
 DELETE FROM life.houses WHERE id=h AND NOT EXISTS(SELECT FROM life.members WHERE house=h);
 IF FOUND THEN RETURN 'true'; END IF;
 family:=who||' saiu da família';
 ELSIF op='adopt' AND h IS NOT NULL AND NOT EXISTS(SELECT FROM life.members WHERE uid=t) AND EXISTS(SELECT FROM public.peer_links WHERE a=least(t,u) AND b=greatest(t,u) AND thread IS NOT NULL) THEN
 INSERT INTO life.invites VALUES(h,t,u);
 INSERT INTO public.notifications(user_id,title,link) VALUES(t,'Convite para uma dinastia','/vida#dinastias');
 ELSIF u=leader AND op='inherit' THEN
 UPDATE life.members SET heirloom=(SELECT crest FROM life.houses WHERE id=h) WHERE house=h AND uid=t AND uid<>u AND heirloom IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Herança indisponível.'; END IF;
 family:=who||' entregou a insígnia ancestral a '||(SELECT username FROM public.profiles WHERE id=t);
 ELSIF u=leader AND op='rival' THEN
 SELECT id INTO other FROM life.houses WHERE lower(surname)=lower(trim(args->>'name')) AND id<>h;
 IF other IS NULL OR EXISTS(SELECT FROM life.duels WHERE (h IN(host,guest) OR other IN(host,guest)) AND coalesce(starts,sent)>now()-interval '7 days') THEN RAISE EXCEPTION 'Confira o sobrenome ou aguarde a disputa atual.'; END IF;
 INSERT INTO life.duels(host,guest) VALUES(h,other);
 INSERT INTO public.notifications(user_id,title,link) SELECT uid,'Desafio de dinastias','/vida#dinastias' FROM life.members WHERE house=other ORDER BY joined,uid LIMIT 1;
 ELSIF u=leader AND op='cancel' THEN DELETE FROM life.duels WHERE id=k AND h IN(host,guest) AND starts IS NULL;
 ELSIF u=leader AND op='duel' THEN
 UPDATE life.duels SET starts=now() WHERE id=k AND guest=h AND starts IS NULL AND sent>now()-interval '7 days' RETURNING host INTO other;
 IF NOT FOUND THEN RAISE EXCEPTION 'Desafio expirado.'; END IF;
 INSERT INTO life.contenders SELECT k,uid,house FROM life.members WHERE house IN(h,other);
 family:='Início de uma disputa de leitura de sete dias';
 ELSE RAISE EXCEPTION 'Ação indisponível ou sem permissão.'; END IF;
 IF family IS NOT NULL THEN INSERT INTO life.chronicle(house,entry) VALUES(h,family); END IF;
 RETURN 'true';
END $$;
REVOKE ALL ON FUNCTION public.eternal_life(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_life(text,jsonb) TO authenticated;
