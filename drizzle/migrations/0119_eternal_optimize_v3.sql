-- Complete an uploaded draft in one transaction. Keep the existing editorial
-- policies, triggers, page validation and scheduled publication date.
CREATE FUNCTION public.admin_publish_draft(p_work uuid, p_chapter uuid, p_urls text[])
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN
    RAISE EXCEPTION 'admin only' USING ERRCODE='42501';
  END IF;
  IF coalesce(cardinality(p_urls),0)=0 OR EXISTS (
    SELECT FROM unnest(p_urls) u WHERE u IS NULL OR btrim(u)=''
  ) THEN RAISE EXCEPTION 'missing pages' USING ERRCODE='22023'; END IF;
  PERFORM 1 FROM public.chapters WHERE id=p_chapter AND manga_id=p_work
    AND status='draft' AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'draft unavailable' USING ERRCODE='42501'; END IF;
  PERFORM public.admin_set_chapter_pages(p_chapter,p_urls);
  UPDATE public.manga SET updated_at=clock_timestamp() WHERE id=p_work AND deleted_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'work unavailable' USING ERRCODE='42501'; END IF;
  UPDATE public.chapters SET status='published'
    WHERE id=p_chapter AND manga_id=p_work AND status='draft' AND deleted_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'publication denied' USING ERRCODE='42501'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.admin_publish_draft(uuid,uuid,text[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_publish_draft(uuid,uuid,text[]) TO authenticated;
--> statement-breakpoint
-- On demand only. Expose aggregate counters, never SQL text, client addresses or reader IDs.
CREATE FUNCTION public.admin_database_health() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN
    RAISE EXCEPTION 'admin only' USING ERRCODE='42501';
  END IF;
  RETURN (SELECT jsonb_build_object(
    'sampled',statement_timestamp(), 'reset',d.stats_reset,
    'clients',(SELECT count(*) FROM pg_catalog.pg_stat_activity WHERE backend_type='client backend'),
    'capacity',current_setting('max_connections')::int,
    'waiting',(SELECT count(*) FROM pg_catalog.pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock'),
    'rollbacks',d.xact_rollback, 'deadlocks',d.deadlocks, 'temporary',d.temp_bytes,
    'progress',(SELECT n_tup_ins+n_tup_upd FROM pg_catalog.pg_stat_user_tables
      WHERE schemaname='public' AND relname='reading_history')
  ) FROM pg_catalog.pg_stat_database d WHERE datname=current_database());
END $$;
REVOKE ALL ON FUNCTION public.admin_database_health() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_database_health() TO authenticated;
