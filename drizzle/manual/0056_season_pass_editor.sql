-- ETERNAL READING — Passe de Temporada — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-pass-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0056_season_pass.sql
-- SHA256 da migration original: c996f86c373e15d4d9b0b2b21702272ef16d55ece9d9e9bf60a73cd8a059bb31
-- Requer o histórico de 0000 a 0055. Inicia duas temporadas consecutivas de 60 dias.
-- Não reajusta preços existentes nem altera saldos, inventários ou assinaturas.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0056_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0056.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = 'c996f86c373e15d4d9b0b2b21702272ef16d55ece9d9e9bf60a73cd8a059bb31' AND created_at = 1797388840000) THEN
    RAISE EXCEPTION 'A migration 0056 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 56 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 56 migrations, de 0000 a 0055. Nada foi aplicado.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
      ('0000_scan_requests', '470e99a66cee4d7e5261402d37faed522e3aba716c2b1525b47b59d9fc88d796', 1791070871198::bigint),
      ('0001_admin_scan_requests', 'b1297e81028289c772c2cd84f845fe7f33ffe2f2646138ec72c7ae44bdaa5c79', 1791072469983::bigint),
      ('0002_community_features', 'ccb577226f0d05e25cea5e099aa500c08cda854d762e08d3752b5f0701753c1b', 1791074018950::bigint),
      ('0003_profile_media', '9a342a51bf06ba92ba26b3b76639afdd2ddd424e4533a531c0c7eb5957af7a58', 1791075218705::bigint),
      ('0004_add_owner_role', '8b1eba850ee336dd198ce8a4a5633b2d003513c2f0aced711b182b3b1430e336', 1791076341197::bigint),
      ('0005_admin_hierarchy', '6c99e8cb7efd74fdc0aeebdceea618fa19f6e0ee7546ad6566d73d9259bf8413', 1791076374977::bigint),
      ('0006_admin_catalog', '626e51f70ab9ffef7d042a038b760fa64090491daa0c5a8f4000660783e9caee', 1791077243576::bigint),
      ('0007_social_system', 'c269cc73ddc8ad0545b7fa8baf35bc0110c34dfd0d1c0084a9c12a65dac43749', 1791135944479::bigint),
      ('0008_cosmetics_v2', '20b67f8bd2d328d5f5975b4a304f95039d156fd88e5223351571638c6f1ce1dc', 1791136503745::bigint),
      ('0009_billing_asaas', '70c9ebc738f5fa8da39d7072cb20f8056eb7a22e5364f53939371f3c345637b7', 1791137907399::bigint),
      ('0010_coins_shop_effects', '8d7c97c3cfda56bc93a377f069a65e8c8f82640e50b162b36a31fc3cbfb094c9', 1791141561960::bigint),
      ('0011_ensure_profile', '420a5a2f235067784358577a44b667671c686f9a184efbbd23639743025a6ece', 1791145709330::bigint),
      ('0012_reader_titles', 'd96757ffa6e988cb5dbb7bf72b00751ca5d4e40eb1d31e53d89ef3637c465983', 1791164318765::bigint),
      ('0013_reading_leaderboard', '9969fdd968988303437310aa5ede1d5f257eaba8ee0ad0be9d0c034d36c1fcf0', 1791164355953::bigint),
      ('0014_achievements_v2', '873cc6b4a6bad2c0b39af2ecf325a9b6cb2c7b45d2eea62decd6e545f3528f4c', 1791332884169::bigint),
      ('0015_achievements_catalog', '244d82701f530815e2a42d48bce734ce5a9091dbfefc18f62098dbf05b19b73e', 1791400738000::bigint),
      ('0016_achievements_completion', '73136782a0ee89005cdacd2806cdb918ae232c27aa05623c8b2e9ee3fa714110', 1791410000000::bigint),
      ('0017_noop_after_achievements_completion', 'd68307416d4b7538321ea573f343edf91c0667689f3f0eb1ca931e76ccd78ce9', 1791425879632::bigint),
      ('0018_donor_hall_sandbox', 'b881b9b16dc475c58cfb5ea9ac18dbb8de3cc9d0e8abdb0f901688102684b031', 1791500000000::bigint),
      ('0019_admin_manual_supporters', 'cab298c31bef9f6542fea37b94af939139c55eb555444f3052f8b69f062346c5', 1791520000000::bigint),
      ('0020_supporter_privilege_hardening', '4c22fcd50e3a04578f622234e0e6a3c689f5f4ff2091c89458ea57f4dc4561bf', 1791530000000::bigint),
      ('0021_frames_v2', '291621342f76fd9623f0a7797e4b8cf8bd052730aca1cdaffa3f05b7950b37fb', 1791480275129::bigint),
      ('0022_noop_after_frames_v2', 'ae5e26159b162721bf62823552474edf6609a55130219e765069db41bca88ee2', 1791507887796::bigint),
      ('0023_frames_shop_expansion', '07aa0c5ac3a2579cf79228b5637c77427ded783c77bd94befc7e1ff775734600', 1791600000000::bigint),
      ('0024_featured_frame_collection', 'f268812a9ec44b6f8f5d2617b70bec35f319ff80d6a6c4f0a9c736d948372e72', 1791700000000::bigint),
      ('0025_lively_thematic_frames', '2f9781deb67b43172418c56f697e0ae77a7612ab4bf398116c977040141dc8fd', 1791702000000::bigint),
      ('0026_premium_animated_frames', '250ba86e43b306e5bd5fa532b32f3124d2899e7c4435902800702322a14835a1', 1791705600000::bigint),
      ('0027_shop_price_rebalance', 'aea0884e8cba9aba20efab99dcfff0fe95593dc0679b3decc140f8ff58ad7a40', 1791709200000::bigint),
      ('0028_me_surpreenda', 'b5b161dc8e87f7c5f0d6edeab1e395c92155dc24a657264b70f7b3bdfabb45f4', 1791712800000::bigint),
      ('0029_site_event_themes', '2db3cbf359fdad98a857aa3c73803cbee3d25a07b8cd9ecd03e80def2091d36c', 1791624000000::bigint),
      ('0030_eternal_feed', '02d34ffb0bd2092321fc8123a7a6cb7ddd2823bf93b9dcde083e7fff5a67f861', 1791792000000::bigint),
      ('0031_dragon_sequence', 'a0655d117b04f0fe2349a98ef54a28bdd0110b7f14f0df296b7b01a372c55abb', 1791800000000::bigint),
      ('0032_eternal_factions', 'd205de90697002b4ff0409ad061555d2a279fd412bf8c5ea92ab2401f597d1a7', 1791886400000::bigint),
      ('0033_faction_war_missions', '4e5cc000f68501e8566f3e41a13734a5099f0cbc6ea45695ef5061081610e854', 1791972800000::bigint),
      ('0034_faction_season_cosmetics', '22aaab322eb36e8c3cdccbe431fcf387fafecc432a514d2cc59ba09ed26c485a', 1792059200000::bigint),
      ('0035_beta_launch_protections', 'f31bc3a93adeb368c0452f8aeb22ce9cad116bc1068dfbe23b6fa479b0483bb5', 1792145600000::bigint),
      ('0036_profile_public_stats', '9db3ed8024de8bf1213130fc658a725b6b8ca3627c170b81b97e9500ee593438', 1792232000000::bigint),
      ('0037_tighten_community_select_rls', '2cf432b67b031ecfc0f59212eb8099d98cbafbe73781de5802694317418fea9b', 1796484669199::bigint),
      ('0038_reader_aura_titles', 'cabba43d924ed38b006005b57df1fc27dc6d384a9c0f99a5dd3f0c13642d1033', 1796492400000::bigint),
      ('0039_restrict_event_theme_public_reads', '9d1b0dbba721417f41f41c2cccbdffdaa4795addb3012fe4ac824577b9e773c6', 1796921339930::bigint),
      ('0040_faction_gamification', 'e43559c098f1c3511223baa6b002ba5595cef53a0f0016180eb3fce4efa96b44', 1796922000000::bigint),
      ('0041_event_theme_global_identity', 'd681262c49e6d3096e6cbab21213199db4d164b2a8b28dada721d10f740a524b', 1796924929980::bigint),
      ('0042_update_manga_read_counts', 'fb1e57300b98b628ba312068961afad7db7803eae1340594116ef75b4bf95a57', 1796928094936::bigint),
      ('0043_loot_crates', '619f9b0dd516ff4fb86127facaad0816f28a2712af6b6929e65bf12a3a87566c', 1796931000000::bigint),
      ('0044_confirm_loot_crates', '17db4fd369edb9244b9f91d9aeed145c3d04ad8ba6e95d06247f07a63527d11a', 1796931121555::bigint),
      ('0045_harden_loot_events_and_profiles', '61d849b8cd653117bc2fded30365e28f707389b5edc632e680500d5d0a0d6a28', 1796931172496::bigint),
      ('0046_production_subscription_safety', '19a9cf64d80a625117ef4eadf415dfa61d68efa57705febe6d67c7b17b0d45e0', 1797097017489::bigint),
      ('0047_reading_leaderboard_validated_reads', '7cab5a92a8d67cd02667811ffb3182fa03a4a7034772dbcb32cb4cc07a0cfd09', 1797097017490::bigint),
      ('0048_eternal_library', 'ebe86e8e248d52d947662b4d11b47419ed60a72e6f1f7e1e27d3e499c1b1b06e', 1797097017491::bigint),
      ('0049_eternal_radar', '4b313dc85f9d3b13a0a2ebea79b8d3c98a7cb52497de1490de6121d0eeb48f0c', 1797097017492::bigint),
      ('0050_restrict_faction_season_reads', '17433c262af66cacfbaf4f18adc32d29844f546ae5bd068410ec1aac07ee9b29', 1797166194028::bigint),
      ('0051_subscription_contract_prices', '9f43d80c7a44650c428a510602ad51fae17db141fb460f02b9695c938260aac7', 1797166194029::bigint),
      ('0052_premium_immortals', 'b252d1a07297efe1035490405c1f7c6cb295af2832f0cb4e80bad8466db69ffa', 1797166194030::bigint),
      ('0053_cosmetic_effects_shop', '25c5cff3d537cb7e6d6e495a91352b77e39da30660a602276244d78dcc140afc', 1797166194031::bigint),
      ('0054_profile_anime_effects', '180aae89d1d73b4676264e66dd4097f3ba56c96e05326b9d7b02405a1337dc03', 1797166194032::bigint),
      ('0055_eternal_awards', 'a48c87099fb44f8e2cba219ebe496f0de608f39d5227ee5d610a5681f9021a50', 1797176400000::bigint)
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0056.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.chapter_reads') IS NULL OR to_regclass('public.user_cosmetics') IS NULL
     OR to_regprocedure('public.equip_cosmetic(uuid)') IS NULL THEN
    RAISE EXCEPTION 'Catálogo ou funções de acesso ausentes. Nada foi aplicado.';
  END IF;
END
$eternal_0056_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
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
-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com as tabelas e funções acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('c996f86c373e15d4d9b0b2b21702272ef16d55ece9d9e9bf60a73cd8a059bb31', 1797388840000);

COMMIT;

SELECT '0056_season_pass' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='c996f86c373e15d4d9b0b2b21702272ef16d55ece9d9e9bf60a73cd8a059bb31' AND created_at=1797388840000) AS registrada,
  to_regprocedure('public.get_season_pass()') IS NOT NULL AS passe,
  to_regprocedure('public.claim_season_reward(integer,uuid)') IS NOT NULL AS resgates;
