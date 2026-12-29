-- The editorial roster is independent from reader guilds and scan credits.
CREATE SCHEMA editorial;
REVOKE ALL ON SCHEMA editorial FROM PUBLIC,anon,authenticated;
CREATE TABLE editorial.teams(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 leader uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 name text NOT NULL CHECK(length(name) BETWEEN 2 AND 40 AND name !~ '[[:cntrl:]]')
);
CREATE UNIQUE INDEX editorial_team_name ON editorial.teams(lower(name));
CREATE TABLE editorial.members(
 team uuid REFERENCES editorial.teams ON DELETE CASCADE,
 editor uuid REFERENCES auth.users ON DELETE CASCADE,
 PRIMARY KEY(team,editor)
);
CREATE INDEX editorial_by_editor ON editorial.members(editor);
CREATE TABLE editorial.assignments(
 work uuid PRIMARY KEY REFERENCES public.manga ON DELETE CASCADE,
 responsible uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 team uuid REFERENCES editorial.teams ON DELETE CASCADE,
 revision uuid NOT NULL DEFAULT gen_random_uuid(),
 since timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX editorial_by_team ON editorial.assignments(team);
CREATE INDEX editorial_by_admin ON editorial.assignments(responsible);
ALTER TABLE editorial.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE editorial.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE editorial.assignments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA editorial FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION editorial.allowed(person uuid, book uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT coalesce(public.has_role(person,'admin'),false) AND NOT EXISTS (
  SELECT FROM editorial.assignments a WHERE a.work=book AND a.responsible<>person
   AND NOT EXISTS (SELECT FROM editorial.members m WHERE m.team=a.team AND m.editor=person)
 )
$$;
-- The media API passes the verified actor. This lookup never grants write access.
CREATE FUNCTION public.editorial_upload(person uuid, book uuid) RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path='' AS $$
 SELECT editorial.allowed(person,book) AND EXISTS(SELECT FROM public.manga WHERE id=book AND deleted_at IS NULL)
$$;
REVOKE ALL ON FUNCTION public.editorial_upload(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.editorial_upload(uuid,uuid) TO service_role;
--> statement-breakpoint
-- Shared transaction locks protect both assigned and not-yet-assigned works.
CREATE FUNCTION editorial.guard(book uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF book IS NULL OR auth.uid() IS NULL THEN RETURN; END IF;
 PERFORM pg_advisory_xact_lock_shared(hashtextextended(book::text,99001));
 IF NOT editorial.allowed(auth.uid(),book) THEN
   RAISE EXCEPTION 'Publicação reservada a outro administrador ou guilda.' USING ERRCODE='42501';
 END IF;
END $$;
CREATE FUNCTION editorial.check_chapter() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_OP<>'INSERT' THEN PERFORM editorial.guard(OLD.manga_id); END IF;
 IF TG_OP='INSERT' OR (TG_OP='UPDATE' AND NEW.manga_id IS DISTINCT FROM OLD.manga_id)
 THEN PERFORM editorial.guard(NEW.manga_id); END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER editorial_chapter BEFORE INSERT OR UPDATE OR DELETE ON public.chapters
 FOR EACH ROW EXECUTE FUNCTION editorial.check_chapter();
-- Check once per work per statement, including changes via admin_set_chapter_pages.
CREATE FUNCTION editorial.check_pages() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE book uuid;
BEGIN
 FOR book IN SELECT DISTINCT c.manga_id FROM changed p JOIN public.chapters c ON c.id=p.chapter_id ORDER BY 1
 LOOP PERFORM editorial.guard(book); END LOOP;
 RETURN NULL;
END $$;
CREATE TRIGGER editorial_added AFTER INSERT ON public.chapter_pages REFERENCING NEW TABLE AS changed
 FOR EACH STATEMENT EXECUTE FUNCTION editorial.check_pages();
CREATE TRIGGER editorial_removed AFTER DELETE ON public.chapter_pages REFERENCING OLD TABLE AS changed
 FOR EACH STATEMENT EXECUTE FUNCTION editorial.check_pages();
CREATE TRIGGER editorial_original AFTER UPDATE ON public.chapter_pages REFERENCING OLD TABLE AS changed
 FOR EACH STATEMENT EXECUTE FUNCTION editorial.check_pages();
CREATE TRIGGER editorial_destination AFTER UPDATE ON public.chapter_pages REFERENCING NEW TABLE AS changed
 FOR EACH STATEMENT EXECUTE FUNCTION editorial.check_pages();
CREATE FUNCTION editorial.check_removal() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_OP='DELETE' THEN PERFORM editorial.guard(OLD.id); RETURN OLD; END IF;
 IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at OR NEW.published IS DISTINCT FROM OLD.published
 THEN PERFORM editorial.guard(OLD.id); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER editorial_visibility BEFORE DELETE OR UPDATE OF deleted_at,published ON public.manga
 FOR EACH ROW EXECUTE FUNCTION editorial.check_removal();
--> statement-breakpoint
-- A departing administrator cannot retain a personal reservation or membership.
CREATE FUNCTION editorial.offboard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF OLD.role='admin' AND NOT EXISTS(SELECT FROM public.user_roles WHERE user_id=OLD.user_id AND role='admin') THEN
  UPDATE editorial.assignments a SET responsible=t.leader,revision=gen_random_uuid()
   FROM editorial.teams t WHERE a.team=t.id AND a.responsible=OLD.user_id AND t.leader<>OLD.user_id;
  DELETE FROM editorial.members WHERE editor=OLD.user_id;
  DELETE FROM editorial.teams WHERE leader=OLD.user_id;
  DELETE FROM editorial.assignments WHERE responsible=OLD.user_id;
 END IF;
 RETURN NULL;
END $$;
CREATE TRIGGER editorial_offboard AFTER DELETE OR UPDATE OF user_id,role ON public.user_roles
 FOR EACH ROW EXECUTE FUNCTION editorial.offboard();
--> statement-breakpoint
CREATE FUNCTION public.publication_desk(op text DEFAULT 'view',args jsonb DEFAULT '{}') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 u uuid:=auth.uid(); owner_access boolean; group_id uuid:=(args->>'team')::uuid;
 member_id uuid:=(args->>'editor')::uuid; captain uuid; book uuid; requested uuid[];
 label text:=btrim(args->>'name'); previous editorial.assignments; snapshot jsonb;
BEGIN
 IF u IS NULL OR NOT coalesce(public.has_role(u,'admin'),false) THEN
  RAISE EXCEPTION 'Acesso restrito à administração.' USING ERRCODE='42501';
 END IF;
 owner_access:=coalesce(public.has_role(u,'owner'),false);
 IF op='access' THEN RETURN to_jsonb(editorial.allowed(u,(args->>'work')::uuid)); END IF;
 IF op IS NULL OR op NOT IN ('view','create','join','remove','dissolve','claim','release','move') THEN
  RAISE EXCEPTION 'Ação desconhecida.';
 END IF;
 IF op<>'view' THEN
  PERFORM FROM public.user_roles WHERE user_id=u AND role='admin' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Permissão alterada.'; END IF;
  IF group_id IS NOT NULL THEN
   SELECT leader INTO captain FROM editorial.teams WHERE id=group_id FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Guilda indisponível.'; END IF;
  END IF;
  IF op='create' THEN
   IF label IS NULL OR length(label) NOT BETWEEN 2 AND 40 THEN RAISE EXCEPTION 'Use de 2 a 40 caracteres.'; END IF;
   INSERT INTO editorial.teams(name,leader) VALUES(label,u) RETURNING id INTO group_id;
   INSERT INTO editorial.members VALUES(group_id,u);
  ELSIF op IN ('join','remove','dissolve') THEN
   IF group_id IS NULL OR (captain<>u AND NOT owner_access AND NOT (op='remove' AND member_id IS NOT DISTINCT FROM u))
   THEN RAISE EXCEPTION 'Apenas a liderança pode gerenciar a guilda.'; END IF;
   IF op='dissolve' THEN
    IF EXISTS(SELECT FROM editorial.assignments WHERE team=group_id) THEN RAISE EXCEPTION 'Libere as obras antes de encerrar a guilda.'; END IF;
    DELETE FROM editorial.teams WHERE id=group_id;
   ELSIF op='join' THEN
    PERFORM FROM public.user_roles WHERE user_id=member_id AND role='admin' FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Selecione um administrador ativo.'; END IF;
    INSERT INTO editorial.members VALUES(group_id,member_id) ON CONFLICT DO NOTHING;
   ELSE
    IF member_id=captain OR member_id IS NULL THEN RAISE EXCEPTION 'A liderança não pode sair.'; END IF;
    FOR book IN SELECT work FROM editorial.assignments WHERE team=group_id ORDER BY work LOOP
     PERFORM pg_advisory_xact_lock(hashtextextended(book::text,99001));
    END LOOP;
    UPDATE editorial.assignments SET responsible=captain,revision=gen_random_uuid()
     WHERE team=group_id AND responsible=member_id;
    DELETE FROM editorial.members WHERE team=group_id AND editor=member_id;
   END IF;
  ELSE
   IF op='claim' THEN
    SELECT array_agg(DISTINCT x::uuid ORDER BY x::uuid) INTO requested FROM jsonb_array_elements_text(args->'works') x;
    IF coalesce(cardinality(requested),0) NOT BETWEEN 1 AND 100 OR array_position(requested,NULL) IS NOT NULL
     THEN RAISE EXCEPTION 'Escolha de 1 a 100 obras.'; END IF;
   ELSE
    requested:=ARRAY[(args->>'work')::uuid];
   END IF;
   IF group_id IS NOT NULL AND NOT EXISTS(SELECT FROM editorial.members WHERE team=group_id AND editor=u)
    THEN RAISE EXCEPTION 'Você não integra essa guilda.'; END IF;
   FOREACH book IN ARRAY requested LOOP
    IF book IS NULL THEN RAISE EXCEPTION 'Obra inválida.'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(book::text,99001));
    SELECT * INTO previous FROM editorial.assignments WHERE work=book FOR UPDATE;
    IF op='claim' THEN
     IF previous.work IS NOT NULL THEN RAISE EXCEPTION 'Outro ADM já reservou uma das obras. Seleção não aplicada.'; END IF;
     IF NOT EXISTS(SELECT FROM public.manga WHERE id=book AND deleted_at IS NULL) THEN RAISE EXCEPTION 'Obra indisponível.'; END IF;
     INSERT INTO editorial.assignments(work,responsible,team) VALUES(book,u,group_id);
    ELSE
     IF previous.work IS NULL OR previous.revision IS DISTINCT FROM (args->>'revision')::uuid
      THEN RAISE EXCEPTION 'A reserva mudou. Confira a lista atualizada.'; END IF;
     IF previous.responsible<>u AND NOT owner_access AND NOT EXISTS(SELECT FROM editorial.teams WHERE id=previous.team AND leader=u)
      THEN RAISE EXCEPTION 'Reserva de outro ADM.'; END IF;
     IF op='release' THEN DELETE FROM editorial.assignments WHERE work=book;
     ELSE
      member_id:=coalesce(member_id,u);
      PERFORM FROM public.user_roles WHERE user_id=member_id AND role='admin' FOR SHARE;
      IF NOT FOUND OR (group_id IS NOT NULL AND NOT EXISTS(SELECT FROM editorial.members WHERE team=group_id AND editor=member_id))
      THEN RAISE EXCEPTION 'Escolha um responsável da guilda.'; END IF;
      UPDATE editorial.assignments SET responsible=member_id,team=group_id,revision=gen_random_uuid(),since=now() WHERE work=book;
     END IF;
    END IF;
   END LOOP;
  END IF;
  INSERT INTO public.admin_logs(actor_id,action,details) VALUES(u,'editorial_'||op,
   jsonb_build_object('guild',group_id,'editor',member_id,'works',requested,'from',previous.responsible));
 END IF;
 SELECT jsonb_build_object('me',u,'owner',owner_access,
  'admins',coalesce((SELECT jsonb_agg(jsonb_build_object('id',r.user_id,'name',p.username) ORDER BY p.username)
    FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id WHERE r.role='admin'),'[]'),
  'teams',coalesce((SELECT jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'leader',t.leader,
    'members',ARRAY(SELECT editor FROM editorial.members WHERE team=t.id ORDER BY editor)) ORDER BY t.name)
    FROM editorial.teams t),'[]'),
  'assignments',coalesce((SELECT jsonb_object_agg(a.work,jsonb_build_object('responsible',a.responsible,'team',a.team,
    'revision',a.revision,'since',a.since)) FROM editorial.assignments a),'{}')
 ) INTO snapshot;
 RETURN snapshot;
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA editorial FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.publication_desk(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.publication_desk(text,jsonb) TO authenticated;
