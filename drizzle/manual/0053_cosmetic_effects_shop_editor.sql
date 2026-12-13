-- ETERNAL READING — efeitos de perfil e loja — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-cosmetic-shop-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0053_cosmetic_effects_shop.sql
-- SHA256 da migration original: 25c5cff3d537cb7e6d6e495a91352b77e39da30660a602276244d78dcc140afc
-- Requer o histórico de 0000 a 0052. Altera somente cosméticos e preços em Coins.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0053_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0053.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '25c5cff3d537cb7e6d6e495a91352b77e39da30660a602276244d78dcc140afc' AND created_at = 1797166194031) THEN
    RAISE EXCEPTION 'A migration 0053 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 53 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 53 migrations, de 0000 a 0052. Nada foi aplicado.';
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
      ('0052_premium_immortals', 'b252d1a07297efe1035490405c1f7c6cb295af2832f0cb4e80bad8466db69ffa', 1797166194030::bigint)
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0053.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.cosmetics') IS NULL OR to_regclass('public.user_cosmetics') IS NULL
     OR to_regclass('public.coin_wallets') IS NULL OR to_regclass('public.coin_transactions') IS NULL
     OR to_regclass('public.cosmetic_events') IS NULL OR to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'As tabelas existentes da loja estão incompletas. Nada foi aplicado.';
  END IF;
  IF to_regprocedure('public.buy_cosmetic(uuid)') IS NULL
     OR to_regprocedure('public.equip_cosmetic(uuid)') IS NULL
     OR to_regprocedure('public.cosmetic_available(public.cosmetics)') IS NULL
     OR to_regprocedure('public.coins_apply(uuid,integer,text,text,text,uuid,uuid)') IS NULL THEN
    RAISE EXCEPTION 'As funções existentes da loja estão incompletas. Nada foi aplicado.';
  END IF;
  IF to_regprocedure('public.buy_cosmetic_quoted(uuid,integer)') IS NOT NULL
     OR EXISTS (SELECT 1 FROM public.cosmetics WHERE slug IN
       ('profile-effect-aurora','profile-effect-starfall','profile-effect-sakura',
        'profile-effect-embers','profile-effect-prism','profile-effect-eclipse')) THEN
    RAISE EXCEPTION 'Já existem estruturas de cosméticos da 0053 sem o registro esperado. Verifique o estado do banco antes de continuar.';
  END IF;
END
$eternal_0053_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- Cosmetics only: new profile effects and fixed Eternal Coins shop prices.
-- This migration never changes subscription prices, balances or existing ownership.
-- Targets use the catalog verified on 2026-12-13: +35%, rounded up to 50 Coins.
-- Explicit targets make retries safe; higher administrative prices remain intact.
UPDATE public.cosmetics AS c
SET coin_price = GREATEST(c.coin_price, prices.target_price)
FROM (VALUES
  ('frame-aura', 300),
  ('frame-aurora-loja', 300),
  ('aurora-prism-frame', 350),
  ('aura-neon', 450),
  ('frame-neon-pulse', 450),
  ('aura-particulas', 550),
  ('frame-energia', 700),
  ('frame-gelo', 700),
  ('phantom-circuit-frame', 700),
  ('aura-raio', 850),
  ('cotton-kitten-frame', 900),
  ('bg-nebulosa-loja', 950),
  ('frame-chamas', 1100),
  ('midnight-cat-frame', 1100),
  ('celestial-tempest-frame', 1150),
  ('aura-chama', 1250),
  ('frame-runas', 1250),
  ('easter-bunny-frame', 1300),
  ('oni-flame-frame', 1350),
  ('halloween-pumpkin-frame', 1450),
  ('bunny-dreamland-frame', 1600),
  ('frame-galaxia', 1650),
  ('moonlit-garden-frame', 1650),
  ('sakura-spring-frame', 1650),
  ('kitsune-spirit-frame', 1700),
  ('christmas-wonderland-frame', 1800),
  ('halloween-phantom-frame', 1800),
  ('solar-crown-frame', 1800),
  ('christmas-spark-frame', 1900),
  ('aura-sol', 2200),
  ('celestial-dragon-frame', 2200),
  ('frame-sombra', 2200),
  ('crimson-eclipse-frame', 2450),
  ('galaxy-sovereign-frame', 3150),
  ('eternal-phoenix-frame', 3250),
  ('void-secret-frame', 3250)
) AS prices(slug, target_price)
WHERE c.slug = prices.slug
  AND c.active AND c.in_shop AND c.availability = 'shop'
  AND c.coin_price > 0 AND c.coin_price < prices.target_price;

-- These effects use the existing effect slot, inventory and equipment RPC.
-- A purchased effect is permanent, available to every plan, and never random.
-- Do not overwrite later catalog edits if this seed is safely retried.
INSERT INTO public.cosmetics
  (slug, name, description, kind, rarity, preview, animation, required_level,
   required_plan, active, coin_price, availability, sort, in_shop, effect,
   featured, after_event, keep_after_plan)
VALUES
  ('profile-effect-aurora', 'Véu da Aurora',
   'Véus de luz jade e lavanda percorrem o perfil em movimentos suaves.',
   'effect', 'epic', 'linear-gradient(135deg,#497e79,#a9d7ce,#b3a2d6)', 'drift',
   1, 'free', true, 1400, 'shop', 301, true,
   '{"style":"aurora","intensity":1,"speed":0.8,"size":1}'::jsonb, true, 'keep', true),
  ('profile-effect-starfall', 'Chuva Astral',
   'Rastros de estrelas azuladas atravessam um céu pontilhado de luz.',
   'effect', 'epic', 'linear-gradient(135deg,#526d9e,#a7caed,#ddd1f2)', 'drift',
   1, 'free', true, 1600, 'shop', 302, true,
   '{"style":"starfall","intensity":1,"speed":0.85,"size":1}'::jsonb, true, 'keep', true),
  ('profile-effect-sakura', 'Jardim de Sakura',
   'Pétalas de cerejeira e ramos delicados emolduram a sua presença.',
   'effect', 'epic', 'linear-gradient(135deg,#82647e,#edb6c8,#f4d7df)', 'drift',
   1, 'free', true, 1500, 'shop', 303, true,
   '{"style":"sakura","intensity":1,"speed":0.8,"size":1}'::jsonb, true, 'keep', true),
  ('profile-effect-embers', 'Brasas do Monarca',
   'Fagulhas de cobre e ouro sobem lentamente entre arcos de brasa.',
   'effect', 'legendary', 'linear-gradient(135deg,#965f4b,#dca16e,#f0d3a2)', 'drift',
   1, 'free', true, 1900, 'shop', 304, true,
   '{"style":"embers","intensity":1.1,"speed":0.85,"size":1}'::jsonb, true, 'keep', true),
  ('profile-effect-prism', 'Prisma Arcano',
   'Facetas cristalinas refletem tons de lavanda, jade e ouro pálido.',
   'effect', 'legendary', 'linear-gradient(135deg,#b6a1d9,#96cabc,#e5c68f)', 'shimmer',
   1, 'free', true, 2200, 'shop', 305, true,
   '{"style":"prism","intensity":1,"speed":0.75,"size":1}'::jsonb, true, 'keep', true),
  ('profile-effect-eclipse', 'Eclipse Soberano',
   'Uma coroa de luz prateada envolve a sombra de um eclipse violeta.',
   'effect', 'mythic', 'linear-gradient(135deg,#44354f,#9b7db1,#d7c1de)', 'drift',
   1, 'free', true, 2800, 'shop', 306, true,
   '{"style":"eclipse","intensity":1.1,"speed":0.7,"size":1}'::jsonb, true, 'keep', true)
ON CONFLICT (slug) DO NOTHING;

-- The client quotes the price it displayed; the server compares that quote with
-- the locked catalog row. The original purchase function still owns every rule,
-- wallet mutation, inventory write, stock update and purchase/achievement event.
CREATE OR REPLACE FUNCTION public.buy_cosmetic_quoted(p_cosmetic uuid, p_expected_price integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE current_price integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF p_expected_price IS NULL OR p_expected_price < 0 THEN
    RAISE EXCEPTION 'invalid price';
  END IF;

  SELECT coin_price INTO current_price
    FROM public.cosmetics WHERE id = p_cosmetic FOR UPDATE;
  IF NOT FOUND OR current_price IS NULL THEN RAISE EXCEPTION 'not for sale'; END IF;
  IF current_price IS DISTINCT FROM p_expected_price THEN
    RAISE EXCEPTION 'price changed';
  END IF;

  RETURN public.buy_cosmetic(p_cosmetic);
END;
$$;

REVOKE ALL ON FUNCTION public.buy_cosmetic_quoted(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.buy_cosmetic_quoted(uuid, integer) TO authenticated;
-- Old cached clients must refresh instead of charging a newly increased price.
-- This preserves the legacy implementation for the authenticated quote wrapper.
REVOKE ALL ON FUNCTION public.buy_cosmetic(uuid) FROM PUBLIC, anon, authenticated;
-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com todas as alterações acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('25c5cff3d537cb7e6d6e495a91352b77e39da30660a602276244d78dcc140afc', 1797166194031);

COMMIT;

SELECT '0053_cosmetic_effects_shop' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='25c5cff3d537cb7e6d6e495a91352b77e39da30660a602276244d78dcc140afc' AND created_at=1797166194031) AS registrada,
  to_regprocedure('public.buy_cosmetic_quoted(uuid,integer)') IS NOT NULL AS compra_cotada_disponivel,
  (SELECT count(*) FROM public.cosmetics WHERE slug IN
    ('profile-effect-aurora','profile-effect-starfall','profile-effect-sakura',
     'profile-effect-embers','profile-effect-prism','profile-effect-eclipse')) AS efeitos_criados;
