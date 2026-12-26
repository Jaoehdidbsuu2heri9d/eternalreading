-- Eternal System | Retomar a instalação de 0084 a 0086 após a 0083.
-- Execute o arquivo inteiro. Um histórico divergente interrompe a transação.
BEGIN;
SET LOCAL lock_timeout='5s';
LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
DO $resume$
DECLARE
  item record;
  installed integer := 0;
  missing text;
BEGIN
  FOR item IN
    WITH expected(tag,hash,created_at) AS (VALUES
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
      ('0055_eternal_awards', 'a48c87099fb44f8e2cba219ebe496f0de608f39d5227ee5d610a5681f9021a50', 1797176400000::bigint),
      ('0056_season_pass', 'c996f86c373e15d4d9b0b2b21702272ef16d55ece9d9e9bf60a73cd8a059bb31', 1797388840000::bigint),
      ('0057_event_chests', '90c68c93bcab1f8d7cd5a9db11dc7fb8b9329151ab580ec8c5cdce2ace8e76e8', 1797391199000::bigint),
      ('0058_cosmetic_collections', '56f8aa2a4321815919826aad12e6933db49076609480f5467d988bbb2b547515', 1797430469515::bigint),
      ('0059_eclipse_ball', 'a06e21686c36aabf60e01149d442848bb06300f638ad7f787e6abadd18e60adf', 1797452742112::bigint),
      ('0060_frame_atelier', '72cbea3502fc3e033a4cb0c4cff5a99b575f0d12ce6d511331bb2afd6dc6303a', 1797480532156::bigint),
      ('0061_ascensao_auras', 'fa6d47d7bc735d610f9d3ec7f7d5e8679bd510933b608b34db7a186d7947be04', 1797486801000::bigint),
      ('0062_reliquias_do_crepusculo', 'c7418f5cd8f993e33d171fa2424e79f4e510f3a8a12580442cce940488609fd0', 1797486802000::bigint),
      ('0063_conjuntos_supremos', 'eb6fa090f4a342299b5d1790dfea2d8ead1ab7af7ef44b863f6b33a846415d56', 1797486803000::bigint),
      ('0064_pix_apoio', '7839493645aa8e3e27b414fc030938ba47e80df82e579e9829a99322a30ad3d5', 1797486804000::bigint),
      ('0065_guildas', '159b48944bc318d26fbd9e22fb414bf59c19f9bcad468abc6d28c2a699e7650b', 1797486805000::bigint),
      ('0066_amigos', '83c05e080dd0313a7f383bd456ab645888e290b469651ecfee41444e1bd4ed45', 1797486806000::bigint),
      ('0067_transcendentes', '675c6cfdb211f03aab59292d3223e908da54b5c3da6ab79e9dd05e9d7b507a06', 1797555900000::bigint),
      ('0068_dominios', '7c474fc4c619aebbcee4248d7dd67eb5a8632cdcd3485ab6b073fb5620f62ef4', 1797556800000::bigint),
      ('0069_eternalgold', '5d5e58041e19b54eeebb1af236c01d5ef040d6e563db4cf86c598f370adf6b1c', 1797560400000::bigint),
      ('0070_eternal_presence', 'd6b7c10114e07049ece65a9145214ae69ccc69c4e567180f597a4463cf7922d2', 1797564000000::bigint),
      ('0071_rpg_operations', 'a74f523cc4faec537cfb28d9023b9da342b27f1c88c023638447355d0e5a2554', 1797567600000::bigint),
      ('0072_restrict_profile_presence_reads', '6b1ab1555a334c6391497686aa40bd1f4fc228c758e2a48dc17a66df966ab3ae', 1797892337544::bigint),
      ('0073_home_v3', 'f5f9c8dac30aab2f0b63b4f88d7214b7d7a6996139baceecb20e6b4be32fe5aa', 1797895937544::bigint),
      ('0074_google_login', '7c725e29b8c1feff2c8d47698c9e3504b8f906c2dc84c9cae8b6c175e596cfc4', 1797899537544::bigint),
      ('0075_immortal_talents', 'd30787d2940c9177bf670cda2240a5432933752708c34a7182869ca1ad22be94', 1797903137544::bigint),
      ('0076_clube_eterno', '62510851ff1bdf4ceafe367f0087b2548b1c1ca3e507cd9e39cc61de216fee35', 1797906737544::bigint),
      ('0077_jubileu', 'bbcb849d47cf5ba6ad1cee3a92bef598e7b1eaeb2a3dd40a60ba052831f755a7', 1797910337544::bigint),
      ('0078_nossa_historia', '9f5caabd45b5665c0245b9d456924c6121b551d09925454fa24c089c4ade5d91', 1797913937544::bigint),
      ('0079_memorias', 'ae7ad70b3d7551021563489c39516161967bba481df429d2614a0c207671d31b', 1797917537544::bigint),
      ('0080_lacre', 'c511e38fc78c93f92a779d4869bebcf38794c65b02a177daf7dc19d52c1b2ec6', 1797921137544::bigint),
      ('0081_fundadores', '8e7b811b0b770dcce1e28de1f934d32b31cce9e427ec22ea74ca93f5cf3d3ad7', 1798225200000::bigint),
      ('0082_eternal_connect', 'f4374b532c7b72aa7820a2a1084b7e52215bbc89c1d95e43ee6a4e5e27b278fe', 1798232400000::bigint),
      ('0083_guild_identity', 'c0a2840f36df219ad3ab6821d17ebf480aa891946bcf51329a57264d9c0456a1', 1798236000000::bigint),
      ('0084_eternal_system', 'b1f6a60cdf7d3aa7db6394c016ecdfee2e4f4ec9be378314ee13f0879f8d807e', 1798239600000::bigint),
      ('0085_awakening_paths', '5270a0fa8cbe562c5bddba10c8ff70b7df487b5b6bc2e9b8d30c13c220bc0177', 1798243200000::bigint),
      ('0086_class_mastery','e9fe9d722290043d520b5112b215759ee193ea35eadc571cc1ca629c752cb493',1798246800000::bigint)
    ), actual AS (
      SELECT hash,created_at,count(*) AS copies
      FROM drizzle.__drizzle_migrations GROUP BY hash,created_at
    )
    SELECT e.tag,e.hash,e.created_at,a.copies,a.hash AS actual_hash,a.created_at AS actual_time
    FROM expected e FULL JOIN actual a USING(created_at) ORDER BY e.tag NULLS LAST
  LOOP
    IF item.tag IS NULL THEN
      RAISE EXCEPTION 'Registro adicional no histórico, data %. Nada aplicado.',item.actual_time;
    ELSIF item.copies IS NULL THEN
      missing := coalesce(missing,item.tag);
    ELSIF item.copies<>1 OR item.actual_hash IS DISTINCT FROM item.hash THEN
      RAISE EXCEPTION 'Histórico divergente em %. Confira versão e duplicatas. Nada aplicado.',item.tag;
    ELSIF missing IS NOT NULL THEN
      RAISE EXCEPTION 'Histórico divergente em %. Há registros posteriores à lacuna. Nada aplicado.',missing;
    ELSE
      installed := installed + 1;
    END IF;
  END LOOP;
  IF missing < '0084' THEN
    RAISE EXCEPTION 'Falta a migração %. Aplique as pendentes até 0083 antes de retomar.',missing;
  END IF;
  IF (installed < 85 AND to_regclass('public.reader_awakenings') IS NOT NULL)
    OR (installed < 86 AND to_regprocedure('public.awakening_codes()') IS NOT NULL)
    OR (installed < 87 AND to_regclass('public.class_read_receipts') IS NOT NULL)
  THEN RAISE EXCEPTION 'Há objetos do Eternal System sem registro correspondente. Nada aplicado.'; END IF;
  IF installed <= 84 THEN
    EXECUTE $migration$
-- A hidden class is a separate distinction. It never changes RPG skills or grants currency.
CREATE TABLE public.reader_awakenings (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY(user_id,achievement_id)
);
CREATE UNIQUE INDEX reader_one_active ON public.reader_awakenings(user_id) WHERE active;
ALTER TABLE public.reader_awakenings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reader_awakenings FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.eternal_system(p_activate text DEFAULT NULL)
RETURNS TABLE(code text,accepted boolean,equipped boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  uid uuid := auth.uid();
  target uuid;
  milestones text[] := ARRAY['primeiro-capitulo','leitor-curioso','leitor-frequente',
    'leitor-incansavel','mestre-da-leitura','lenda-da-leitura'];
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  IF p_activate IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,84));
    IF p_activate <> '' THEN
      SELECT a.id INTO target FROM public.achievements a
      JOIN public.user_achievements u ON u.achievement_id=a.id
      WHERE u.user_id=uid AND a.slug=p_activate AND a.slug=ANY(milestones);
      IF target IS NULL THEN RAISE EXCEPTION 'Condição de despertar não cumprida.'; END IF;
    END IF;
    UPDATE public.reader_awakenings SET active=false WHERE user_id=uid AND active;
    IF target IS NOT NULL THEN
      INSERT INTO public.reader_awakenings(user_id,achievement_id) VALUES(uid,target)
      ON CONFLICT(user_id,achievement_id) DO UPDATE SET active=true;
    END IF;
  END IF;
  RETURN QUERY
    SELECT a.slug::text, r.accepted_at IS NOT NULL, coalesce(r.active,false)
    FROM public.user_achievements u JOIN public.achievements a ON u.achievement_id=a.id
    LEFT JOIN public.reader_awakenings r ON r.user_id=u.user_id AND r.achievement_id=a.id
    WHERE u.user_id=uid AND a.slug=ANY(milestones);
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.eternal_system(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_system(text) TO authenticated;
--> statement-breakpoint
-- Return the highest milestone awarded in this read, even when Realtime is offline.
CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  result jsonb;
  milestone text;
BEGIN
  result := public.record_chapter_read_result(p_chapter);
  IF result->>'chapter_added'='true' THEN
    SELECT a.slug INTO milestone
    FROM public.user_achievements u JOIN public.achievements a ON a.id=u.achievement_id
    WHERE u.user_id=auth.uid() AND u.unlocked_at>=transaction_timestamp()
      AND a.slug IN ('primeiro-capitulo','leitor-curioso','leitor-frequente',
        'leitor-incansavel','mestre-da-leitura','lenda-da-leitura')
    ORDER BY a.goal DESC LIMIT 1;
    IF milestone IS NOT NULL THEN
      result := result || jsonb_build_object('awakening',milestone);
    END IF;
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;

$migration$;
    INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('b1f6a60cdf7d3aa7db6394c016ecdfee2e4f4ec9be378314ee13f0879f8d807e',1798239600000);
  END IF;
  IF installed <= 85 THEN
    EXECUTE $migration$
CREATE FUNCTION public.awakening_codes() RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
  SELECT ARRAY[
    'primeiro-capitulo', 'leitor-curioso', 'leitor-frequente',
    'leitor-incansavel', 'mestre-da-leitura', 'lenda-da-leitura',
    'primeira-obra', 'maratonista', 'começo-da-jornada',
    'em-chamas', 'leitor-dedicado', 'determinação',
    'lenda-da-sequencia', 'imparavel', 'primeiro-favorito',
    'colecionador-favoritos', 'grande-acervo', 'biblioteca-particular',
    'curador-eterno', 'sem-preconceito', 'multiverso',
    'explorador-eterno', 'primeiro-comentario', 'conversador',
    'voz-da-comunidade', 'presença', 'influencia-eterna',
    'querido-pela-comunidade', 'primeiro-evento', 'veterano-eventos',
    'competidor', 'campeao', 'cacador-recompensas',
    'lenda-dos-eventos', 'primeiro-estilo', 'personalizado',
    'colecionador-cosmeticos', 'fashionista-eterno', 'cacador-de-raridades',
    'tesouro-mitico', 'arsenal-eterno', 'level-10',
    'level-25', 'level-50', 'explorador-25',
    'colecionador-mundos'
  ]::text[]
$$;
REVOKE ALL ON FUNCTION public.awakening_codes() FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.eternal_system(p_activate text DEFAULT NULL)
RETURNS TABLE(code text,accepted boolean,equipped boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  uid uuid := auth.uid();
  target uuid;
  milestones text[] := public.awakening_codes();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  IF p_activate IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,84));
    IF p_activate <> '' THEN
      SELECT a.id INTO target FROM public.achievements a
      JOIN public.user_achievements u ON u.achievement_id=a.id
      WHERE u.user_id=uid AND a.slug=p_activate AND a.slug=ANY(milestones);
      IF target IS NULL THEN RAISE EXCEPTION 'Condição de despertar não cumprida.'; END IF;
    END IF;
    UPDATE public.reader_awakenings SET active=false WHERE user_id=uid AND active;
    IF target IS NOT NULL THEN
      INSERT INTO public.reader_awakenings(user_id,achievement_id) VALUES(uid,target)
      ON CONFLICT(user_id,achievement_id) DO UPDATE SET active=true;
    END IF;
  END IF;
  RETURN QUERY
    SELECT a.slug::text, r.accepted_at IS NOT NULL, coalesce(r.active,false)
    FROM public.user_achievements u JOIN public.achievements a ON u.achievement_id=a.id
    LEFT JOIN public.reader_awakenings r ON r.user_id=u.user_id AND r.achievement_id=a.id
    WHERE u.user_id=uid AND a.slug=ANY(milestones);
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.eternal_system(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_system(text) TO authenticated;
--> statement-breakpoint
-- Return all milestones awarded in this read, even when Realtime is offline.
CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  result jsonb;
  unlocks text[];
BEGIN
  result := public.record_chapter_read_result(p_chapter);
  IF result->>'chapter_added'='true' THEN
    SELECT array_agg(a.slug ORDER BY a.goal DESC,a.slug) INTO unlocks
    FROM public.user_achievements u JOIN public.achievements a ON a.id=u.achievement_id
    WHERE u.user_id=auth.uid() AND u.unlocked_at>=transaction_timestamp()
      AND a.slug=ANY(public.awakening_codes());
    IF unlocks IS NOT NULL THEN
      result := result || jsonb_build_object('awakening',unlocks[1],'awakenings',unlocks);
    END IF;
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;

$migration$;
    INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('5270a0fa8cbe562c5bddba10c8ff70b7df487b5b6bc2e9b8d30c13c220bc0177',1798243200000);
  END IF;
  IF installed <= 86 THEN
    EXECUTE $migration$
ALTER TABLE public.reader_awakenings
  ADD COLUMN branch text NOT NULL DEFAULT '' CHECK(branch IN ('','sage','fortune')),
  ADD COLUMN chapters integer NOT NULL DEFAULT 0,
  ADD COLUMN works integer NOT NULL DEFAULT 0,
  ADD COLUMN mastery integer NOT NULL DEFAULT 0 CHECK(mastery BETWEEN 0 AND 2);
--> statement-breakpoint
CREATE TABLE public.class_read_receipts(
  person uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chapter uuid NOT NULL, work uuid NOT NULL, badge uuid NOT NULL,
  day date NOT NULL, PRIMARY KEY(person,chapter)
);
CREATE INDEX class_daily ON public.class_read_receipts(person,day);
CREATE INDEX class_works ON public.class_read_receipts(person,badge,work);
ALTER TABLE public.class_read_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.class_read_receipts FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
-- Stable per-class mission targets, independent of the display order.
CREATE FUNCTION public.class_targets(p_code text)
RETURNS TABLE(books int,pages int,skill int) LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT 1+n/8,5+n%8,n%3 FROM (SELECT array_position(public.awakening_codes(),p_code)-1 n) s
$$;
REVOKE ALL ON FUNCTION public.class_targets(text) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.class_progress(p_branch text DEFAULT NULL,p_code text DEFAULT NULL)
RETURNS TABLE(code text,branch text,mastery int,chapters int,works int,books int,pages int,skill int,used int)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 IF p_branch IS NOT NULL THEN
   IF p_branch NOT IN ('sage','fortune') THEN RAISE EXCEPTION 'Subclasse inválida.'; END IF;
   PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,84));
   UPDATE public.reader_awakenings r SET branch=p_branch
   FROM public.achievements a JOIN public.user_achievements u ON u.achievement_id=a.id
   WHERE r.user_id=uid AND u.user_id=uid AND r.achievement_id=a.id AND a.slug=p_code
     AND r.active AND r.mastery>=1;
   IF NOT FOUND THEN RAISE EXCEPTION 'Confira a classe ativa e conclua a primeira missão.'; END IF;
 END IF;
 RETURN QUERY SELECT a.slug::text,r.branch,r.mastery,r.chapters,r.works,t.books,t.pages,t.skill,
   (SELECT least(10,count(*))::int FROM public.class_read_receipts
    WHERE person=uid AND day=(now() AT TIME ZONE 'America/Sao_Paulo')::date)
 FROM public.reader_awakenings r JOIN public.achievements a ON a.id=r.achievement_id
 JOIN public.user_achievements u ON u.achievement_id=a.id AND u.user_id=r.user_id
 CROSS JOIN LATERAL public.class_targets(a.slug) t
 WHERE r.user_id=uid AND r.active;
END $$;
REVOKE ALL ON FUNCTION public.class_progress(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.class_progress(text,text) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.class_badges(p_users uuid[])
RETURNS TABLE(person uuid,code text,branch text,mastery int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.user_id,a.slug::text,r.branch,r.mastery
 FROM public.reader_awakenings r JOIN public.achievements a ON a.id=r.achievement_id
 JOIN public.user_achievements u ON u.achievement_id=a.id AND u.user_id=r.user_id
 WHERE auth.uid() IS NOT NULL AND r.active AND r.user_id=ANY(p_users[1:200])
$$;
REVOKE ALL ON FUNCTION public.class_badges(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.class_badges(uuid[]) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.class_read_bonus(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); item record; title_id uuid; fresh boolean; today date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
 n int; w int; tier int; dx int:=0; dc int:=0; balance int;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,84));
 SELECT r.*,a.slug,t.* INTO item FROM public.reader_awakenings r
 JOIN public.achievements a ON a.id=r.achievement_id
 JOIN public.user_achievements u ON u.user_id=r.user_id AND u.achievement_id=a.id
 CROSS JOIN LATERAL public.class_targets(a.slug) t
 WHERE r.user_id=uid AND r.active FOR UPDATE OF r;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT manga_id INTO title_id FROM public.chapter_reads WHERE user_id=uid AND chapter_id=p_chapter;
 IF title_id IS NULL THEN RETURN NULL; END IF;
 fresh:=NOT EXISTS(SELECT FROM public.class_read_receipts WHERE person=uid AND badge=item.achievement_id AND work=title_id);
 INSERT INTO public.class_read_receipts VALUES(uid,p_chapter,title_id,item.achievement_id,today)
 ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN NULL; END IF;
 n:=item.chapters+1; w:=item.works+fresh::int;
 tier:=CASE WHEN n>=item.pages*3 AND w>=item.books*2 THEN 2
            WHEN n>=item.pages AND w>=item.books THEN 1 ELSE 0 END;
 UPDATE public.reader_awakenings SET chapters=n,works=w,mastery=tier
 WHERE user_id=uid AND achievement_id=item.achievement_id;
 IF NOT EXISTS(SELECT FROM public.class_read_receipts WHERE person=uid AND day=today OFFSET 10) THEN
   dx:=1+item.mastery+2*(item.branch='sage')::int;
   dc:=1+(item.branch='fortune')::int;
   IF item.skill=0 AND n%3=0 THEN dx:=dx+3;
   ELSIF item.skill=1 AND n%5=0 THEN dc:=dc+2;
   ELSIF item.skill=2 AND fresh THEN dx:=dx+2;
   END IF;
   IF public.coins_apply(uid,dc,'event','Eternal System · '||item.slug,
      'class:'||uid||':'||p_chapter,NULL,NULL) IS NULL THEN RAISE EXCEPTION 'Crédito duplicado.'; END IF;
   UPDATE public.profiles SET xp=xp+dx,level=greatest(level,floor(sqrt((xp+dx)/100.0))::int+1)
    WHERE id=uid RETURNING xp INTO STRICT balance;
   INSERT INTO public.xp_history(user_id,amount,balance_after,source,reason)
    VALUES(uid,dx,balance,'reading','Eternal System · '||item.slug);
 END IF;
 RETURN jsonb_build_object('xp',dx,'coins',dc,'tier',tier,'evolved',tier>item.mastery,'code',item.slug);
END $$;
REVOKE ALL ON FUNCTION public.class_read_bonus(uuid) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  result jsonb;
  unlocks text[];
  bonus jsonb;
BEGIN
  result := public.record_chapter_read_result(p_chapter);
  IF result->>'chapter_added'='true' THEN
    bonus:=public.class_read_bonus(p_chapter);
    IF bonus IS NOT NULL THEN result:=result||jsonb_build_object('class_bonus',bonus); END IF;
    SELECT array_agg(a.slug ORDER BY a.goal DESC,a.slug) INTO unlocks
    FROM public.user_achievements u JOIN public.achievements a ON a.id=u.achievement_id
    WHERE u.user_id=auth.uid() AND u.unlocked_at>=transaction_timestamp()
      AND a.slug=ANY(public.awakening_codes());
    IF unlocks IS NOT NULL THEN
      result := result || jsonb_build_object('awakening',unlocks[1],'awakenings',unlocks);
    END IF;
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;

$migration$;
    INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('e9fe9d722290043d520b5112b215759ee193ea35eadc571cc1ca629c752cb493',1798246800000);
  END IF;
  IF to_regclass('public.reader_awakenings') IS NULL
    OR to_regclass('public.class_read_receipts') IS NULL
    OR to_regprocedure('public.eternal_system(text)') IS NULL
    OR to_regprocedure('public.awakening_codes()') IS NULL
    OR to_regprocedure('public.class_progress(text,text)') IS NULL
    OR to_regprocedure('public.class_badges(uuid[])') IS NULL
    OR to_regprocedure('public.class_read_bonus(uuid)') IS NULL
  THEN RAISE EXCEPTION 'Estrutura de maestrias incompleta. Nada aplicado.'; END IF;
END $resume$;
COMMIT;
SELECT '0086_class_mastery' AS migracao, 'Histórico conferido e maestrias instaladas' AS resultado;
