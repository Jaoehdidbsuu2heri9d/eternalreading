-- Free reading pass. The validated, unique (user_id, chapter_id) ledger is the
-- only source of progress. Inventory ownership is the permanent receipt.
CREATE SCHEMA pass_private;
--> statement-breakpoint
REVOKE ALL ON SCHEMA pass_private FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT USAGE ON SCHEMA pass_private TO authenticated;
--> statement-breakpoint
CREATE TABLE pass_private.seasons (
  season integer PRIMARY KEY CHECK (season > 0),
  title text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  CHECK (starts_at < ends_at),
  EXCLUDE USING gist (tstzrange(starts_at, ends_at, '[)') WITH &&)
);
--> statement-breakpoint
CREATE TABLE pass_private.rewards (
  season integer REFERENCES pass_private.seasons(season),
  chapters integer CHECK (chapters > 0),
  cosmetic_id uuid NOT NULL UNIQUE REFERENCES public.cosmetics(id) ON DELETE RESTRICT,
  PRIMARY KEY (season, chapters)
);
--> statement-breakpoint
ALTER TABLE pass_private.seasons ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE pass_private.rewards ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON pass_private.seasons, pass_private.rewards FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE INDEX chapter_reads_user_time_idx ON public.chapter_reads (user_id, read_at);
--> statement-breakpoint
-- Both windows share an exact boundary, relative to installation.
INSERT INTO pass_private.seasons (season, title, starts_at, ends_at) VALUES
  (1, 'Eclipse de Safira', now(), now() + interval '60 days'),
  (2, 'Aurora de Jade', now() + interval '60 days', now() + interval '120 days');
--> statement-breakpoint
-- One catalog entry per milestone, never priced or added to the shop or crate pool.
WITH prizes(season, chapters, slug, name, kind, rarity, preview, animation, style) AS (VALUES
  (1, 1, 'p1-luar', 'Luar de Safira', 'banner', 'rare',
   'radial-gradient(circle at 72% 44%,#e8fcff 0 6%,#82ccff 6.5%,transparent 15%),linear-gradient(160deg,#080f36 20%,#275aab 57%,#84b7fd 68%,#172046 69%)', 'shimmer', NULL),
  (1, 3, 'p1-polar', 'Pulso Polar', 'border', 'rare',
   'linear-gradient(120deg,#2469db,#56ddfa,#eafaff)', 'pulse', 'ice'),
  (1, 6, 'p1-nebulosa', 'Névoa de Órion', 'background', 'epic',
   'radial-gradient(ellipse at 20% 90%,#8355f0,transparent 55%),radial-gradient(ellipse at 85% 5%,#3faff0,transparent 56%),linear-gradient(145deg,#090e27,#23184d)', 'drift', NULL),
  (1, 10, 'p1-cristal', 'Círculo de Cristal', 'frame', 'epic',
   'linear-gradient(140deg,#26398b,#75dbff,#ffffff)', 'glow', 'orbit'),
  (1, 15, 'p1-estrelas', 'Rastro de Cometa', 'effect', 'epic',
   'linear-gradient(125deg,#4a70d8,#67defc,#f2f9ff)', 'drift', 'starfall'),
  (1, 22, 'p1-zenite', 'Zênite Violeta', 'banner', 'legendary',
   'radial-gradient(circle at 50% 110%,#090923 26%,#dbb4ff 27%,#905afd 29%,transparent 45%),linear-gradient(110deg,#0c1840,#541693,#0c1840)', 'glow', NULL),
  (1, 30, 'p1-vortice', 'Vórtice Astral', 'border', 'legendary',
   'linear-gradient(115deg,#5631ae,#a58bff,#6df3ff)', 'spin', 'galaxy'),
  (1, 40, 'p1-moonlit-garden', 'Jardim da Lua', 'frame', 'legendary',
   'linear-gradient(135deg,#512396,#cf92fc,#ffdfb7)', 'drift', 'magic'),
  (1, 50, 'p1-penumbra', 'Sol Oculto', 'effect', 'mythic',
   'linear-gradient(115deg,#2f3ca6,#c099fc,#ffe9a6)', 'glow', 'eclipse'),
  (1, 60, 'p1-coroa', 'Coroa do Eclipse', 'frame', 'secret',
   'linear-gradient(130deg,#274abb,#ffcf76,#fff3d1)', 'shimmer', 'lightning'),
  (2, 1, 'p2-rio', 'Rio de Jade', 'background', 'rare',
   'radial-gradient(ellipse at 10% 95%,#209e93,transparent 55%),linear-gradient(145deg,#092f33,#102743 50%,#007c60)', 'drift', NULL),
  (2, 3, 'p2-faisca', 'Faísca Verde', 'border', 'rare',
   'linear-gradient(120deg,#0c7759,#33f7ae,#e1ff80)', 'glow', 'electric'),
  (2, 6, 'p2-seda', 'Cortina de Seda', 'banner', 'epic',
   'repeating-linear-gradient(115deg,#06212f 0%,#087474 16%,#8af9bc 19%,#113958 25%)', 'drift', NULL),
  (2, 10, 'p2-flores', 'Flor de Jade', 'frame', 'epic',
   'linear-gradient(135deg,#095260,#71e6b1,#f1ffce)', 'pulse', 'aura'),
  (2, 15, 'p2-boreal', 'Véu Boreal', 'effect', 'epic',
   'linear-gradient(135deg,#18b58d,#a8fff4,#bdccff)', 'drift', 'aurora'),
  (2, 22, 'p2-horizonte', 'Horizonte de Âmbar', 'banner', 'legendary',
   'radial-gradient(circle at 30% 65%,#fff3ac 0 9%,transparent 10%),linear-gradient(170deg,#084845,#eb9854 57%,#084237 58%,#071e26)', 'shimmer', NULL),
  (2, 30, 'p2-solar', 'Chama de Âmbar', 'border', 'legendary',
   'linear-gradient(135deg,#af3d25,#ff9747,#ffe69e)', 'pulse', 'fire'),
  (2, 40, 'p2-sakura-spring', 'Jardim da Alvorada', 'frame', 'legendary',
   'linear-gradient(115deg,#30675f,#f6adaf,#fff1cf)', 'drift', 'orbit'),
  (2, 50, 'p2-guardiao', 'Guardião da Aurora', 'effect', 'mythic',
   'linear-gradient(135deg,#137045,#69f9a6,#ffdf9e)', 'glow', 'dragon'),
  (2, 60, 'p2-eternal-phoenix', 'Fênix de Jade', 'frame', 'secret',
   'linear-gradient(135deg,#066453,#64ffc8,#ffcf76)', 'shimmer', 'magic')
), added AS (
  INSERT INTO public.cosmetics
    (slug, name, description, kind, rarity, preview, animation, required_level, required_plan,
     active, in_shop, availability, sort, effect, after_event, keep_after_plan, frame_category)
  SELECT p.slug, p.name, 'Exclusivo do passe ' || s.title || '. Permanece na sua coleção após a temporada.',
         p.kind, p.rarity, p.preview, p.animation, 1, 'free', true, false, 'event', 400 + 100*p.season + p.chapters,
         CASE WHEN p.style IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('style', p.style, 'intensity', 0.9, 'speed', 1, 'size', 1) END,
         'keep', true, CASE WHEN p.kind = 'frame' THEN 'eventos' END
    FROM prizes p JOIN pass_private.seasons s USING (season)
  RETURNING id, slug
)
INSERT INTO pass_private.rewards (season, chapters, cosmetic_id)
SELECT p.season, p.chapters, a.id FROM prizes p JOIN added a USING (slug);
--> statement-breakpoint
-- Internal only. Both reading and claiming use the same server time and eligibility.
CREATE FUNCTION pass_private.progress()
RETURNS TABLE(season integer, title text, ends_at timestamptz, reads integer)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT s.season, s.title, s.ends_at, (
    SELECT count(*)::integer FROM public.chapter_reads cr
    WHERE cr.user_id = (SELECT auth.uid())
      AND cr.read_at >= s.starts_at AND cr.read_at <= statement_timestamp()
  )
  FROM pass_private.seasons s
  WHERE s.starts_at <= statement_timestamp() AND statement_timestamp() < s.ends_at;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION pass_private.progress() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE FUNCTION pass_private.snapshot() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  RETURN (
    SELECT jsonb_build_object(
      'season', p.season, 'title', p.title, 'endsAt', p.ends_at, 'reads', p.reads,
      'rewards', (
        SELECT jsonb_agg(jsonb_build_object(
          'id', c.id, 'slug', c.slug, 'name', c.name, 'kind', c.kind, 'rarity', c.rarity,
          'preview', c.preview, 'animation', c.animation, 'effect', c.effect,
          'chapters', r.chapters, 'claimed', u.cosmetic_id IS NOT NULL, 'equipped', coalesce(u.equipped, false)
        ) ORDER BY r.chapters)
        FROM pass_private.rewards r JOIN public.cosmetics c ON c.id = r.cosmetic_id
        LEFT JOIN public.user_cosmetics u ON u.user_id = uid AND u.cosmetic_id = c.id
        WHERE r.season = p.season AND c.active AND c.availability = 'event' AND NOT c.in_shop
      )
    ) FROM pass_private.progress() p
  );
END $$;
--> statement-breakpoint
-- NULL reward = claim all eligible milestones. No client-provided score or user.
CREATE FUNCTION pass_private.claim(p_season integer, p_reward uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid(); progress record; granted integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  SELECT * INTO progress FROM pass_private.progress();
  IF NOT FOUND OR p_season IS DISTINCT FROM progress.season THEN RAISE EXCEPTION 'season_closed'; END IF;

  INSERT INTO public.user_cosmetics (user_id, cosmetic_id, source, equipped)
    SELECT uid, r.cosmetic_id, 'season_pass', false
    FROM pass_private.rewards r JOIN public.cosmetics c ON c.id = r.cosmetic_id
    WHERE r.season = progress.season AND r.chapters <= progress.reads
      AND c.active AND c.availability = 'event' AND NOT c.in_shop
      AND (p_reward IS NULL OR r.cosmetic_id = p_reward)
    ORDER BY r.chapters
    ON CONFLICT (user_id, cosmetic_id) DO NOTHING;
  GET DIAGNOSTICS granted = ROW_COUNT;
  RETURN granted;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION pass_private.snapshot(), pass_private.claim(integer, uuid) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION pass_private.snapshot(), pass_private.claim(integer, uuid) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.get_season_pass() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT pass_private.snapshot();
$$;
--> statement-breakpoint
CREATE FUNCTION public.claim_season_reward(p_season integer, p_reward uuid) RETURNS integer
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
  SELECT pass_private.claim(p_season, p_reward);
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.get_season_pass(), public.claim_season_reward(integer, uuid) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.get_season_pass(), public.claim_season_reward(integer, uuid) TO authenticated;
