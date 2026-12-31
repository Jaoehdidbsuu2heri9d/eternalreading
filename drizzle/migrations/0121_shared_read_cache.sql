-- Only opaque revisions. A rollback of a publication also rolls back its invalidation.
CREATE TABLE radar_private.read_revisions (
  family text PRIMARY KEY, revisions jsonb NOT NULL
);
ALTER TABLE radar_private.read_revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON radar_private.read_revisions FROM PUBLIC, anon, authenticated;
-- One atomic patch per family avoids taking locks on overlapping groups in
-- different orders during simultaneous imports. Nothing here is reader state.
INSERT INTO radar_private.read_revisions(family,revisions)
SELECT family,jsonb_object_agg(scope,gen_random_uuid()) FROM (VALUES
  ('library','catalog'),('library','chapters'),('library','latest'),('library','readable'),
  ('library','scans'),('community','rank'),('community','guilds'),('community','shop')
) v(family,scope) GROUP BY family;
--> statement-breakpoint
CREATE FUNCTION radar_private.bump_read_revisions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF TG_LEVEL='STATEMENT' THEN
    IF NOT EXISTS(SELECT FROM changed_pages) THEN RETURN NULL; END IF;
  ELSIF TG_TABLE_NAME='chapters' THEN
    IF OLD.status IS DISTINCT FROM 'published' AND NEW.status IS DISTINCT FROM 'published'
      THEN RETURN NULL; END IF;
  END IF;
  UPDATE radar_private.read_revisions SET revisions=revisions ||
    (SELECT jsonb_object_agg(k,gen_random_uuid()) FROM unnest(TG_ARGV) k)
    WHERE revisions ? TG_ARGV[0];
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION radar_private.bump_read_revisions() FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Do not invalidate for view counters, chapter reads, XP, inventory or sales.
CREATE TRIGGER cache_works AFTER INSERT OR DELETE OR UPDATE OF
  published,deleted_at,slug,title,alt_title,synopsis,author,artist,cover_url,banner_url,
  status,type,age_rating,featured,scan_id ON public.manga
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('catalog','latest','readable','chapters');
CREATE TRIGGER cache_genres AFTER INSERT OR DELETE OR UPDATE ON public.genres
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('catalog');
CREATE TRIGGER cache_work_genres AFTER INSERT OR DELETE OR UPDATE ON public.manga_genres
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('catalog');
CREATE TRIGGER cache_scans AFTER INSERT OR DELETE OR UPDATE ON public.scans
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('scans','catalog','latest');
--> statement-breakpoint
CREATE TRIGGER cache_chapters AFTER INSERT OR DELETE OR UPDATE OF
  manga_id,status,deleted_at,published_at,number,title ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('chapters','latest','catalog','readable');
-- Statement, not row: importing a batch of pages only touches a single revision.
CREATE TRIGGER cache_pages_insert AFTER INSERT ON public.chapter_pages
  REFERENCING NEW TABLE AS changed_pages FOR EACH STATEMENT EXECUTE FUNCTION radar_private.bump_read_revisions('readable');
CREATE TRIGGER cache_pages_delete AFTER DELETE ON public.chapter_pages
  REFERENCING OLD TABLE AS changed_pages FOR EACH STATEMENT EXECUTE FUNCTION radar_private.bump_read_revisions('readable');
CREATE TRIGGER cache_pages_move AFTER UPDATE OF chapter_id ON public.chapter_pages
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('readable');
--> statement-breakpoint
CREATE TRIGGER cache_collections AFTER INSERT OR DELETE OR UPDATE ON public.cosmetic_collections
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('shop');
CREATE TRIGGER cache_cosmetics AFTER INSERT OR DELETE OR UPDATE OF
  active,in_shop,collection_slug,media_url,media_path,effect,animation,preview,rarity,slug
  ON public.cosmetics FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('shop','rank');
CREATE TRIGGER cache_events AFTER INSERT OR DELETE OR UPDATE ON public.site_event_themes
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('shop','rank','guilds');
CREATE TRIGGER cache_factions AFTER INSERT OR DELETE OR UPDATE ON public.factions
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('guilds');
CREATE TRIGGER cache_seasons AFTER INSERT OR DELETE OR UPDATE ON public.faction_seasons
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('guilds');
CREATE TRIGGER cache_rank_profiles AFTER DELETE OR UPDATE OF username,display_name,avatar_path,avatar_url ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION radar_private.bump_read_revisions('rank');
--> statement-breakpoint
CREATE FUNCTION public.shared_read_versions() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT jsonb_object_agg(k,v) FROM radar_private.read_revisions, jsonb_each(revisions) AS items(k,v)
    WHERE (SELECT auth.uid()) IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.shared_read_versions() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.shared_read_versions() TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.admin_expire_reads(p_scope text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN
    RAISE EXCEPTION 'admin only' USING ERRCODE='42501';
  END IF;
  UPDATE radar_private.read_revisions SET revisions=revisions || jsonb_build_object(p_scope,gen_random_uuid())
    WHERE revisions ? p_scope;
  IF NOT FOUND THEN RAISE EXCEPTION 'invalid scope' USING ERRCODE='22023'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.admin_expire_reads(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_expire_reads(text) TO authenticated;
