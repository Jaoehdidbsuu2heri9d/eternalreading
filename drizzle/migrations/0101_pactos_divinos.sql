-- Pacts use the existing class, Codex and loadout records. Their goals cannot
-- be obtained via the ordinary chapter-count discovery path.
WITH patrons(id,school,stat,mantle,arts) AS (VALUES
 (0,'monarch',5,'Arquivista dos Feitos',ARRAY['Memória dos Heróis','Chave do Arquivo','Vigília da História','Crônica dos Imortais']),
 (1,'mage',4,'Oráculo da Maré',ARRAY['Olhar de Nácar','Torrente de Runas','Eco das Profundezas','Oceano sem Margens']),
 (2,'assassin',2,'Arauto da Lua Partida',ARRAY['Instinto Lunar','Adaga do Crescente','Véu de Prata','Dança das Sete Luas']),
 (3,'paladin',3,'Guardião da Forja Rubra',ARRAY['Pele de Brasa','Martelo de Obsidiana','Coração da Forja','Erupção do Primeiro Sol']),
 (4,'necromancer',6,'Pastor dos Ecos',ARRAY['Escuta dos Antigos','Fio das Almas','Cântico dos Ausentes','Procissão das Sombras']),
 (5,'monarch',1,'Regente da Tempestade',ARRAY['Pulso do Trovão','Espada do Vendaval','Coroa de Nuvens','Queda do Firmamento']),
 (6,'mage',4,'Astrônomo do Jardim',ARRAY['Raízes de Luz','Pétala Astral','Semente de Constelação','Primavera das Estrelas'])
), base AS (SELECT *, 'pact-'||id AS root FROM patrons)
INSERT INTO system_v2.catalog(code,label,kind,school,stat,boost,goal,rarity,bundle)
 SELECT root,mantle,'class',NULL,stat,10,2147483647,9,NULL FROM base
 UNION ALL
 SELECT root||'-'||i,arts[i],(ARRAY['passive','active','passive','ultimate'])[i],
 school,stat,(ARRAY[2,4,5,8])[i],2147483647,(ARRAY[4,5,6,8])[i],root
 FROM base CROSS JOIN generate_series(1,4) i;
--> statement-breakpoint
-- One stable patron per work. Each record is measured within one work,
-- even in the global log. Never pool partial goals from several titles.
CREATE FUNCTION system_v2.patron(w uuid) RETURNS int
LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
 SELECT 1 + get_byte(uuid_send(w),15) % 6
$$;
CREATE FUNCTION system_v2.pact_progress(u uuid,w uuid)
RETURNS TABLE(patron int, progress int[], goals int[], day_count int, sprint_days int)
LANGUAGE sql STABLE SET search_path='' AS $$
 WITH days AS (
   SELECT r.manga_id,r.read_on,count(*)::int n
   FROM public.chapter_reads r JOIN public.manga m ON m.id=r.manga_id
   WHERE r.user_id=u AND (w IS NULL OR r.manga_id=w)
    AND m.published AND m.deleted_at IS NULL
   GROUP BY r.manga_id,r.read_on
 ), books AS (
   SELECT system_v2.patron(manga_id) id,sum(n)::int total,max(n) sprint,count(*)::int visits,
    (array_agg(n ORDER BY read_on DESC))[1] day_n,count(*) FILTER (WHERE n>=8)::int sprint_n
   FROM days GROUP BY manga_id
 ), records AS (
   SELECT id,max(total) t,max(sprint) s,max(visits) v,max(day_n) d,max(sprint_n) runs FROM books GROUP BY id
 )
 SELECT p,ARRAY[coalesce(t,0),coalesce(s,0),coalesce(v,0),coalesce(t,0)],ARRAY[3,8,3,30],d,runs
 FROM generate_series(1,6) p LEFT JOIN records ON id=p
 WHERE w IS NULL OR p=system_v2.patron(w)
 UNION ALL
 SELECT 0,array_fill(n,ARRAY[4]),ARRAY[1,10,25,50],0,0
 FROM (SELECT count(*)::int n FROM public.user_achievements WHERE user_id=u AND w IS NULL) a
 WHERE w IS NULL
$$;
REVOKE ALL ON FUNCTION system_v2.patron(uuid),system_v2.pact_progress(uuid,uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.system_pacts(p_work uuid DEFAULT NULL,p_patron int DEFAULT NULL,p_slot int DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); h system_v2.heroes; root text; art text; result jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sessão necessária'; END IF;
 IF p_work IS NOT NULL AND NOT EXISTS (
  SELECT FROM public.manga WHERE id=p_work AND published AND deleted_at IS NULL
 ) THEN RAISE EXCEPTION 'Obra indisponível'; END IF;
 IF p_slot IS NOT NULL THEN
  IF p_patron IS NULL OR p_patron NOT BETWEEN 0 AND 6 OR p_slot NOT BETWEEN 1 AND 4
   OR NOT EXISTS (SELECT FROM system_v2.pact_progress(u,p_work) p
      WHERE p.patron=p_patron AND p.progress[p_slot]>=p.goals[p_slot])
  THEN RAISE EXCEPTION 'Condição do pacto não cumprida'; END IF;
  root:='pact-'||p_patron; art:=root||'-'||p_slot;
  INSERT INTO system_v2.heroes(owner_id) VALUES(u) ON CONFLICT DO NOTHING;
  SELECT * INTO h FROM system_v2.heroes WHERE owner_id=u FOR UPDATE;
  IF NOT h.learned ? art THEN
   h.learned:=h.learned||jsonb_build_object(art,1);
   IF h.learned ?& ARRAY[root||'-1',root||'-2',root||'-3',root||'-4']
      AND NOT root=ANY(h.unlocked) THEN
    h.unlocked:=array_append(h.unlocked,root);
   END IF;
   UPDATE system_v2.heroes SET learned=h.learned,unlocked=h.unlocked,revision=revision+1 WHERE owner_id=u;
  END IF;
 ELSE
  SELECT * INTO h FROM system_v2.heroes WHERE owner_id=u;
 END IF;
 SELECT jsonb_agg(jsonb_build_object('id',p.patron,'mantle',c.label,
  'complete',coalesce(c.code=ANY(h.unlocked),false),'arts',(
   SELECT jsonb_agg(jsonb_build_object('slot',i,'label',s.label,'kind',s.kind,'rarity',s.rarity,
    'current',p.progress[i],'goal',p.goals[i],'level',coalesce((h.learned->>s.code)::int,0)) ORDER BY i)
   FROM generate_series(1,4) i JOIN system_v2.catalog s ON s.code=c.code||'-'||i
  )) ORDER BY p.patron) INTO result
 FROM system_v2.pact_progress(u,p_work) p JOIN system_v2.catalog c ON c.code='pact-'||p.patron;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.system_pacts(uuid,int,int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.system_pacts(uuid,int,int) TO authenticated;
--> statement-breakpoint
-- Advisory only. A failure here must never undo a confirmed chapter.
ALTER FUNCTION public.record_chapter_read_with_rewards(uuid) RENAME TO confirm_before_pacts;
ALTER FUNCTION public.confirm_before_pacts(uuid) SET SCHEMA system_v2;
REVOKE ALL ON FUNCTION system_v2.confirm_before_pacts(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; u uuid:=auth.uid(); w uuid; sign jsonb;
BEGIN
 result:=system_v2.confirm_before_pacts(p_chapter);
 IF result->>'valid'='true' AND result->>'chapter_added'='true' THEN
  BEGIN
   SELECT manga_id INTO w FROM public.chapter_reads WHERE user_id=u AND chapter_id=p_chapter;
   IF w IS NULL THEN RETURN result; END IF;
   SELECT jsonb_build_object('work',w,'title',m.title,'patron',p.patron,'slot',i,'label',c.label)
    INTO sign FROM system_v2.pact_progress(u,w) p CROSS JOIN generate_series(1,4) i
    JOIN public.manga m ON m.id=w AND m.published AND m.deleted_at IS NULL
    JOIN system_v2.catalog c ON c.code='pact-'||p.patron||'-'||i
    LEFT JOIN system_v2.heroes h ON h.owner_id=u
    WHERE p.progress[i]=p.goals[i] AND (i<>2 OR (p.day_count=8 AND p.sprint_days=1)) AND (i<>3 OR p.day_count=1)
      AND NOT coalesce(h.learned ? c.code,false)
    ORDER BY i DESC LIMIT 1;
   IF sign IS NOT NULL THEN result:=result||jsonb_build_object('pact_sign',sign); END IF;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Pact notice deferred (%)',SQLSTATE;
  END;
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;
