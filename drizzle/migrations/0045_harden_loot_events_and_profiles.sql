CREATE INDEX IF NOT EXISTS loot_crate_rewards_crate_type_idx
  ON public.loot_crate_rewards(crate_type_id);
CREATE INDEX IF NOT EXISTS loot_crate_rewards_cosmetic_idx
  ON public.loot_crate_rewards(cosmetic_id) WHERE cosmetic_id IS NOT NULL;

DROP POLICY loot_crate_types_read ON public.loot_crate_types;
CREATE POLICY loot_crate_types_read ON public.loot_crate_types
  FOR SELECT TO authenticated
  USING (
    active
    OR (select public.has_role((select auth.uid()), 'admin'))
    OR EXISTS (
      SELECT 1 FROM public.user_loot_crates uc
      WHERE uc.crate_type_id = loot_crate_types.id
        AND uc.user_id = (select auth.uid())
    )
  );

DROP POLICY loot_crate_rewards_read ON public.loot_crate_rewards;
CREATE POLICY loot_crate_rewards_read ON public.loot_crate_rewards
  FOR SELECT TO authenticated
  USING (
    (select public.has_role((select auth.uid()), 'admin'))
    OR (
      active
      AND EXISTS (
        SELECT 1 FROM public.loot_crate_types t
        WHERE t.id = loot_crate_rewards.crate_type_id AND t.active
      )
    )
  );

DROP POLICY user_loot_crates_own_read ON public.user_loot_crates;
CREATE POLICY user_loot_crates_own_read ON public.user_loot_crates
  FOR SELECT TO authenticated
  USING (
    user_id = (select auth.uid())
    OR (select public.has_role((select auth.uid()), 'admin'))
  );

DROP POLICY loot_openings_own_read ON public.loot_openings;
CREATE POLICY loot_openings_own_read ON public.loot_openings
  FOR SELECT TO authenticated
  USING (
    user_id = (select auth.uid())
    OR (select public.has_role((select auth.uid()), 'admin'))
  );

CREATE OR REPLACE FUNCTION public.owner_activate_site_event_theme(p_theme uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  target public.site_event_themes;
BEGIN
  IF uid IS NULL OR NOT public.has_role(uid, 'owner') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO target FROM public.site_event_themes WHERE id = p_theme FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'event not found'; END IF;
  IF target.starts_at IS NOT NULL AND target.starts_at > now() THEN
    RAISE EXCEPTION 'event starts in the future';
  END IF;
  IF target.ends_at IS NOT NULL AND target.ends_at <= now() THEN
    RAISE EXCEPTION 'event already ended';
  END IF;

  UPDATE public.site_event_themes
  SET status = 'archived', updated_by = uid, updated_at = now()
  WHERE status = 'active' AND id <> p_theme;

  UPDATE public.site_event_themes
  SET status = 'active', updated_by = uid, updated_at = now()
  WHERE id = p_theme;

  INSERT INTO public.admin_logs(actor_id, action, details)
  VALUES (uid, 'event_theme_activated', jsonb_build_object('theme_id', p_theme, 'name', target.name));
END;
$$;
REVOKE ALL ON FUNCTION public.owner_activate_site_event_theme(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owner_activate_site_event_theme(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.public_profile_favorites(p_user uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF p_user IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user) THEN
    RETURN jsonb_build_object('total', 0, 'items', '[]'::jsonb);
  END IF;

  RETURN (
    WITH favorite_rows AS (
      SELECT f.manga_id, f.created_at
      FROM public.favorites f
      JOIN public.manga m ON m.id = f.manga_id
      WHERE f.user_id = p_user AND m.published AND m.deleted_at IS NULL
      ORDER BY f.created_at DESC
      LIMIT 200
    ), items AS (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', m.id,
          'slug', m.slug,
          'title', m.title,
          'alt_title', m.alt_title,
          'synopsis', m.synopsis,
          'author', m.author,
          'artist', m.artist,
          'cover_url', m.cover_url,
          'banner_url', m.banner_url,
          'status', m.status,
          'type', m.type,
          'featured', m.featured,
          'views', m.views,
          'updated_at', m.updated_at,
          'scan', CASE WHEN s.id IS NULL THEN NULL ELSE jsonb_build_object('id', s.id, 'name', s.name, 'slug', s.slug) END,
          'manga_genres', COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
              'genres', jsonb_build_object('id', g.id, 'slug', g.slug, 'name', g.name)
            ))
            FROM public.manga_genres mg
            JOIN public.genres g ON g.id = mg.genre_id
            WHERE mg.manga_id = m.id
          ), '[]'::jsonb)
        ) ORDER BY fr.created_at DESC
      ) AS value
      FROM favorite_rows fr
      JOIN public.manga m ON m.id = fr.manga_id
      LEFT JOIN public.scans s ON s.id = m.scan_id
    )
    SELECT jsonb_build_object(
      'total', (
        SELECT count(*) FROM public.favorites f
        JOIN public.manga m ON m.id = f.manga_id
        WHERE f.user_id = p_user AND m.published AND m.deleted_at IS NULL
      ),
      'items', COALESCE((SELECT value FROM items), '[]'::jsonb)
    )
  );
END;
$$;
REVOKE ALL ON FUNCTION public.public_profile_favorites(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.public_profile_favorites(uuid) TO authenticated;