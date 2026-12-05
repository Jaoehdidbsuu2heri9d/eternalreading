-- 1. Tighten SELECT RLS on user_achievements (own rows or admin/owner; public profile view uses profile_achievements RPC)
DROP POLICY IF EXISTS "user_achievements read" ON public.user_achievements;
CREATE POLICY "user_achievements read"
  ON public.user_achievements
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'owner'::public.app_role)
  );

-- 2. Tighten SELECT RLS on feed_reactions (only visible non-hidden posts, own reactions, or admin/owner)
DROP POLICY IF EXISTS "feed_reactions_read" ON public.feed_reactions;
CREATE POLICY "feed_reactions_read"
  ON public.feed_reactions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.feed_posts p
      WHERE p.id = feed_reactions.post_id
        AND NOT p.hidden
    )
    OR user_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'owner'::public.app_role)
  );

-- 3. Tighten SELECT RLS on faction_season_scores (only active factions in active/completed seasons, or admin/owner)
DROP POLICY IF EXISTS "faction_season_scores_read_authenticated" ON public.faction_season_scores;
CREATE POLICY "faction_season_scores_read_authenticated"
  ON public.faction_season_scores
  FOR SELECT
  TO authenticated
  USING (
    (
      EXISTS (
        SELECT 1
        FROM public.factions f
        WHERE f.slug = faction_season_scores.faction_slug
          AND f.active
      )
      AND EXISTS (
        SELECT 1
        FROM public.faction_seasons s
        WHERE s.id = faction_season_scores.season_id
          AND s.status IN ('active', 'completed')
      )
    )
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'owner'::public.app_role)
  );

-- 4. Tighten SELECT RLS on faction_season_members (own row or admin/owner; aggregate counts served via RPC)
DROP POLICY IF EXISTS "faction_season_members_read_authenticated" ON public.faction_season_members;
CREATE POLICY "faction_season_members_read_authenticated"
  ON public.faction_season_members
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'owner'::public.app_role)
  );

-- 5. Tighten SELECT RLS on user_factions (own row or admin/owner; overview/top roster/profile badge served via RPC)
DROP POLICY IF EXISTS "user_factions_roster_read" ON public.user_factions;
CREATE POLICY "user_factions_roster_read"
  ON public.user_factions
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'owner'::public.app_role)
  );

-- 6. Tighten SELECT RLS on profiles (own profile or admin/owner; scoped public lookups served via RPC)
DROP POLICY IF EXISTS "profiles_select_auth" ON public.profiles;
CREATE POLICY "profiles_select_auth"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'owner'::public.app_role)
  );

-- Scoped community RPCs returning only minimal public fields (never private preferences or full table dumps)

CREATE OR REPLACE FUNCTION public.public_profile_by_username(p_username text)
RETURNS TABLE (
  id uuid,
  username text,
  display_name text,
  bio text,
  avatar_url text,
  avatar_path text,
  banner_url text,
  gif_banner_path text,
  gif_banner_equipped boolean,
  xp integer,
  level integer,
  plan public.plan_tier,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.username,
    p.display_name,
    p.bio,
    p.avatar_url,
    p.avatar_path,
    p.banner_url,
    p.gif_banner_path,
    p.gif_banner_equipped,
    p.xp,
    p.level,
    p.plan,
    p.created_at
  FROM public.profiles p
  WHERE p.username = p_username
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.public_profile_by_username(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.public_profile_by_username(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.public_profiles_by_ids(p_ids uuid[])
RETURNS TABLE (
  id uuid,
  username text,
  display_name text,
  avatar_path text,
  avatar_url text,
  level integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_ids IS NULL OR cardinality(p_ids) = 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.username,
    p.display_name,
    p.avatar_path,
    p.avatar_url,
    p.level
  FROM public.profiles p
  WHERE p.id = ANY(p_ids[1:100]);
END;
$$;

REVOKE ALL ON FUNCTION public.public_profiles_by_ids(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.public_profiles_by_ids(uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.profile_faction(p_user uuid)
RETURNS TABLE (
  faction_slug text,
  contribution_points integer,
  faction_name text,
  accent_color text,
  emblem text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_user IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    uf.faction_slug,
    uf.contribution_points,
    f.name AS faction_name,
    f.accent_color,
    f.emblem
  FROM public.user_factions uf
  JOIN public.factions f ON f.slug = uf.faction_slug AND f.active
  WHERE uf.user_id = p_user
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.profile_faction(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.profile_faction(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.faction_roster_overview()
RETURNS TABLE (
  faction_slug text,
  member_count integer,
  total_points integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    f.slug AS faction_slug,
    count(uf.user_id)::integer AS member_count,
    coalesce(sum(uf.contribution_points), 0)::integer AS total_points
  FROM public.factions f
  LEFT JOIN public.user_factions uf ON uf.faction_slug = f.slug
  WHERE f.active
  GROUP BY f.slug;
END;
$$;

REVOKE ALL ON FUNCTION public.faction_roster_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.faction_roster_overview() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.faction_top_members(p_faction_slug text, p_limit integer DEFAULT 8)
RETURNS TABLE (
  user_id uuid,
  faction_slug text,
  contribution_points integer,
  joined_at timestamp with time zone,
  username text,
  display_name text,
  avatar_url text,
  avatar_path text,
  level integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(coalesce(p_limit, 8), 1), 20);
BEGIN
  IF auth.uid() IS NULL OR p_faction_slug IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    uf.user_id,
    uf.faction_slug,
    uf.contribution_points,
    uf.joined_at,
    p.username,
    p.display_name,
    p.avatar_url,
    p.avatar_path,
    p.level
  FROM public.user_factions uf
  JOIN public.factions f ON f.slug = uf.faction_slug AND f.active
  JOIN public.profiles p ON p.id = uf.user_id
  WHERE uf.faction_slug = p_faction_slug
  ORDER BY uf.contribution_points DESC, uf.joined_at ASC
  LIMIT v_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.faction_top_members(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.faction_top_members(text, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.faction_season_member_counts(p_season_id uuid)
RETURNS TABLE (
  faction_slug text,
  member_count integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_season_id IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    fsm.faction_slug,
    count(*)::integer AS member_count
  FROM public.faction_season_members fsm
  JOIN public.factions f ON f.slug = fsm.faction_slug AND f.active
  JOIN public.faction_seasons s ON s.id = fsm.season_id AND s.status IN ('active', 'completed')
  WHERE fsm.season_id = p_season_id
  GROUP BY fsm.faction_slug;
END;
$$;

REVOKE ALL ON FUNCTION public.faction_season_member_counts(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.faction_season_member_counts(uuid) TO authenticated, service_role;