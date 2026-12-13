-- ETERNAL READING — Salão dos Imortais — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-premium-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0052_premium_immortals.sql
-- SHA256 da migration original: b252d1a07297efe1035490405c1f7c6cb295af2832f0cb4e80bad8466db69ffa
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0052_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0052.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = 'b252d1a07297efe1035490405c1f7c6cb295af2832f0cb4e80bad8466db69ffa' AND created_at = 1797166194030) THEN
    RAISE EXCEPTION 'A migration 0052 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 52 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 52 migrations, de 0000 a 0051. Nada foi aplicado.';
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
      ('0051_subscription_contract_prices', '9f43d80c7a44650c428a510602ad51fae17db141fb460f02b9695c938260aac7', 1797166194029::bigint)
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0052.', expected.tag;
    END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relname IN ('premium_settings','premium_benefit_versions','premium_catalog','premium_cycles','premium_cosmetic_claims','premium_preferences','premium_presets','premium_loyalty')) THEN
    RAISE EXCEPTION 'Já existem estruturas premium sem o registro esperado. É necessário verificar o estado do banco antes de continuar.';
  END IF;
END
$eternal_0052_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- Salão dos Imortais. Billing, contract prices and the existing activation bonus are unchanged.
-- Monetary rewards are claimed explicitly from verified production invoice cycles.
CREATE TABLE public.premium_settings (
  id smallint PRIMARY KEY CHECK (id = 1),
  enabled boolean NOT NULL DEFAULT true,
  eternal_coins integer NOT NULL DEFAULT 500 CHECK (eternal_coins BETWEEN 0 AND 100000),
  eternal_choices integer NOT NULL DEFAULT 1 CHECK (eternal_choices BETWEEN 0 AND 10),
  sunshine_coins integer NOT NULL DEFAULT 1000 CHECK (sunshine_coins BETWEEN 0 AND 100000),
  sunshine_choices integer NOT NULL DEFAULT 3 CHECK (sunshine_choices BETWEEN 0 AND 10),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.premium_settings(id) VALUES (1);
-- Preserve the benefits promised at verification time, including payments whose
-- owner has not opened the hub yet. Existing cycles are immutable snapshots.
CREATE TABLE public.premium_benefit_versions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  effective_at timestamptz NOT NULL,
  eternal_coins integer NOT NULL CHECK (eternal_coins BETWEEN 0 AND 100000),
  eternal_choices integer NOT NULL CHECK (eternal_choices BETWEEN 0 AND 10),
  sunshine_coins integer NOT NULL CHECK (sunshine_coins BETWEEN 0 AND 100000),
  sunshine_choices integer NOT NULL CHECK (sunshine_choices BETWEEN 0 AND 10)
);
INSERT INTO public.premium_benefit_versions(effective_at,eternal_coins,eternal_choices,sunshine_coins,sunshine_choices)
  VALUES('-infinity',500,1,1000,3);
ALTER TABLE public.premium_benefit_versions ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.premium_benefit_versions TO service_role;
GRANT USAGE,SELECT ON SEQUENCE public.premium_benefit_versions_id_seq TO service_role;

ALTER TABLE public.premium_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.premium_settings TO authenticated;
CREATE POLICY premium_settings_read ON public.premium_settings FOR SELECT TO authenticated USING (true);

CREATE TABLE public.premium_catalog (
  cosmetic_id uuid PRIMARY KEY REFERENCES public.cosmetics(id) ON DELETE CASCADE,
  required_plan public.plan_tier NOT NULL CHECK (required_plan IN ('eternal','eternal_sunshine')),
  active boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 0
);
ALTER TABLE public.premium_catalog ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.premium_catalog TO authenticated;
CREATE POLICY premium_catalog_read ON public.premium_catalog FOR SELECT TO authenticated
  USING (active OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE public.premium_cycles (
  id uuid PRIMARY KEY REFERENCES public.payments(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_id uuid NOT NULL REFERENCES public.subscriptions(id) ON DELETE RESTRICT,
  cycle_month date NOT NULL,
  plan public.plan_tier NOT NULL CHECK (plan IN ('eternal','eternal_sunshine')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
  coins integer NOT NULL CHECK (coins BETWEEN 0 AND 100000),
  choices integer NOT NULL CHECK (choices BETWEEN 0 AND 10),
  activation_credit integer NOT NULL DEFAULT 0 CHECK (activation_credit >= 0),
  activation_credit_ref text UNIQUE,
  coins_claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, cycle_month)
);
CREATE INDEX premium_cycles_user_end ON public.premium_cycles(user_id, ends_at DESC);
CREATE TABLE public.premium_cosmetic_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id uuid NOT NULL REFERENCES public.premium_cycles(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cosmetic_id uuid NOT NULL REFERENCES public.cosmetics(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cycle_id, cosmetic_id)
);
CREATE INDEX premium_claims_user ON public.premium_cosmetic_claims(user_id, created_at DESC);
CREATE TABLE public.premium_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme_id text CHECK (theme_id IN ('royal','sunshine','abyss','aurora','eclipse','celestial')),
  skin_id text CHECK (skin_id IN ('celestial','eclipse','royal','sunshine','arcana')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.premium_presets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 40),
  cosmetic_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (cardinality(cosmetic_ids) <= 8)
);
CREATE INDEX premium_presets_user ON public.premium_presets(user_id, created_at);
CREATE TABLE public.premium_loyalty (
  months integer PRIMARY KEY CHECK (months IN (1,3,6,12)),
  title text NOT NULL,
  cosmetic_id uuid NOT NULL UNIQUE REFERENCES public.cosmetics(id) ON DELETE RESTRICT
);
ALTER TABLE public.premium_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.premium_cosmetic_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.premium_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.premium_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.premium_loyalty ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.premium_cycles, public.premium_cosmetic_claims, public.premium_preferences, public.premium_presets, public.premium_loyalty TO authenticated;
CREATE POLICY premium_cycles_own ON public.premium_cycles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY premium_claims_own ON public.premium_cosmetic_claims FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY premium_preferences_own ON public.premium_preferences FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY premium_presets_own ON public.premium_presets FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY premium_loyalty_read ON public.premium_loyalty FOR SELECT TO authenticated USING (true);
GRANT ALL ON public.premium_settings, public.premium_catalog, public.premium_cycles, public.premium_cosmetic_claims, public.premium_preferences, public.premium_presets, public.premium_loyalty TO service_role;

CREATE INDEX premium_verified_payment_lookup ON public.payment_events ((payload->>'id'))
  WHERE provider = 'asaas' AND event_type = 'VERIFIED_PAYMENT' AND processed AND error IS NULL;

-- New collectibles use existing ownership/equip flows. Keeping them after expiry
-- does not expose them to non-owners because availability is exclusive, not subscription.
INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,availability,required_plan,keep_after_plan,effect,sort)
VALUES
 ('imortal-coroa-violeta','Coroa violeta','Uma coroa de energia para quem escreve a própria lenda.','border','epic','linear-gradient(135deg,#7c3aed,#c4b5fd)','pulse','exclusive','free',true,'{"style":"magic","intensity":0.7,"speed":1,"size":1}',810),
 ('imortal-guardiao-azul','Guardião azul','Um círculo de gelo que guarda cada capítulo.','border','epic','linear-gradient(135deg,#0369a1,#67e8f9)','glow','exclusive','free',true,'{"style":"ice","intensity":0.7,"speed":1,"size":1}',811),
 ('imortal-chama-arcana','Chama arcana','Uma chama que acompanha sua jornada.','border','epic','linear-gradient(135deg,#be123c,#fb923c)','pulse','exclusive','free',true,'{"style":"fire","intensity":0.6,"speed":1,"size":1}',812),
 ('imortal-eclipse-real','Eclipse real','A elegância silenciosa de um eclipse.','background','epic','linear-gradient(145deg,#0f172a,#312e81,#581c87)','none','exclusive','free',true,'{}',813),
 ('imortal-jardim-lunar','Jardim lunar','Um jardim sob a luz da lua.','background','epic','linear-gradient(135deg,#052e2b,#115e59,#0c4a6e)','none','exclusive','free',true,'{}',814),
 ('imortal-biblioteca-arcana','Biblioteca arcana','Um refúgio para suas histórias favoritas.','banner','epic','linear-gradient(110deg,#1e1b4b,#6d28d9,#4c1d95)','shimmer','exclusive','free',true,'{}',815),
 ('imortal-titulo-andarilho','Andarilho do infinito','Um título para explorar histórias sem fim.','title','epic','#c4b5fd','none','exclusive','free',true,'{}',816),
 ('imortal-titulo-guardiao','Guardião das páginas','Seu nome acompanha cada história que você guarda.','title','epic','#67e8f9','none','exclusive','free',true,'{}',817),
 ('imortal-solaris','Solaris','A coroa dourada do Salão dos Imortais.','border','legendary','linear-gradient(135deg,#92400e,#fcd34d)','glow','exclusive','free',true,'{"style":"orbit","intensity":0.7,"speed":1,"size":1}',818),
 ('imortal-ceu-estrelado','Céu estrelado','Órbitas de luz para o seu avatar.','border','legendary','linear-gradient(135deg,#1e3a8a,#a5b4fc,#f0abfc)','pulse','exclusive','free',true,'{"style":"galaxy","intensity":0.65,"speed":1,"size":1}',819),
 ('imortal-aurora-soberana','Aurora soberana','Uma aurora que envolve seu perfil.','background','legendary','linear-gradient(145deg,#083344,#164e63,#581c87)','none','exclusive','free',true,'{}',820),
 ('imortal-trono-do-sol','Trono do sol','Um horizonte dourado para suas conquistas.','banner','legendary','linear-gradient(115deg,#451a03,#92400e,#fbbf24)','shimmer','exclusive','free',true,'{}',821),
 ('imortal-titulo-monarca','Monarca das histórias','Um título digno das suas maiores jornadas.','title','legendary','#fcd34d','glow','exclusive','free',true,'{}',822),
 ('imortal-titulo-celestial','Soberano celestial','Um nome marcado entre as estrelas.','title','legendary','#f0abfc','none','exclusive','free',true,'{}',823),
 ('imortal-chama-eclipse','Chama do eclipse','Sombras e luz dividem a mesma coroa.','border','legendary','linear-gradient(135deg,#4c1d95,#f43f5e)','pulse','exclusive','free',true,'{"style":"dark","intensity":0.7,"speed":1,"size":1}',824),
 ('imortal-palacio-celestial','Palácio celestial','Uma paisagem entre o céu e o infinito.','banner','legendary','linear-gradient(115deg,#172554,#6d28d9,#f0abfc)','shimmer','exclusive','free',true,'{}',825),
 ('imortal-lealdade-1','Desperto','Lembrança permanente de 1 mês de apoio confirmado.','badge','rare','#a5b4fc','none','exclusive','free',true,'{}',830),
 ('imortal-lealdade-3','Ascendente','Lembrança permanente de 3 meses de apoio confirmado.','badge','epic','#c4b5fd','none','exclusive','free',true,'{}',831),
 ('imortal-lealdade-6','Soberano','Lembrança permanente de 6 meses de apoio confirmado.','badge','legendary','#fcd34d','none','exclusive','free',true,'{}',832),
 ('imortal-lealdade-12','Monarca Eterno','Lembrança permanente de 12 meses de apoio confirmado.','badge','mythic','#f0abfc','none','exclusive','free',true,'{}',833)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.premium_catalog(cosmetic_id,required_plan,sort)
  SELECT id, CASE WHEN sort < 818 THEN 'eternal'::public.plan_tier ELSE 'eternal_sunshine'::public.plan_tier END, sort
  FROM public.cosmetics WHERE slug LIKE 'imortal-%' AND sort BETWEEN 810 AND 825;
INSERT INTO public.premium_loyalty(months,title,cosmetic_id)
  SELECT l.months,l.title,c.id FROM (VALUES (1,'Desperto'),(3,'Ascendente'),(6,'Soberano'),(12,'Monarca Eterno')) l(months,title)
  JOIN public.cosmetics c ON c.slug = 'imortal-lealdade-' || l.months::text;

-- Internal proof predicate. It requires the payment actually fetched by the trusted
-- production verifier, matching the immutable contract and its verified event.
CREATE FUNCTION public.premium_verified_payments(p_user uuid)
RETURNS TABLE(payment_id uuid,subscription_id uuid,plan public.plan_tier,due_date date,paid_at timestamptz,starts_at timestamptz,ends_at timestamptz,verified_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.id,s.id,s.plan,p.due_date,p.paid_at,
    (p.due_date::timestamp AT TIME ZONE 'America/Sao_Paulo'),
    ((p.due_date + interval '1 month')::timestamp AT TIME ZONE 'America/Sao_Paulo'),proof.verified_at
  FROM public.payments p JOIN public.subscriptions s ON s.id = p.subscription_id AND s.user_id = p.user_id
  CROSS JOIN LATERAL (SELECT min(e.created_at) AS verified_at FROM public.payment_events e
      WHERE e.provider = 'asaas' AND e.event_type = 'VERIFIED_PAYMENT' AND e.processed AND e.error IS NULL
        AND e.payload->>'id' = p.external_id AND e.payload->>'status' IN ('RECEIVED','CONFIRMED')
        AND e.payload->>'subscription' = s.external_id AND e.payload->>'customer' = s.external_customer_id
        AND e.payload->>'dueDate' = p.due_date::text) proof
  WHERE p.user_id = p_user AND p.provider = 'asaas' AND s.provider = 'asaas'
    AND s.plan IN ('eternal','eternal_sunshine') AND p.status IN ('RECEIVED','CONFIRMED')
    AND p.amount_cents = s.contract_price_cents AND p.amount_cents > 0 AND p.paid_at IS NOT NULL AND p.due_date IS NOT NULL
    AND proof.verified_at IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.premium_verified_payments(uuid) FROM PUBLIC,anon,authenticated;

-- An active staff-granted plan retains visual benefits. Sandbox is never a paid
-- membership proof and never enters loyalty/monthly rewards.
CREATE FUNCTION public.premium_access_for(p_user uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT COALESCE((SELECT jsonb_build_object('plan',s.plan,
    'validUntil',CASE WHEN s.provider='manual' THEN LEAST(s.current_period_end,s.ends_at) ELSE LEAST(s.current_period_end,s.ends_at,proof.verified_until) END,
    'subscription',jsonb_build_object('id',s.id,'provider',s.provider,'status',s.status,'currentPeriodEnd',LEAST(s.current_period_end,s.ends_at),'renewalCanceled',s.cancel_at_period_end))
    FROM public.subscriptions s
    LEFT JOIN LATERAL (SELECT max(v.ends_at) AS verified_until FROM public.premium_verified_payments(p_user) v
      WHERE v.subscription_id=s.id AND v.starts_at<=now() AND v.ends_at>now()) proof ON s.provider='asaas'
    WHERE s.user_id = p_user AND s.plan IN ('eternal','eternal_sunshine')
      AND (SELECT enabled FROM public.premium_settings WHERE id = 1)
      AND (s.ends_at IS NULL OR s.ends_at>now())
      AND ((s.provider = 'manual' AND s.status IN ('active','trialing')
        AND (s.current_period_end IS NULL OR s.current_period_end > now()))
        OR (s.provider = 'asaas' AND s.status IN ('active','canceled','past_due') AND s.current_period_end > now() AND proof.verified_until>now()))
    ORDER BY CASE s.plan WHEN 'eternal_sunshine' THEN 2 ELSE 1 END DESC, s.created_at DESC LIMIT 1),
    jsonb_build_object('plan','free','validUntil',NULL,'subscription',NULL))
$$;
REVOKE ALL ON FUNCTION public.premium_access_for(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.premium_access()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  RETURN public.premium_access_for(auth.uid());
END $$;
REVOKE ALL ON FUNCTION public.premium_access() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_access() TO authenticated;

CREATE FUNCTION public.premium_availability()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object('available',enabled,'allowances',jsonb_build_object(
    'eternal',jsonb_build_object('coins',eternal_coins,'choices',eternal_choices,'presets',3),
    'eternal_sunshine',jsonb_build_object('coins',sunshine_coins,'choices',sunshine_choices,'presets',10)))
  FROM public.premium_settings WHERE id = 1
$$;
REVOKE ALL ON FUNCTION public.premium_availability() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_availability() TO authenticated;

-- Lightweight, read-only shell appearance; full hub bookkeeping happens only
-- when the member visits the Salão, not on every reading/navigation request.
CREATE FUNCTION public.premium_appearance()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid:=auth.uid(); access jsonb; theme text; skin text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  access:=public.premium_access_for(uid);
  SELECT p.theme_id,p.skin_id INTO theme,skin FROM public.premium_preferences p WHERE p.user_id=uid;
  IF access->>'plan'='free' THEN theme:=NULL;skin:=NULL;
  ELSIF access->>'plan'='eternal' THEN
    IF theme NOT IN ('royal','abyss','aurora') THEN theme:=NULL; END IF;
    IF skin NOT IN ('celestial','royal') THEN skin:=NULL; END IF;
  END IF;
  RETURN jsonb_build_object('available',(SELECT enabled FROM public.premium_settings WHERE id=1),
    'plan',access->>'plan','validUntil',access->'validUntil','preferences',jsonb_build_object('themeId',theme,'skinId',skin));
END $$;
REVOKE ALL ON FUNCTION public.premium_appearance() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_appearance() TO authenticated;

-- Serialize on the account row, shared by all premium claims and preset writes.
-- Only bookkeeping/loyalty changes here; actual Coins require the claim RPC.
CREATE FUNCTION public.premium_sync_user(p_user uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE cfg public.premium_settings; version public.premium_benefit_versions; r record; credit integer; credit_ref text; credited_at timestamptz; budget integer; months_count integer;
BEGIN
  PERFORM 1 FROM public.profiles WHERE id = p_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Perfil não encontrado.'; END IF;
  SELECT * INTO cfg FROM public.premium_settings WHERE id = 1;
  IF NOT cfg.enabled THEN RETURN; END IF;
  FOR r IN SELECT DISTINCT ON (date_trunc('month',v.due_date::timestamp)) v.*
    FROM public.premium_verified_payments(p_user) v
    ORDER BY date_trunc('month',v.due_date::timestamp),v.verified_at,v.payment_id
  LOOP
    SELECT * INTO version FROM public.premium_benefit_versions WHERE effective_at<=r.verified_at ORDER BY effective_at DESC,id DESC LIMIT 1;
    budget := CASE r.plan WHEN 'eternal' THEN version.eternal_coins ELSE version.sunshine_coins END;
    credit := 0; credit_ref := NULL; credited_at := NULL;
    -- The old one-time bonus belongs only to the earliest verified invoice of
    -- this subscription. It can never offset or mint Coins on later renewals.
    IF NOT EXISTS (SELECT 1 FROM public.premium_verified_payments(p_user) v
      WHERE v.subscription_id = r.subscription_id AND (v.due_date,v.verified_at,v.payment_id) < (r.due_date,r.verified_at,r.payment_id))
      AND NOT EXISTS(SELECT 1 FROM public.premium_cycles c WHERE c.activation_credit_ref='sub:'||r.subscription_id::text) THEN
      SELECT LEAST(t.amount,budget),t.created_at,t.ref INTO credit,credited_at,credit_ref FROM public.coin_transactions t
        WHERE t.user_id = p_user AND t.ref = 'sub:' || r.subscription_id::text AND t.amount > 0;
    END IF;
    INSERT INTO public.premium_cycles(id,user_id,subscription_id,cycle_month,plan,starts_at,ends_at,coins,choices,activation_credit,activation_credit_ref,coins_claimed_at)
      VALUES(r.payment_id,p_user,r.subscription_id,date_trunc('month',r.due_date::timestamp)::date,r.plan,r.starts_at,r.ends_at,budget,
        CASE r.plan WHEN 'eternal' THEN version.eternal_choices ELSE version.sunshine_choices END,COALESCE(credit,0),credit_ref,
        CASE WHEN COALESCE(credit,0) >= budget THEN COALESCE(credited_at,now()) ELSE NULL END)
      ON CONFLICT (user_id,cycle_month) DO NOTHING;
  END LOOP;
  SELECT count(DISTINCT date_trunc('month',v.due_date::timestamp)) INTO months_count
    FROM public.premium_verified_payments(p_user) v WHERE v.starts_at <= now();
  INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
    SELECT p_user,l.cosmetic_id,false,'premium_loyalty' FROM public.premium_loyalty l WHERE l.months <= months_count
    ON CONFLICT (user_id,cosmetic_id) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.premium_sync_user(uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.premium_cycle_available(p_cycle public.premium_cycles)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT (SELECT enabled FROM public.premium_settings WHERE id = 1)
    AND p_cycle.starts_at <= now() AND p_cycle.ends_at > now()
    AND EXISTS (SELECT 1 FROM public.premium_verified_payments(p_cycle.user_id) v
      JOIN public.subscriptions s ON s.id = v.subscription_id
      WHERE v.payment_id = p_cycle.id AND s.status IN ('active','canceled','past_due') AND s.current_period_end > now() AND (s.ends_at IS NULL OR s.ends_at>now()))
$$;
REVOKE ALL ON FUNCTION public.premium_cycle_available(public.premium_cycles) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.premium_hub()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid(); access jsonb; cycle_json jsonb; months_count integer; theme text; skin text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  PERFORM public.premium_sync_user(uid);
  access := public.premium_access_for(uid);
  SELECT count(DISTINCT date_trunc('month',v.due_date::timestamp)) INTO months_count
    FROM public.premium_verified_payments(uid) v WHERE v.starts_at <= now();
  SELECT p.theme_id,p.skin_id INTO theme,skin FROM public.premium_preferences p WHERE p.user_id = uid;
  IF access->>'plan' = 'free' THEN theme := NULL; skin := NULL;
  ELSIF access->>'plan' = 'eternal' THEN
    IF theme NOT IN ('royal','abyss','aurora') THEN theme := NULL; END IF;
    IF skin NOT IN ('celestial','royal') THEN skin := NULL; END IF;
  END IF;
  SELECT jsonb_build_object('id',c.id,'plan',c.plan,'startsAt',c.starts_at,'endsAt',c.ends_at,
    'coins',c.coins,'coinsAlreadyGranted',c.activation_credit,'coinsToClaim',CASE WHEN c.coins_claimed_at IS NULL THEN GREATEST(c.coins-c.activation_credit,0) ELSE 0 END,
    'coinsClaimed',c.coins_claimed_at IS NOT NULL,'choices',c.choices,'choicesUsed',(SELECT count(*) FROM public.premium_cosmetic_claims cl WHERE cl.cycle_id=c.id),
    'available',public.premium_cycle_available(c)) INTO cycle_json
    FROM public.premium_cycles c WHERE c.user_id=uid AND c.starts_at<=now()
    ORDER BY public.premium_cycle_available(c) DESC,c.ends_at DESC LIMIT 1;
  RETURN public.premium_availability() || access || jsonb_build_object(
    'cycle',cycle_json,'balance',COALESCE((SELECT balance FROM public.coin_wallets WHERE user_id=uid),0),
    'preferences',jsonb_build_object('themeId',theme,'skinId',skin),
    'presets',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'cosmeticIds',p.cosmetic_ids,'createdAt',p.created_at,'updatedAt',p.updated_at) ORDER BY p.created_at,p.id) FROM public.premium_presets p WHERE p.user_id=uid),'[]'::jsonb),
    'collection',COALESCE((SELECT jsonb_agg(to_jsonb(c)||jsonb_build_object('requiredPlan',pc.required_plan,'owned',EXISTS(SELECT 1 FROM public.user_cosmetics uc WHERE uc.user_id=uid AND uc.cosmetic_id=c.id)) ORDER BY pc.sort,c.name)
      FROM public.premium_catalog pc JOIN public.cosmetics c ON c.id=pc.cosmetic_id WHERE pc.active AND c.active AND public.cosmetic_available(c) AND c.availability='exclusive' AND NOT c.in_shop
        AND c.keep_after_plan AND c.required_plan='free' AND c.stock IS NULL AND c.required_achievement_id IS NULL
        AND NOT EXISTS(SELECT 1 FROM public.premium_loyalty l WHERE l.cosmetic_id=c.id)),'[]'::jsonb),
    'history',COALESCE((SELECT jsonb_agg(h.value ORDER BY h.at DESC) FROM (
      SELECT jsonb_build_object('id',t.id,'kind','coins','name',t.reason,'amount',t.amount,'createdAt',t.created_at) value,t.created_at at
      FROM public.coin_transactions t WHERE t.user_id=uid AND t.source='subscription' AND (t.ref LIKE 'premium:%' OR EXISTS(SELECT 1 FROM public.premium_cycles c WHERE c.user_id=uid AND t.ref='sub:'||c.subscription_id::text))
      UNION ALL SELECT jsonb_build_object('id',cl.id,'kind','cosmetic','name',c.name,'amount',NULL,'createdAt',cl.created_at),cl.created_at
      FROM public.premium_cosmetic_claims cl JOIN public.cosmetics c ON c.id=cl.cosmetic_id WHERE cl.user_id=uid
      ORDER BY at DESC LIMIT 50) h),'[]'::jsonb),
    'loyalty',jsonb_build_object('paidMonths',months_count,'milestones',COALESCE((SELECT jsonb_agg(jsonb_build_object('months',l.months,'title',l.title,'cosmeticId',l.cosmetic_id,
      'earned',EXISTS(SELECT 1 FROM public.user_cosmetics uc WHERE uc.user_id=uid AND uc.cosmetic_id=l.cosmetic_id)) ORDER BY l.months) FROM public.premium_loyalty l),'[]'::jsonb)));
END $$;
REVOKE ALL ON FUNCTION public.premium_hub() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_hub() TO authenticated;

CREATE FUNCTION public.premium_claim_coins(p_cycle uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid(); c public.premium_cycles; amount integer; balance integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  PERFORM public.premium_sync_user(uid);
  SELECT * INTO c FROM public.premium_cycles WHERE id=p_cycle AND user_id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ciclo não encontrado.'; END IF;
  IF NOT public.premium_cycle_available(c) THEN RAISE EXCEPTION 'Este ciclo não está disponível para resgate.'; END IF;
  IF c.coins_claimed_at IS NOT NULL THEN RETURN jsonb_build_object('claimed',false,'amount',0); END IF;
  amount := GREATEST(c.coins-c.activation_credit,0);
  IF amount>0 THEN
    balance := public.coins_apply(uid,amount,'subscription','Recompensa mensal do Salão dos Imortais','premium:'||c.id::text,NULL,NULL);
  END IF;
  UPDATE public.premium_cycles SET coins_claimed_at=now() WHERE id=c.id;
  RETURN jsonb_build_object('claimed',true,'amount',amount,'balance',balance);
END $$;
REVOKE ALL ON FUNCTION public.premium_claim_coins(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_claim_coins(uuid) TO authenticated;

CREATE FUNCTION public.premium_claim_cosmetic(p_cycle uuid,p_cosmetic uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid:=auth.uid(); c public.premium_cycles; item public.cosmetics; entry public.premium_catalog; claim_id uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  PERFORM public.premium_sync_user(uid);
  SELECT * INTO c FROM public.premium_cycles WHERE id=p_cycle AND user_id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ciclo não encontrado.'; END IF;
  IF NOT public.premium_cycle_available(c) THEN RAISE EXCEPTION 'Este ciclo não está disponível para resgate.'; END IF;
  SELECT id INTO claim_id FROM public.premium_cosmetic_claims WHERE cycle_id=c.id AND cosmetic_id=p_cosmetic;
  IF FOUND THEN RETURN jsonb_build_object('claimed',false,'claimId',claim_id); END IF;
  IF (SELECT count(*) FROM public.premium_cosmetic_claims WHERE cycle_id=c.id)>=c.choices THEN RAISE EXCEPTION 'Todas as escolhas deste ciclo já foram usadas.'; END IF;
  SELECT * INTO entry FROM public.premium_catalog WHERE cosmetic_id=p_cosmetic AND active;
  IF NOT FOUND OR (entry.required_plan='eternal_sunshine' AND c.plan<>'eternal_sunshine') THEN RAISE EXCEPTION 'Este item não está incluído no seu ciclo.'; END IF;
  SELECT * INTO item FROM public.cosmetics WHERE id=p_cosmetic FOR UPDATE;
  IF NOT FOUND OR NOT item.active OR NOT public.cosmetic_available(item) OR item.availability<>'exclusive'
    OR item.in_shop OR NOT item.keep_after_plan OR item.required_plan<>'free' OR item.stock IS NOT NULL
    OR item.required_achievement_id IS NOT NULL OR EXISTS(SELECT 1 FROM public.premium_loyalty l WHERE l.cosmetic_id=item.id) THEN RAISE EXCEPTION 'Este item está indisponível.'; END IF;
  IF item.required_level>COALESCE((SELECT level FROM public.profiles WHERE id=uid),0) THEN RAISE EXCEPTION 'Seu nível ainda não permite este item.'; END IF;
  IF EXISTS(SELECT 1 FROM public.user_cosmetics WHERE user_id=uid AND cosmetic_id=item.id) THEN RAISE EXCEPTION 'Você já tem este item. Escolha outro da coleção.'; END IF;
  INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source) VALUES(uid,item.id,false,'premium_monthly');
  INSERT INTO public.premium_cosmetic_claims(cycle_id,user_id,cosmetic_id) VALUES(c.id,uid,item.id) RETURNING id INTO claim_id;
  RETURN jsonb_build_object('claimed',true,'claimId',claim_id);
END $$;
REVOKE ALL ON FUNCTION public.premium_claim_cosmetic(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_claim_cosmetic(uuid,uuid) TO authenticated;

CREATE FUNCTION public.premium_save_preferences(p_theme text,p_skin text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid:=auth.uid(); pl text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
  pl := public.premium_access_for(uid)->>'plan';
  -- Resetting to the standard appearance always remains possible.
  IF (p_theme IS NOT NULL OR p_skin IS NOT NULL) AND pl='free' THEN RAISE EXCEPTION 'Uma assinatura ativa é necessária para aplicar este visual.'; END IF;
  IF p_theme IS NOT NULL AND (p_theme NOT IN ('royal','sunshine','abyss','aurora','eclipse','celestial')
    OR (pl='eternal' AND p_theme NOT IN ('royal','abyss','aurora'))) THEN RAISE EXCEPTION 'Tema não incluído no seu plano.'; END IF;
  IF p_skin IS NOT NULL AND (p_skin NOT IN ('celestial','eclipse','royal','sunshine','arcana')
    OR (pl='eternal' AND p_skin NOT IN ('celestial','royal'))) THEN RAISE EXCEPTION 'Visual da Fagulha não incluído no seu plano.'; END IF;
  INSERT INTO public.premium_preferences(user_id,theme_id,skin_id) VALUES(uid,p_theme,p_skin)
    ON CONFLICT(user_id) DO UPDATE SET theme_id=excluded.theme_id,skin_id=excluded.skin_id,updated_at=now();
END $$;
REVOKE ALL ON FUNCTION public.premium_save_preferences(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_save_preferences(text,text) TO authenticated;

CREATE FUNCTION public.premium_save_preset(p_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid:=auth.uid(); pl text; preset_id uuid; items uuid[];
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  IF p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Use um nome de 1 a 40 caracteres.'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
  pl := public.premium_access_for(uid)->>'plan';
  IF pl='free' THEN RAISE EXCEPTION 'Uma assinatura ativa é necessária para salvar visuais.'; END IF;
  IF (SELECT count(*) FROM public.premium_presets WHERE user_id=uid)>=(CASE pl WHEN 'eternal_sunshine' THEN 10 ELSE 3 END) THEN RAISE EXCEPTION 'Você chegou ao limite de visuais salvos do seu plano.'; END IF;
  -- Never accept client-authored profile JSON, URLs or cosmetic ownership.
  SELECT COALESCE(array_agg(uc.cosmetic_id ORDER BY c.kind),'{}'::uuid[]) INTO items
    FROM public.user_cosmetics uc JOIN public.cosmetics c ON c.id=uc.cosmetic_id WHERE uc.user_id=uid AND uc.equipped AND c.active;
  INSERT INTO public.premium_presets(user_id,name,cosmetic_ids) VALUES(uid,btrim(p_name),items) RETURNING id INTO preset_id;
  RETURN preset_id;
END $$;
REVOKE ALL ON FUNCTION public.premium_save_preset(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_save_preset(text) TO authenticated;

CREATE FUNCTION public.premium_apply_preset(p_preset uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid:=auth.uid(); pl text; saved public.premium_presets; item_id uuid; item public.cosmetics;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
  pl := public.premium_access_for(uid)->>'plan';
  IF pl='free' THEN RAISE EXCEPTION 'Uma assinatura ativa é necessária para aplicar visuais salvos.'; END IF;
  SELECT * INTO saved FROM public.premium_presets WHERE id=p_preset AND user_id=uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'Visual salvo não encontrado.'; END IF;
  IF p_preset NOT IN (SELECT id FROM public.premium_presets WHERE user_id=uid ORDER BY created_at,id LIMIT (CASE pl WHEN 'eternal_sunshine' THEN 10 ELSE 3 END))
    THEN RAISE EXCEPTION 'Este visual está fora do limite do seu plano atual. Exclua outro visual para liberar espaço.'; END IF;
  -- Prevalidate every item; failures keep the previous equipped profile intact.
  FOREACH item_id IN ARRAY saved.cosmetic_ids LOOP
    SELECT * INTO item FROM public.cosmetics WHERE id=item_id AND active;
    IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.user_cosmetics WHERE user_id=uid AND cosmetic_id=item_id)
      THEN RAISE EXCEPTION 'Um item deste visual não está mais no seu inventário.'; END IF;
    IF item.required_level>COALESCE((SELECT level FROM public.profiles WHERE id=uid),0)
      OR (item.required_plan='eternal_sunshine' AND pl<>'eternal_sunshine' AND NOT item.keep_after_plan)
      THEN RAISE EXCEPTION 'Um item deste visual não está disponível para seu plano ou nível.'; END IF;
  END LOOP;
  UPDATE public.user_cosmetics SET equipped=false WHERE user_id=uid AND equipped;
  FOREACH item_id IN ARRAY saved.cosmetic_ids LOOP
    PERFORM public.equip_cosmetic(item_id);
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.premium_apply_preset(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_apply_preset(uuid) TO authenticated;

CREATE FUNCTION public.premium_delete_preset(p_preset uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=auth.uid() FOR UPDATE;
  DELETE FROM public.premium_presets WHERE id=p_preset AND user_id=auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.premium_delete_preset(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_delete_preset(uuid) TO authenticated;

CREATE FUNCTION public.premium_public_identity(p_ids uuid[])
RETURNS TABLE(user_id uuid,plan text,loyalty_name text,loyalty_months integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  IF p_ids IS NULL OR cardinality(p_ids)>100 THEN RAISE EXCEPTION 'Consulte até 100 perfis por vez.'; END IF;
  RETURN QUERY SELECT p.id,public.premium_access_for(p.id)->>'plan',l.title,COALESCE(l.months,0)
    FROM public.profiles p LEFT JOIN LATERAL (
      SELECT m.title,m.months FROM public.premium_loyalty m
      JOIN public.user_cosmetics uc ON uc.cosmetic_id=m.cosmetic_id AND uc.user_id=p.id ORDER BY m.months DESC LIMIT 1
    ) l ON true WHERE p.id=ANY(p_ids);
END $$;
REVOKE ALL ON FUNCTION public.premium_public_identity(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_public_identity(uuid[]) TO authenticated;

CREATE FUNCTION public.admin_premium_dashboard()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin'::public.app_role) THEN RAISE EXCEPTION 'Acesso restrito à administração.'; END IF;
  RETURN public.premium_availability() || jsonb_build_object('available',true,'enabled',(SELECT enabled FROM public.premium_settings WHERE id=1),
    'catalog',COALESCE((SELECT jsonb_agg(jsonb_build_object('cosmeticId',pc.cosmetic_id,'name',c.name,'kind',c.kind,'rarity',c.rarity,'requiredPlan',pc.required_plan,'active',pc.active,'sort',pc.sort) ORDER BY pc.sort,c.name)
      FROM public.premium_catalog pc JOIN public.cosmetics c ON c.id=pc.cosmetic_id),'[]'::jsonb),
    'cosmetics',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'kind',c.kind,'rarity',c.rarity) ORDER BY c.name)
      FROM public.cosmetics c WHERE c.active AND c.availability='exclusive' AND NOT c.in_shop AND c.keep_after_plan AND c.required_plan='free'
        AND c.stock IS NULL AND c.required_achievement_id IS NULL AND NOT EXISTS (SELECT 1 FROM public.premium_loyalty l WHERE l.cosmetic_id=c.id)),'[]'::jsonb),
    'stats',jsonb_build_object('paidCycles',(SELECT count(*) FROM public.premium_cycles),
      'coinClaims',(SELECT count(*) FROM public.coin_transactions WHERE ref LIKE 'premium:%'),
      'cosmeticClaims',(SELECT count(*) FROM public.premium_cosmetic_claims)));
END $$;
REVOKE ALL ON FUNCTION public.admin_premium_dashboard() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_premium_dashboard() TO authenticated;

CREATE FUNCTION public.admin_save_premium_settings(p_enabled boolean,p_eternal_coins integer,p_eternal_choices integer,p_sunshine_coins integer,p_sunshine_choices integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin'::public.app_role) THEN RAISE EXCEPTION 'Acesso restrito à administração.'; END IF;
  IF p_enabled IS NULL OR p_eternal_coins IS NULL OR p_eternal_choices IS NULL OR p_sunshine_coins IS NULL OR p_sunshine_choices IS NULL
    OR p_eternal_coins NOT BETWEEN 0 AND 100000 OR p_sunshine_coins NOT BETWEEN 0 AND 100000
    OR p_eternal_choices NOT BETWEEN 0 AND 10 OR p_sunshine_choices NOT BETWEEN 0 AND 10 THEN RAISE EXCEPTION 'Configuração de benefícios inválida.'; END IF;
  INSERT INTO public.premium_benefit_versions(effective_at,eternal_coins,eternal_choices,sunshine_coins,sunshine_choices)
    VALUES(now(),p_eternal_coins,p_eternal_choices,p_sunshine_coins,p_sunshine_choices);
  UPDATE public.premium_settings SET enabled=p_enabled,eternal_coins=p_eternal_coins,eternal_choices=p_eternal_choices,
    sunshine_coins=p_sunshine_coins,sunshine_choices=p_sunshine_choices,updated_at=now() WHERE id=1;
  PERFORM public.write_admin_log('premium_settings_updated',NULL,jsonb_build_object('enabled',p_enabled,'eternal_coins',p_eternal_coins,
    'eternal_choices',p_eternal_choices,'sunshine_coins',p_sunshine_coins,'sunshine_choices',p_sunshine_choices));
END $$;
REVOKE ALL ON FUNCTION public.admin_save_premium_settings(boolean,integer,integer,integer,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_save_premium_settings(boolean,integer,integer,integer,integer) TO authenticated;

CREATE FUNCTION public.admin_save_premium_catalog(p_cosmetic uuid,p_plan public.plan_tier,p_active boolean,p_sort integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE c public.cosmetics;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin'::public.app_role) THEN RAISE EXCEPTION 'Acesso restrito à administração.'; END IF;
  IF p_plan IS NULL OR p_plan NOT IN ('eternal','eternal_sunshine') OR p_active IS NULL OR p_sort IS NULL OR abs(p_sort::bigint)>100000 THEN RAISE EXCEPTION 'Configuração de coleção inválida.'; END IF;
  SELECT * INTO c FROM public.cosmetics WHERE id=p_cosmetic FOR UPDATE;
  -- The monthly reward must be guaranteed, permanent and independent of shop stock.
  IF NOT FOUND OR (p_active AND (NOT c.active OR c.availability<>'exclusive' OR c.in_shop OR NOT c.keep_after_plan
    OR c.required_plan<>'free' OR c.stock IS NOT NULL OR c.required_achievement_id IS NOT NULL
    OR EXISTS(SELECT 1 FROM public.premium_loyalty l WHERE l.cosmetic_id=c.id))) THEN RAISE EXCEPTION 'Selecione um cosmético exclusivo, permanente e sem estoque limitado.'; END IF;
  INSERT INTO public.premium_catalog(cosmetic_id,required_plan,active,sort) VALUES(p_cosmetic,p_plan,p_active,p_sort)
    ON CONFLICT(cosmetic_id) DO UPDATE SET required_plan=excluded.required_plan,active=excluded.active,sort=excluded.sort;
  PERFORM public.write_admin_log('premium_catalog_updated',NULL,jsonb_build_object('cosmetic_id',p_cosmetic,'plan',p_plan,'active',p_active,'sort',p_sort));
END $$;
REVOKE ALL ON FUNCTION public.admin_save_premium_catalog(uuid,public.plan_tier,boolean,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_save_premium_catalog(uuid,public.plan_tier,boolean,integer) TO authenticated;

NOTIFY pgrst, 'reload schema';
-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com todas as alterações acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('b252d1a07297efe1035490405c1f7c6cb295af2832f0cb4e80bad8466db69ffa', 1797166194030);

COMMIT;

SELECT '0052_premium_immortals' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='b252d1a07297efe1035490405c1f7c6cb295af2832f0cb4e80bad8466db69ffa' AND created_at=1797166194030) AS registrada,
  to_regclass('public.premium_settings') IS NOT NULL AS estrutura_disponivel;
