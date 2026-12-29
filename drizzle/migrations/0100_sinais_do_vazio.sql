-- New milestones only. Existing drops, equipped slots and hero levels stay intact.
DO $guard$
BEGIN
 IF EXISTS (SELECT FROM system_v2.catalog WHERE (kind='class' OR school IS NOT NULL)
   AND goal IN (8,38,78,152,218,330,550,700,900))
 THEN RAISE EXCEPTION 'Já existe uma descoberta em um dos marcos dos Sinais do Vazio.'; END IF;
END $guard$;
INSERT INTO system_v2.catalog(code,label,kind,school,stat,boost,goal,rarity,bundle) VALUES
 ('veil-sight','Visão Além do Véu','passive','mage',4,2,8,11,NULL),
 ('veil-scribe','Escriba das Fendas','class',NULL,4,7,38,11,NULL),
 ('veil-ink','Tinta do Infinito','active','mage',4,4,38,4,'veil-scribe'),
 ('veil-index','Índice Proibido','passive','mage',5,4,38,4,'veil-scribe'),
 ('veil-erase','Rasura do Mundo','ultimate','mage',4,5,38,5,'veil-scribe'),
 ('veil-step','Passo entre Páginas','active','assassin',2,6,78,11,NULL),
 ('veil-silence','Silêncio dos Tronos','ultimate','monarch',5,7,152,11,NULL),
 ('veil-eclipse','Sentinela do Sol Negro','class',NULL,3,15,218,11,NULL),
 ('veil-aegis','Égide do Ocaso','passive','paladin',3,7,218,6,'veil-eclipse'),
 ('veil-lance','Lança da Penumbra','active','paladin',1,7,218,6,'veil-eclipse'),
 ('veil-zenith','Zênite sem Luz','ultimate','paladin',3,8,218,7,'veil-eclipse'),
 ('veil-debt','Pacto das Almas Errantes','passive','necromancer',5,8,330,11,NULL),
 ('veil-vow','Juramento da Estrela Morta','active','paladin',3,10,550,11,NULL),
 ('veil-nameless','Soberano Sem Nome','class',NULL,5,18,700,11,NULL),
 ('veil-edict','Édito do Último Reino','active','monarch',1,10,700,9,'veil-nameless'),
 ('veil-tithe','Tributo dos Exilados','passive','monarch',6,11,700,9,'veil-nameless'),
 ('veil-fall','Queda do Trono Vazio','ultimate','monarch',5,12,700,10,'veil-nameless'),
 ('veil-origin','Retorno à Página Zero','ultimate','mage',4,13,900,11,NULL);
--> statement-breakpoint
-- Keep the full existing reading transaction, including the anomaly hit and all rewards.
ALTER FUNCTION public.record_chapter_read_with_rewards(uuid) RENAME TO confirm_before_signs;
ALTER FUNCTION public.confirm_before_signs(uuid) SET SCHEMA system_v2;
REVOKE ALL ON FUNCTION system_v2.confirm_before_signs(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; n int; omen text;
BEGIN
 result:=system_v2.confirm_before_signs(p_chapter);
 IF result->>'valid'='true' AND result->>'chapter_added'='true'
   AND NOT (result ? 'reading_drop') AND result->>'awakening' IS NULL
   AND coalesce(result->'awakenings','[]'::jsonb)='[]'::jsonb THEN
  SELECT peak INTO n FROM system_v2.heroes WHERE owner_id=auth.uid();
  omen:=CASE n WHEN 7 THEN 'watcher' WHEN 37 THEN 'intrusion' WHEN 77 THEN 'footsteps'
    WHEN 151 THEN 'silence' WHEN 217 THEN 'eclipse' WHEN 329 THEN 'debt'
    WHEN 549 THEN 'vow' WHEN 699 THEN 'interference' WHEN 899 THEN 'origin' END;
  IF omen IS NOT NULL THEN
   result:=result||jsonb_build_object('system_omen',omen);
  END IF;
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;
