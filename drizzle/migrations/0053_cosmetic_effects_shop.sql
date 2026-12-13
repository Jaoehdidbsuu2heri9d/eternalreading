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
