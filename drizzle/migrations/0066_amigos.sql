-- Friendship is independent of public follows. Each unordered pair has one row.
CREATE TABLE public.peer_links (
 a uuid REFERENCES auth.users(id) ON DELETE CASCADE,
 b uuid REFERENCES auth.users(id) ON DELETE CASCADE,
 PRIMARY KEY(a,b), CHECK(a<b),
 requested uuid, thread uuid UNIQUE, friends_since timestamptz,
 block_a boolean NOT NULL DEFAULT false, block_b boolean NOT NULL DEFAULT false,
 proposal uuid, together_since timestamptz,
 show_a boolean NOT NULL DEFAULT false, show_b boolean NOT NULL DEFAULT false,
 room uuid UNIQUE, host uuid, chapter uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
 expires timestamptz, accepted boolean NOT NULL DEFAULT false,
 page_a integer, page_b integer, ping_a timestamptz, ping_b timestamptz,
 changed timestamptz NOT NULL DEFAULT now(),
 CHECK(requested IN (a,b)), CHECK(proposal IN (a,b)), CHECK(host IN (a,b)),
 CHECK(thread IS NULL OR (requested IS NULL AND NOT block_a AND NOT block_b)),
 CHECK(thread IS NOT NULL OR (proposal IS NULL AND together_since IS NULL AND room IS NULL))
);
CREATE INDEX peer_links_b ON public.peer_links(b);
CREATE TABLE public.peer_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), thread uuid NOT NULL,
 seq bigint GENERATED ALWAYS AS IDENTITY,
 sender uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 recipient uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 body text NOT NULL CHECK(length(body) BETWEEN 1 AND 1500),
 sent_at timestamptz NOT NULL DEFAULT clock_timestamp(), seen boolean NOT NULL DEFAULT false
);
CREATE INDEX peer_timeline ON public.peer_messages(thread,seq DESC);
CREATE INDEX peer_unread ON public.peer_messages(thread,recipient) WHERE NOT seen;
CREATE TABLE public.peer_reports (
 id uuid PRIMARY KEY, reporter uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 sender uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE, body text NOT NULL,
 reported_at timestamptz NOT NULL DEFAULT now(), reviewed_by uuid, reviewed_at timestamptz
);
CREATE TABLE public.peer_limits (
 person uuid REFERENCES auth.users ON DELETE CASCADE, kind text,
 started timestamptz NOT NULL, uses int NOT NULL, PRIMARY KEY(person,kind)
);
ALTER TABLE public.peer_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.peer_links,public.peer_messages,public.peer_reports,public.peer_limits FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.peer_action(p_peer uuid,p_kind text,p_data jsonb DEFAULT '{}')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 me uuid:=auth.uid(); lo uuid:=least(me,p_peer); hi uuid:=greatest(me,p_peer);
 pair public.peer_links%ROWTYPE; content text:=btrim(coalesce(p_data->>'body',''));
 alert text; result uuid; other uuid; budget int; last_edit timestamptz;
BEGIN
 IF me IS NULL OR p_peer IS NULL OR p_peer=me OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=p_peer)
 THEN RAISE EXCEPTION 'Leitor indisponível.'; END IF;
 -- Deterministic ordering serializes simultaneous proposals even across different pairs.
 PERFORM pg_advisory_xact_lock(hashtextextended(lo::text,66));
 PERFORM pg_advisory_xact_lock(hashtextextended(hi::text,66));
 IF p_kind IN ('request','propose','send','invite') THEN
   IF EXISTS(SELECT 1 FROM public.comment_bans WHERE user_id=me) THEN RAISE EXCEPTION 'Envios suspensos pela moderação.'; END IF;
   INSERT INTO public.peer_limits AS l(person,kind,started,uses) VALUES(me,p_kind,now(),1)
   ON CONFLICT(person,kind) DO UPDATE SET
     uses=CASE WHEN l.started<=now()-interval '1 minute' THEN 1 ELSE l.uses+1 END,
     started=CASE WHEN l.started<=now()-interval '1 minute' THEN now() ELSE l.started END
   RETURNING uses INTO budget;
   IF budget>(CASE p_kind WHEN 'send' THEN 25 ELSE 5 END) THEN RAISE EXCEPTION 'Aguarde um minuto antes de enviar novamente.'; END IF;
 END IF;
 IF p_kind IN ('request','block') THEN
   INSERT INTO public.peer_links(a,b,changed) VALUES(lo,hi,'-infinity') ON CONFLICT DO NOTHING;
 END IF;
 SELECT * INTO pair FROM public.peer_links WHERE a=lo AND b=hi FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Atualize seus contatos.'; END IF;
 last_edit:=pair.changed;
 IF p_kind='block' OR p_kind='unfriend' AND pair.thread IS NOT NULL THEN
   IF p_kind='block' THEN
     pair.block_a:=pair.block_a OR me=lo; pair.block_b:=pair.block_b OR me=hi;
   END IF;
   pair.requested:=NULL; pair.thread:=NULL; pair.friends_since:=NULL;
   pair.proposal:=NULL; pair.together_since:=NULL; pair.show_a:=false; pair.show_b:=false;
   pair.room:=NULL; pair.changed:=now();
 ELSIF p_kind='unblock' THEN
   IF me=lo THEN pair.block_a:=false; ELSE pair.block_b:=false; END IF;
 ELSIF pair.block_a OR pair.block_b THEN RAISE EXCEPTION 'Contato indisponível.';
 ELSIF p_kind='request' AND pair.thread IS NULL AND pair.requested IS NULL THEN
   IF last_edit>now()-interval '1 day' THEN RAISE EXCEPTION 'Aguarde 24 horas antes de enviar um novo pedido.'; END IF;
   pair.requested:=me; alert:='Novo pedido de amizade';
 ELSIF p_kind='accept' AND pair.requested=p_peer THEN
   pair.requested:=NULL; pair.thread:=gen_random_uuid(); pair.friends_since:=now(); alert:='Pedido de amizade aceito';
 ELSIF p_kind='dismiss' AND pair.requested IS NOT NULL THEN
   pair.requested:=NULL; pair.changed:=now();
 ELSIF pair.thread IS NULL THEN RAISE EXCEPTION 'É preciso aceitar a amizade primeiro.';
 ELSIF p_kind IN ('propose','couple') AND pair.together_since IS NULL THEN
   IF EXISTS(SELECT 1 FROM public.peer_links WHERE together_since IS NOT NULL AND (a IN (lo,hi) OR b IN (lo,hi)))
   THEN RAISE EXCEPTION 'Convite de casal indisponível.'; END IF;
   IF p_kind='propose' AND pair.proposal IS NULL THEN
     IF pair.changed>now()-interval '1 day' THEN RAISE EXCEPTION 'Aguarde 24 horas antes de propor novamente.'; END IF;
     pair.proposal:=me; alert:='Novo convite de casal';
   ELSIF p_kind='couple' AND pair.proposal=p_peer THEN
     pair.together_since:=now(); pair.proposal:=NULL; alert:='Convite de casal aceito';
     UPDATE public.peer_links SET proposal=NULL WHERE proposal IS NOT NULL AND (a IN(lo,hi) OR b IN(lo,hi));
   ELSE RAISE EXCEPTION 'Confira o convite de casal.'; END IF;
 ELSIF (p_kind='decline' AND pair.proposal IS NOT NULL) OR (p_kind='separate' AND pair.together_since IS NOT NULL) THEN
   pair.proposal:=NULL; pair.together_since:=NULL; pair.show_a:=false; pair.show_b:=false; pair.changed:=now();
 ELSIF p_kind='visibility' AND pair.together_since IS NOT NULL THEN
   IF me=lo THEN pair.show_a:=coalesce(p_data->'show'='true'::jsonb,false);
   ELSE pair.show_b:=coalesce(p_data->'show'='true'::jsonb,false); END IF;
 ELSIF p_kind='send' THEN
   IF length(content) NOT BETWEEN 1 AND 1500 THEN RAISE EXCEPTION 'Escreva de 1 a 1.500 caracteres.'; END IF;
   IF NOT EXISTS(SELECT 1 FROM public.peer_messages WHERE thread=pair.thread AND recipient=p_peer AND NOT seen) THEN alert:='Nova mensagem privada'; END IF;
   INSERT INTO public.peer_messages(thread,sender,recipient,body) VALUES(pair.thread,me,p_peer,content) RETURNING id INTO result;
 ELSIF p_kind='read' THEN
   UPDATE public.peer_messages SET seen=true WHERE thread=pair.thread AND recipient=me AND NOT seen
   AND seq<=(SELECT seq FROM public.peer_messages WHERE thread=pair.thread AND id=(p_data->>'id')::uuid);
 ELSIF p_kind='delete' THEN
   DELETE FROM public.peer_messages WHERE id=(p_data->>'id')::uuid AND thread=pair.thread AND sender=me;
   IF NOT FOUND THEN RAISE EXCEPTION 'Mensagem indisponível.'; END IF;
 ELSIF p_kind='report' THEN
   INSERT INTO public.peer_reports(id,reporter,sender,body)
    SELECT id,me,sender,body FROM public.peer_messages WHERE id=(p_data->>'id')::uuid AND thread=pair.thread AND recipient=me
    ON CONFLICT DO NOTHING;
   IF NOT FOUND THEN RAISE EXCEPTION 'Mensagem indisponível ou já denunciada.'; END IF;
 ELSIF p_kind IN ('invite','join') THEN
   IF p_kind='invite' THEN
     IF pair.expires>now() AND pair.room IS NOT NULL THEN RAISE EXCEPTION 'Já há uma leitura ou convite com este amigo.'; END IF;
     IF EXISTS(SELECT 1 FROM public.peer_links WHERE room IS NOT NULL AND expires>now() AND (host=me OR (accepted AND me IN(a,b))))
     THEN RAISE EXCEPTION 'Encerre a leitura ou convite atual antes de iniciar outro.'; END IF;
     pair.room:=gen_random_uuid(); pair.host:=me; pair.chapter:=(p_data->>'chapter')::uuid;
     pair.expires:=now()+interval '15 minutes'; pair.accepted:=false; alert:='Convite para ler juntos';
   ELSE
     IF pair.room IS NULL OR pair.room IS DISTINCT FROM (p_data->>'room')::uuid OR pair.host<>p_peer OR pair.accepted OR pair.expires<=now()
     THEN RAISE EXCEPTION 'Convite indisponível.'; END IF;
     IF EXISTS(SELECT 1 FROM public.peer_links WHERE room<>pair.room AND expires>now() AND
       ((accepted AND (a IN(lo,hi) OR b IN(lo,hi))) OR host=me))
     THEN RAISE EXCEPTION 'Já existe outra leitura em andamento.'; END IF;
     pair.accepted:=true; pair.expires:=now()+interval '2 hours'; alert:='Seu amigo entrou na leitura';
   END IF;
   IF NOT EXISTS(SELECT 1 FROM public.chapters c JOIN public.manga m ON m.id=c.manga_id
     WHERE c.id=pair.chapter AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now()
     AND m.published AND m.deleted_at IS NULL AND EXISTS(SELECT 1 FROM public.chapter_pages WHERE chapter_id=c.id))
   THEN RAISE EXCEPTION 'Capítulo indisponível.'; END IF;
   result:=pair.room;
 ELSIF p_kind='end' AND pair.room=(p_data->>'room')::uuid THEN pair.room:=NULL;
 ELSE RAISE EXCEPTION 'Ação indisponível. Atualize seus contatos.'; END IF;
 IF p_kind NOT IN ('send','read','delete','report') THEN
   UPDATE public.peer_links SET requested=pair.requested,thread=pair.thread,friends_since=pair.friends_since,
    block_a=pair.block_a,block_b=pair.block_b,proposal=pair.proposal,together_since=pair.together_since,
    show_a=pair.show_a,show_b=pair.show_b,changed=pair.changed,room=pair.room,
    host=CASE WHEN pair.room IS NOT NULL THEN pair.host END,chapter=CASE WHEN pair.room IS NOT NULL THEN pair.chapter END,
    expires=CASE WHEN pair.room IS NOT NULL THEN pair.expires END,accepted=pair.room IS NOT NULL AND pair.accepted,
    page_a=CASE WHEN room=pair.room THEN page_a END,page_b=CASE WHEN room=pair.room THEN page_b END,
    ping_a=CASE WHEN room=pair.room THEN ping_a END,ping_b=CASE WHEN room=pair.room THEN ping_b END
   WHERE a=lo AND b=hi;
 END IF;
 IF alert IS NOT NULL THEN
   INSERT INTO public.notifications(user_id,title,link) VALUES(p_peer,alert,'/amigos');
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.peer_action(uuid,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.peer_action(uuid,text,jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.peer_inbox() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH mine AS (
 SELECT l.*,auth.uid()=l.a AS first_person,CASE WHEN l.a=auth.uid() THEN l.b ELSE l.a END AS peer
 FROM public.peer_links l WHERE auth.uid() IN(l.a,l.b)
 ), contacts AS (
 SELECT p.id,p.username,p.display_name,p.avatar_path,p.avatar_url,
  CASE WHEN l.block_a OR l.block_b THEN 'blocked' WHEN l.thread IS NOT NULL THEN 'friend'
    WHEN l.requested=auth.uid() THEN 'sent' ELSE 'received' END AS state,
  l.friends_since,l.together_since,l.proposal,l.show_a AND l.show_b AS visible,
  CASE WHEN l.first_person THEN l.show_a ELSE l.show_b END AS sharing,
  (SELECT count(*) FROM public.peer_messages d WHERE d.thread=l.thread AND d.recipient=auth.uid() AND NOT d.seen) AS unread,
  (SELECT d.sent_at FROM public.peer_messages d WHERE d.thread=l.thread ORDER BY d.seq DESC LIMIT 1) AS recent,
  CASE WHEN l.expires>now() AND m.id IS NOT NULL THEN jsonb_build_object(
    'id',l.room,'host',l.host,'chapter',c.id,'number',c.number,'title',m.title,'slug',m.slug,'accepted',l.accepted,'expires',l.expires) END AS session
 FROM mine l JOIN public.profiles p ON p.id=l.peer
 LEFT JOIN public.chapters c ON c.id=l.chapter AND c.deleted_at IS NULL AND c.published_at<=now() AND c.status='published'
 LEFT JOIN public.manga m ON m.id=c.manga_id AND m.published AND m.deleted_at IS NULL
 WHERE l.thread IS NOT NULL OR l.requested IS NOT NULL OR (CASE WHEN l.first_person THEN l.block_a ELSE l.block_b END)
 )
 SELECT coalesce(jsonb_agg(contacts ORDER BY unread DESC,recent DESC NULLS LAST,username),'[]') FROM contacts
$$;
CREATE FUNCTION public.peer_couple(p_user uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('username',p.username,'since',l.together_since) FROM public.peer_links l
 JOIN public.profiles p ON p.id=CASE WHEN l.a=p_user THEN l.b ELSE l.a END
 WHERE auth.uid() IS NOT NULL AND p_user IN(l.a,l.b) AND l.together_since IS NOT NULL AND l.show_a AND l.show_b
$$;
CREATE FUNCTION public.peer_chat(p_peer uuid, p_before uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(q)-'seq' ORDER BY q.seq),'[]') FROM (
   SELECT d.seq,d.id,d.body,d.sent_at,d.sender=auth.uid() AS mine
   FROM public.peer_messages d JOIN public.peer_links l ON l.thread=d.thread
   WHERE auth.uid() IS NOT NULL AND p_peer IS NOT NULL AND p_peer<>auth.uid() AND l.a=least(auth.uid(),p_peer) AND l.b=greatest(auth.uid(),p_peer)
   AND (p_before IS NULL OR d.seq<(SELECT x.seq FROM public.peer_messages x WHERE x.thread=l.thread AND x.id=p_before))
   ORDER BY d.seq DESC LIMIT 40
 ) q
$$;
--> statement-breakpoint
-- Exchange page positions only for the accepted chapter. Never create reads, XP or checkpoints.
CREATE FUNCTION public.peer_position(p_room uuid,p_chapter uuid,p_page integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE me uuid:=auth.uid(); link public.peer_links%ROWTYPE; partner text;
BEGIN
 SELECT l.* INTO link FROM public.peer_links l JOIN public.chapters c ON l.chapter=c.id JOIN public.manga m ON m.id=c.manga_id
 WHERE l.room=p_room AND l.chapter=p_chapter AND me IN(l.a,l.b) AND l.expires>now()
 AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now() AND m.published AND m.deleted_at IS NULL FOR UPDATE OF l;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT username INTO partner FROM public.profiles WHERE id=CASE WHEN link.a=me THEN link.b ELSE link.a END;
 IF NOT link.accepted THEN RETURN jsonb_build_object('username',partner,'waiting',true); END IF;
 IF p_page IS NOT NULL AND (p_page<1 OR p_page>(SELECT count(*) FROM public.chapter_pages WHERE chapter_id=p_chapter)) THEN
   RAISE EXCEPTION 'Página inválida.';
 END IF;
 IF me=link.a THEN
   UPDATE public.peer_links SET page_a=p_page,ping_a=now() WHERE room=p_room AND
     (page_a IS DISTINCT FROM p_page OR ping_a IS NULL OR ping_a<now()-interval '10 seconds');
 ELSE
   UPDATE public.peer_links SET page_b=p_page,ping_b=now() WHERE room=p_room AND
     (page_b IS DISTINCT FROM p_page OR ping_b IS NULL OR ping_b<now()-interval '10 seconds');
 END IF;
 RETURN jsonb_build_object('username',partner,'waiting',false,'page',CASE
   WHEN me=link.a AND link.ping_b>now()-interval '25 seconds' THEN link.page_b
   WHEN me=link.b AND link.ping_a>now()-interval '25 seconds' THEN link.page_a END);
END $$;
CREATE FUNCTION public.peer_moderation(p_review uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR public.has_role(auth.uid(),'admin'::public.app_role) IS NOT TRUE THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
 IF p_review IS NOT NULL THEN UPDATE public.peer_reports SET reviewed_at=now(),reviewed_by=auth.uid() WHERE id=p_review AND reviewed_at IS NULL; END IF;
 RETURN (SELECT coalesce(jsonb_agg(r),'[]') FROM (
   SELECT m.id,m.body,m.reported_at,p.username FROM public.peer_reports m JOIN public.profiles p ON p.id=m.sender
   WHERE m.reviewed_at IS NULL ORDER BY m.reported_at LIMIT 100) r);
END $$;
REVOKE ALL ON FUNCTION public.peer_inbox(),public.peer_couple(uuid),public.peer_chat(uuid,uuid),public.peer_position(uuid,uuid,integer),public.peer_moderation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.peer_inbox(),public.peer_couple(uuid),public.peer_chat(uuid,uuid),public.peer_position(uuid,uuid,integer),public.peer_moderation(uuid) TO authenticated;
