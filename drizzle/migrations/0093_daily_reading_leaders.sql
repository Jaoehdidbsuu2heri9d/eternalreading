-- Public profile fields only. Reuse the validated day and its rpg_world_week index.
CREATE OR REPLACE FUNCTION public.daily_reading_leaders()
RETURNS TABLE(user_id uuid, username text, display_name text, avatar_path text,
              avatar_url text, chapters_read bigint, frame jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  WITH leaders AS MATERIALIZED (
    SELECT r.user_id, count(DISTINCT r.chapter_id) AS chapters_read
      FROM public.chapter_reads r
     WHERE (SELECT auth.uid()) IS NOT NULL
       AND r.read_on = (now() AT TIME ZONE 'America/Sao_Paulo')::date
     GROUP BY r.user_id
     ORDER BY chapters_read DESC, r.user_id
     LIMIT 10
  )
  SELECT p.id, p.username, p.display_name, p.avatar_path, p.avatar_url,
         l.chapters_read, f.frame
    FROM leaders l
    JOIN public.profiles p ON p.id = l.user_id
    LEFT JOIN LATERAL (
      SELECT jsonb_build_object(
        'slug', c.slug, 'preview', c.preview, 'animation', c.animation,
        'frame_category', c.frame_category, 'rarity', c.rarity,
        'effect', c.effect, 'media_path', c.media_path, 'media_type', c.media_type,
        'media_url', c.media_url, 'frame_tuning', u.frame_tuning,
        'stage', public.equipped_frame_stage(u.user_id)
      ) AS frame
      FROM public.user_cosmetics u JOIN public.cosmetics c ON c.id = u.cosmetic_id
      WHERE u.user_id = p.id AND u.equipped AND c.kind = 'frame' AND c.active
      ORDER BY c.id LIMIT 1
    ) f ON true
   ORDER BY l.chapters_read DESC, p.id;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.daily_reading_leaders() FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.daily_reading_leaders() TO authenticated;
