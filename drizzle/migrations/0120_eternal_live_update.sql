-- Last reported release per signed-in account. No IPs, URLs or device identifiers.
CREATE TABLE radar_private.live_builds (
  reader uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  build bigint,
  installed boolean,
  seen timestamptz NOT NULL
);
ALTER TABLE radar_private.live_builds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE radar_private.live_builds FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- Existing PostgREST requests carry a self-reported version. This is a metric
-- only, never an authorization signal. Avoid a write on every heartbeat.
CREATE FUNCTION radar_private.observe_build() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  person uuid := auth.uid();
  client_info text;
  v bigint;
  app boolean;
BEGIN
  IF person IS NULL THEN RETURN; END IF;
  client_info := nullif(current_setting('request.headers',true),'')::jsonb->>'x-client-info';
  IF client_info ~ '^eternal-(web|app)/[0-9]{13}$' THEN
    v := right(client_info,13)::bigint;
    app := client_info LIKE 'eternal-app/%';
  END IF;
  IF EXISTS (SELECT FROM radar_private.live_builds b WHERE b.reader=person
      AND b.build IS NOT DISTINCT FROM v AND b.installed IS NOT DISTINCT FROM app
      AND b.seen > now()-interval '3 minutes') THEN RETURN; END IF;
  INSERT INTO radar_private.live_builds AS b(reader,build,installed,seen)
    VALUES(person,v,app,now())
  ON CONFLICT(reader) DO UPDATE SET build=excluded.build,installed=excluded.installed,seen=excluded.seen
    WHERE b.seen < excluded.seen;
EXCEPTION WHEN OTHERS THEN
  -- Diagnostics must never block the inbox or the reader.
  RETURN;
END $$;
REVOKE ALL ON FUNCTION radar_private.observe_build() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION radar_private.observe_build() TO authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.radar_sync_notifications()
RETURNS integer LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path='' AS $$
DECLARE delivered integer;
BEGIN
  delivered := radar_private.sync_notifications();
  PERFORM radar_private.observe_build();
  RETURN delivered;
END $$;
REVOKE ALL ON FUNCTION public.radar_sync_notifications() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.radar_sync_notifications() TO authenticated;
--> statement-breakpoint
-- The fullscreen reader has no notification bell. Use its existing activity signal.
CREATE FUNCTION radar_private.observe_reader_build() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  PERFORM radar_private.observe_build();
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION radar_private.observe_reader_build() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER reader_live_build AFTER INSERT OR UPDATE ON public.reader_signals
  FOR EACH ROW WHEN (NEW.kind='active') EXECUTE FUNCTION radar_private.observe_reader_build();
--> statement-breakpoint
CREATE FUNCTION public.admin_live_updates(p_build bigint) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN
    RAISE EXCEPTION 'admin only' USING ERRCODE='42501';
  END IF;
  RETURN (SELECT jsonb_build_object(
    'sampled',now(),'current',count(*) FILTER (WHERE build=p_build),
    'older',count(*) FILTER (WHERE build<p_build),
    'unknown',count(*) FILTER (WHERE build IS NULL OR build>p_build),
    'older_app',count(*) FILTER (WHERE build<p_build AND installed),
    'older_web',count(*) FILTER (WHERE build<p_build AND NOT installed)
  ) FROM radar_private.live_builds WHERE seen >= now()-interval '10 minutes');
END $$;
REVOKE ALL ON FUNCTION public.admin_live_updates(bigint) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_live_updates(bigint) TO authenticated;
