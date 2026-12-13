-- ETERNAL READING — The Eternal Awards — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-awards-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0055_eternal_awards.sql
-- SHA256 da migration original: a48c87099fb44f8e2cba219ebe496f0de608f39d5227ee5d610a5681f9021a50
-- Requer o histórico de 0000 a 0054. Habilita a premiação mensal.
-- Não reajusta preços existentes nem altera saldos, inventários ou assinaturas.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0055_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0055.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = 'a48c87099fb44f8e2cba219ebe496f0de608f39d5227ee5d610a5681f9021a50' AND created_at = 1797176400000) THEN
    RAISE EXCEPTION 'A migration 0055 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 55 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 55 migrations, de 0000 a 0054. Nada foi aplicado.';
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
      ('0054_profile_anime_effects', '180aae89d1d73b4676264e66dd4097f3ba56c96e05326b9d7b02405a1337dc03', 1797166194032::bigint)
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0055.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.manga') IS NULL OR to_regclass('auth.users') IS NULL
     OR to_regprocedure('public.has_role(uuid,public.app_role)') IS NULL THEN
    RAISE EXCEPTION 'Catálogo ou funções de acesso ausentes. Nada foi aplicado.';
  END IF;
END
$eternal_0055_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- The Eternal Awards. The server owns identity, edition, ballot weight and closing.
CREATE TABLE public.eternal_award_votes (
  edition date NOT NULL CHECK (extract(day FROM edition) = 1),
  voter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  manga_id uuid NOT NULL REFERENCES public.manga(id) ON DELETE CASCADE,
  team boolean NOT NULL,
  cast_at timestamptz NOT NULL,
  PRIMARY KEY (edition, voter_id)
);
CREATE INDEX eternal_award_votes_work_idx ON public.eternal_award_votes(manga_id, edition);
CREATE TABLE public.eternal_award_results (
  edition date PRIMARY KEY CHECK (extract(day FROM edition) = 1),
  closed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  podium jsonb NOT NULL CHECK (jsonb_array_length(podium) <= 3)
);
ALTER TABLE public.eternal_award_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eternal_award_results ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.eternal_award_votes, public.eternal_award_results FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- Never expose individual votes. A work must still be available to be displayed.
CREATE FUNCTION public.eternal_award_standings(p_edition date)
RETURNS TABLE (work_id uuid, readers bigint, staff bigint, points bigint, place bigint)
LANGUAGE sql STABLE SET search_path = ''
AS $$
  WITH scores AS (
    SELECT v.manga_id, count(*) FILTER (WHERE NOT v.team) AS readers,
      count(*) FILTER (WHERE v.team) AS staff, max(v.cast_at) AS reached,
      sum(CASE WHEN v.team THEN 2 ELSE 1 END) AS points
    FROM public.eternal_award_votes v
    JOIN public.manga m ON m.id = v.manga_id AND m.published AND m.deleted_at IS NULL
    WHERE v.edition = p_edition
    GROUP BY v.manga_id
  )
  SELECT manga_id, readers, staff, points,
    row_number() OVER (ORDER BY points DESC, readers DESC, reached ASC, manga_id ASC)
  FROM scores
$$;
REVOKE ALL ON FUNCTION public.eternal_award_standings(date) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE FUNCTION public.nominate_eternal_work(p_work uuid, p_edition date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  viewer uuid := auth.uid();
  is_team boolean;
  submitted timestamptz;
BEGIN
  IF viewer IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  IF p_edition IS DISTINCT FROM date_trunc('month', clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
    THEN RAISE EXCEPTION 'edition_closed'; END IF;
  -- Many concurrent voters may proceed, but a closing summary waits for their commits.
  PERFORM pg_catalog.pg_advisory_xact_lock_shared(550055, p_edition - DATE '2000-01-01');
  PERFORM 1 FROM public.manga WHERE id=p_work AND published AND deleted_at IS NULL FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'work_unavailable'; END IF;
  is_team := coalesce(public.has_role(viewer, 'admin'),false) OR coalesce(public.has_role(viewer, 'owner'),false);
  submitted := clock_timestamp();
  IF p_edition <> date_trunc('month', submitted AT TIME ZONE 'America/Sao_Paulo')::date
    THEN RAISE EXCEPTION 'edition_closed'; END IF;
  INSERT INTO public.eternal_award_votes AS old (edition,voter_id,manga_id,team,cast_at)
  VALUES (p_edition,viewer,p_work,is_team,submitted)
  ON CONFLICT (edition,voter_id) DO UPDATE
    SET manga_id=EXCLUDED.manga_id, team=EXCLUDED.team, cast_at=EXCLUDED.cast_at
    WHERE old.manga_id <> EXCLUDED.manga_id;
END;
$$;
REVOKE ALL ON FUNCTION public.nominate_eternal_work(uuid,date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nominate_eternal_work(uuid,date) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.eternal_awards(p_work uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  viewer uuid := auth.uid();
  current_edition date := date_trunc('month',clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
  pending date;
  payload jsonb;
BEGIN
  IF viewer IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  -- Seal on the first visit after rollover. Never recalculate a closed podium.
  FOR pending IN
    SELECT DISTINCT v.edition FROM public.eternal_award_votes v
    WHERE v.edition < current_edition AND NOT EXISTS
      (SELECT 1 FROM public.eternal_award_results r WHERE r.edition = v.edition)
    ORDER BY v.edition
  LOOP
    PERFORM pg_catalog.pg_advisory_xact_lock(550055, pending - DATE '2000-01-01');
    INSERT INTO public.eternal_award_results(edition,podium)
      SELECT pending, coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.place),'[]'::jsonb)
        FROM public.eternal_award_standings(pending) s WHERE place <= 3
    ON CONFLICT (edition) DO NOTHING;
  END LOOP;
  -- Do not miss an uncommitted first ballot from the final instant of last month.
  -- It becomes visible on the following request, always under its original edition.
  WITH live AS MATERIALIZED (SELECT * FROM public.eternal_award_standings(current_edition)),
  mine AS (
    SELECT m.id, m.title, m.slug, v.team FROM public.eternal_award_votes v
    JOIN public.manga m ON m.id=v.manga_id AND m.published AND m.deleted_at IS NULL
    WHERE v.edition=current_edition AND v.voter_id=viewer
  ),
  history AS (
    SELECT r.edition, s.*, m.slug, m.title
    FROM public.eternal_award_results r
    CROSS JOIN LATERAL jsonb_to_recordset(r.podium)
      AS s(work_id uuid, readers bigint, staff bigint, points bigint, place bigint)
    JOIN public.manga m ON m.id=s.work_id AND m.published AND m.deleted_at IS NULL
  )
  SELECT jsonb_build_object(
    'edition',current_edition,
    'closes_at',(current_edition + interval '1 month') AT TIME ZONE 'America/Sao_Paulo',
    'team',coalesce(public.has_role(viewer,'admin'),false) OR coalesce(public.has_role(viewer,'owner'),false),
    'mine',(SELECT to_jsonb(mine) FROM mine),
    'work',(SELECT to_jsonb(s) FROM live s WHERE s.work_id=p_work),
    'votes',(SELECT coalesce(sum(readers + staff),0) FROM live),
    'leaders',coalesce((SELECT jsonb_agg(to_jsonb(s) || jsonb_build_object(
        'title',m.title,'slug',m.slug,'cover_url',m.cover_url) ORDER BY s.place)
      FROM live s JOIN public.manga m ON m.id=s.work_id WHERE s.place<=10),'[]'::jsonb),
    'history',coalesce((SELECT jsonb_agg(to_jsonb(h) ORDER BY h.edition DESC,h.place)
      FROM history h WHERE p_work IS NULL OR h.work_id=p_work),'[]'::jsonb)
  ) INTO payload;
  RETURN payload;
END;
$$;
REVOKE ALL ON FUNCTION public.eternal_awards(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.eternal_awards(uuid) TO authenticated;
-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com as tabelas e funções acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('a48c87099fb44f8e2cba219ebe496f0de608f39d5227ee5d610a5681f9021a50', 1797176400000);

COMMIT;

SELECT '0055_eternal_awards' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='a48c87099fb44f8e2cba219ebe496f0de608f39d5227ee5d610a5681f9021a50' AND created_at=1797176400000) AS registrada,
  to_regprocedure('public.eternal_awards(uuid)') IS NOT NULL AS painel,
  to_regprocedure('public.nominate_eternal_work(uuid,date)') IS NOT NULL AS indicacoes;
