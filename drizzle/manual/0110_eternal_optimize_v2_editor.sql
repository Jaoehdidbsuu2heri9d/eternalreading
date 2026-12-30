-- Eternal Optimize V2. Execute uma vez após 0109.
BEGIN;
SET LOCAL lock_timeout='5s';
LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
DO $check$
DECLARE missing text;
BEGIN
 SELECT q.tag INTO missing FROM (VALUES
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
      ('0086_class_mastery', 'e9fe9d722290043d520b5112b215759ee193ea35eadc571cc1ca629c752cb493', 1798246800000::bigint),
      ('0087_rpg_skills', '93ad0b2b92229f023ffd9ebc75f3eb800fe451f078785e8f98b5bf2726f5836e', 1798250400000::bigint),
      ('0088_eternal_pulse', 'f37b49b84a5066118dfe88ebcd307139a1ff425ee3e436c224318c8448e29352', 1798254000000::bigint),
      ('0089_eternal_life', '8043701a6a19f0c6d0d7ceea1ba125de2750d18f72a725995db8f0fe4cff53fa', 1798257600000::bigint),
      ('0090_eternal_hunters', '2262be375edc33d715c8a047c29ac980830d34497f0946b449c043e33b683310', 1798261200000::bigint),
      ('0091_eternal_system_v2', '23a6bada1e7aa852a3ec8c3236553fa2a40e022722cafbc613622f1692818699', 1798377600000::bigint),
      ('0092_reading_drops', '0772aa14e6c74e1bfc00e8c19a99e7cb2625c021049143a57d405623890d3780', 1798464000000::bigint),
      ('0093_daily_reading_leaders', '4932c2e41ff2f854a2cf934e4f0574b4e82ab56014f1e78909ed4d98ab25643f', 1798550400000::bigint),
      ('0094_gif_avatars', 'a6b0c17b842f3c747c642682dca63f54de9e94995cee8d69f7fad682980f9d94', 1798636800000::bigint),
      ('0095_eternal_anomaly', '6a6ac44f471c268d4251a0c21a1084debf726ae1070e29de262b22fe8cfc0578', 1798723200000::bigint),
      ('0096_anomaly_awakening', '9867ace3a44b18a848bef7c2d6f478b0d2b194d49ce76a8551d4efaf8386d99f', 1798809600000::bigint),
      ('0097_grande_ruptura', '16b7de5479f89e7c7aa25b6f04337f8b8f405bfcd984655c5c3cae8e791c2f63', 1798896000000::bigint),
      ('0098_fim_da_era', 'df8af8670b1d0ac06675af233a77838eb72555e8ee1df49f6db0cf0aa2c08566', 1798982400000::bigint),
      ('0099_guildas_editoriais', '1f264e77db6ab2028015568829121b040958d3312c7d13365d7a0071ee798d26', 1799068800000::bigint),
      ('0100_sinais_do_vazio', '2831f54d2febc4bc719a16e45e10e59b91f74cee4f9c2c2d95fd5413876dd34e', 1799155200000::bigint),
      ('0101_pactos_divinos', 'caed1eb835beb0a8e05fc23ca924fcc3e83d5eac8cd34273e3a2baf1d7a98d0e', 1799241600000::bigint),
      ('0102_insignias_de_membro', 'fc12be88088dd53884b35a306929f1e0813470932005d70d1d97697ebba7f240', 1799328000000::bigint),
      ('0103_avaliacoes_das_obras', '9ddd8e767d02da25b0b4b80fa065fd68ca68d45164834d86871f59582dbcd746', 1799414400000::bigint),
      ('0104_socorro_divino', 'ecc1d30be4e0975f3b8128e071feaec23d94215f99a2b7af9528b5b0a594ab9f', 1799500800000::bigint),
      ('0105_era_das_divindades', 'e6571723356be60daaca2a18e78058e0d588b7fa526a5d168036397e6a9bc7cf', 1799587200000::bigint),
      ('0106_encontros_divinos', 'b1a901d46fb652bbc0086e6687357a31165056a0d6d25223f0c4388c255b6a95', 1799673600000::bigint),
      ('0107_interferencias_celestes', '6584cb764063b21a0bbfb13311dbef7d6723a80dc0929b7a116452e2fc5ae7e6', 1799760000000::bigint),
      ('0108_divindades_por_leitura', '14ebe2d50bcce7dafa93299fdfba6bf30b461911717cabb1c9b45ac73baf8fd1', 1799846400000::bigint),
      ('0109_adiamento_alvorecer', '9fdbba9e1b321bfe28a3c765d1f6ee4d3418b0f97f27a9c00c51804ae12c7894', 1799932800000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1800019200000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0110. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>110 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0109. Nada aplicado.';
 END IF;
END $check$;
-- A transactional, rebuildable projection. Only chapter IDs are readable, under
-- the same chapter visibility check as chapter_pages. No user data is cached.
CREATE TABLE radar_private.page_counts (
  chapter_id uuid PRIMARY KEY,
  pages bigint NOT NULL CHECK (pages >= 0)
);
ALTER TABLE radar_private.page_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON radar_private.page_counts FROM PUBLIC, anon, authenticated;
GRANT SELECT (chapter_id) ON radar_private.page_counts TO authenticated;
CREATE POLICY visible_chapters ON radar_private.page_counts FOR SELECT TO authenticated
  USING (chapter_id IN (SELECT c.id FROM public.chapters c WHERE c.status='published'
    AND c.deleted_at IS NULL AND c.published_at<=now()));
-- A batch of pages changes a single counter per chapter. Deltas commute across
-- transactions. Take locks in chapter order, including moves between chapters.
CREATE FUNCTION radar_private.update_page_counts() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  change record;
  changes text;
  remaining bigint;
BEGIN
  IF TG_OP='TRUNCATE' THEN
    TRUNCATE radar_private.page_counts;
    RETURN NULL;
  END IF;
  changes := CASE TG_OP
    WHEN 'INSERT' THEN 'SELECT chapter_id, 1 AS delta FROM added'
    WHEN 'DELETE' THEN 'SELECT chapter_id, -1 AS delta FROM removed'
    ELSE 'SELECT chapter_id, 1 AS delta FROM added UNION ALL SELECT chapter_id, -1 FROM removed'
  END;
  FOR change IN EXECUTE 'SELECT chapter_id, sum(delta) AS n FROM (' || changes ||
    ') d WHERE chapter_id IS NOT NULL GROUP BY chapter_id HAVING sum(delta)<>0 ORDER BY chapter_id'
  LOOP
    IF change.n>0 THEN
      INSERT INTO radar_private.page_counts AS pc VALUES(change.chapter_id,change.n)
      ON CONFLICT (chapter_id) DO UPDATE SET pages=pc.pages+excluded.pages;
    ELSE
      UPDATE radar_private.page_counts SET pages=pages+change.n
        WHERE chapter_id=change.chapter_id RETURNING pages INTO STRICT remaining;
      IF remaining=0 THEN
        DELETE FROM radar_private.page_counts WHERE chapter_id=change.chapter_id;
      END IF;
    END IF;
  END LOOP;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION radar_private.update_page_counts() FROM PUBLIC,anon,authenticated;
-- Serialize the one-time backfill with page writers, never with normal reads.
LOCK TABLE public.chapter_pages IN SHARE ROW EXCLUSIVE MODE;
INSERT INTO radar_private.page_counts
  SELECT chapter_id,count(*) FROM public.chapter_pages WHERE chapter_id IS NOT NULL GROUP BY chapter_id;
CREATE TRIGGER pages_added AFTER INSERT ON public.chapter_pages REFERENCING NEW TABLE AS added
  FOR EACH STATEMENT EXECUTE FUNCTION radar_private.update_page_counts();
CREATE TRIGGER pages_removed AFTER DELETE ON public.chapter_pages REFERENCING OLD TABLE AS removed
  FOR EACH STATEMENT EXECUTE FUNCTION radar_private.update_page_counts();
CREATE TRIGGER pages_moved AFTER UPDATE ON public.chapter_pages REFERENCING OLD TABLE AS removed NEW TABLE AS added
  FOR EACH STATEMENT EXECUTE FUNCTION radar_private.update_page_counts();
CREATE TRIGGER pages_truncated AFTER TRUNCATE ON public.chapter_pages
  FOR EACH STATEMENT EXECUTE FUNCTION radar_private.update_page_counts();
-- Seek to the previous release instead of scanning every older chapter per result.
CREATE INDEX optimize_work_releases ON public.chapters(manga_id,published_at DESC,id)
  WHERE status='published' AND deleted_at IS NULL;
-- A delayed retry from another tab must not replace a newer checkpoint. A
-- deliberate reread carries a new timestamp even if the page number is lower.
CREATE FUNCTION radar_private.keep_newer_checkpoint() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF NEW.read_at < OLD.read_at AND OLD.read_at <= clock_timestamp() + interval '2 minutes'
    AND NEW.user_id=OLD.user_id AND NEW.manga_id=OLD.manga_id THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION radar_private.keep_newer_checkpoint() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER reading_checkpoint_order BEFORE UPDATE ON public.reading_history
  FOR EACH ROW WHEN (NEW.read_at < OLD.read_at) EXECUTE FUNCTION radar_private.keep_newer_checkpoint();
CREATE OR REPLACE FUNCTION public.library_snapshot()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH me AS (SELECT auth.uid() AS uid),
  owned_works AS (
    SELECT manga_id FROM public.favorites WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.reading_history WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.chapter_reads WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.library_entries WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.library_collection_items WHERE user_id = (SELECT uid FROM me)
  ),
  available_works AS (
    SELECT w.manga_id FROM owned_works w JOIN public.manga m ON m.id = w.manga_id
    WHERE m.published AND m.deleted_at IS NULL
  ),
  stats AS (
    SELECT w.manga_id,
      count(c.id)::integer AS total_chapters,
      count(r.chapter_id)::integer AS completed_chapters
    FROM available_works w
    LEFT JOIN public.chapters c ON c.manga_id = w.manga_id
      AND c.status = 'published' AND c.deleted_at IS NULL AND c.published_at <= now()
      AND EXISTS (SELECT 1 FROM radar_private.page_counts p WHERE p.chapter_id = c.id)
    LEFT JOIN public.chapter_reads r ON r.chapter_id = c.id AND r.user_id = (SELECT uid FROM me)
    GROUP BY w.manga_id
  ),
  work_rows AS (
    SELECT s.manga_id, s.total_chapters, s.completed_chapters,
      EXISTS (SELECT 1 FROM public.favorites f WHERE f.user_id = (SELECT uid FROM me) AND f.manga_id = s.manga_id) AS favorite,
      h.read_at AS last_read_at, h.progress AS last_progress,
      c.number AS last_chapter_number,
      e.reading_status, e.rating
    FROM stats s
    LEFT JOIN public.reading_history h ON h.user_id = (SELECT uid FROM me) AND h.manga_id = s.manga_id
    LEFT JOIN public.chapters c ON c.id = h.chapter_id AND c.status = 'published' AND c.deleted_at IS NULL AND c.published_at <= now()
    LEFT JOIN public.library_entries e ON e.user_id = (SELECT uid FROM me) AND e.manga_id = s.manga_id
  )
  SELECT jsonb_build_object(
    'works', COALESCE((SELECT jsonb_agg(to_jsonb(w)) FROM work_rows w), '[]'::jsonb),
    'collections', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) ORDER BY c.created_at DESC)
       FROM public.library_collections c WHERE c.user_id = (SELECT uid FROM me)), '[]'::jsonb),
    'items', COALESCE((SELECT jsonb_agg(jsonb_build_object('collection_id', i.collection_id, 'manga_id', i.manga_id))
       FROM public.library_collection_items i WHERE i.user_id = (SELECT uid FROM me)
       AND EXISTS (SELECT 1 FROM available_works w WHERE w.manga_id = i.manga_id)), '[]'::jsonb)
  )
  WHERE (SELECT uid FROM me) IS NOT NULL;
$$;
CREATE OR REPLACE FUNCTION public.home_overview() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
WITH me AS (SELECT auth.uid() AS uid),
visible AS MATERIALIZED (
 SELECT c.id,c.manga_id,c.number,c.published_at
 FROM public.chapters c JOIN radar_private.page_counts pc ON pc.chapter_id=c.id
 JOIN public.manga m ON m.id=c.manga_id
 WHERE m.published AND m.deleted_at IS NULL AND c.status='published'
   AND c.published_at<=now() AND c.deleted_at IS NULL
), growth AS (
 SELECT v.manga_id, sum(r.gain) AS gain
 FROM (
   SELECT chapter_id, sum(CASE WHEN read_at>=now()-interval '24 hours' THEN 1 ELSE -1 END) AS gain
   FROM public.chapter_reads WHERE read_at>=now()-interval '48 hours' AND read_at<=now()
   GROUP BY chapter_id
 ) r JOIN visible v ON v.id=r.chapter_id GROUP BY v.manga_id
), last_read AS (
 SELECT DISTINCT ON (h.manga_id) h.manga_id,h.read_at,v.number
 FROM public.reading_history h JOIN visible v ON v.id=h.chapter_id
 WHERE h.user_id=(SELECT uid FROM me) ORDER BY h.manga_id,h.read_at DESC
), ratings AS (
 SELECT manga_id,round(avg(rating),2) AS score FROM public.library_entries
 WHERE rating IS NOT NULL GROUP BY manga_id HAVING count(*)>=3
), friends AS (
 SELECT s.reader,greatest(s.since,l.friends_since,now()-interval '7 days') AS start_at
 FROM public.peer_links l CROSS JOIN me JOIN public.home_sharing s ON true
 WHERE me.uid IN(l.a,l.b) AND s.reader=CASE WHEN l.a=me.uid THEN l.b ELSE l.a END
 AND l.thread IS NOT NULL AND l.friends_since IS NOT NULL AND NOT l.block_a AND NOT l.block_b
)
SELECT jsonb_build_object(
 'sharing',EXISTS(SELECT FROM public.home_sharing WHERE reader=me.uid),
 'crates',(SELECT count(*) FROM public.user_loot_crates c WHERE c.user_id=me.uid
   AND NOT EXISTS(SELECT FROM public.loot_openings o WHERE o.crate_id=c.id)),
 'works',(SELECT coalesce(jsonb_object_agg(x.manga_id,to_jsonb(x)-'manga_id'),'{}') FROM (
   SELECT v.manga_id,max(a.art) AS art,max(a.trailer) AS trailer,coalesce(bool_or(a.exclusive),false) AS exclusive,count(*) AS total,min(v.number) AS first,
    min(v.number) FILTER(WHERE v.number>h.number) AS next,
    count(*) FILTER(WHERE v.published_at>h.read_at AND v.number>h.number) AS fresh,
    min(v.published_at) AS debut,coalesce(max(g.gain),0) AS gain,max(t.score) AS score
   FROM visible v LEFT JOIN public.home_features a USING(manga_id) LEFT JOIN last_read h USING(manga_id) LEFT JOIN growth g USING(manga_id)
    LEFT JOIN ratings t USING(manga_id) GROUP BY v.manga_id
 ) x),
 'friends',(SELECT coalesce(jsonb_agg(x),'[]') FROM (
   SELECT p.username,latest.manga_id FROM friends f JOIN public.profiles p ON p.id=f.reader
   CROSS JOIN LATERAL (SELECT v.manga_id,r.read_at FROM public.chapter_reads r
     JOIN public.chapters v ON v.id=r.chapter_id JOIN public.manga m ON m.id=v.manga_id
     JOIN radar_private.page_counts pc ON pc.chapter_id=v.id
     WHERE m.published AND m.deleted_at IS NULL AND v.status='published'
       AND v.deleted_at IS NULL AND v.published_at<=now() AND r.user_id=f.reader AND r.read_at>=f.start_at AND r.read_at<=now()
     ORDER BY r.read_at DESC LIMIT 1) latest
   ORDER BY latest.read_at DESC LIMIT 12
 ) x)
) FROM me WHERE me.uid IS NOT NULL
$$;
CREATE OR REPLACE FUNCTION radar_private.snapshot(p_month date, p_day date, p_followed boolean, p_unread boolean, p_offset integer)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  uid uuid := auth.uid();
  today date := timezone('America/Sao_Paulo', now())::date;
  month_start date := date_trunc('month', p_month::timestamp)::date;
  month_end date := (month_start + interval '1 month')::date;
  skip_rows integer := greatest(0, least(coalesce(p_offset, 0), 10000));
  result jsonb;
BEGIN
  IF uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = uid) THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501';
  END IF;
  IF month_start IS NULL OR month_start < date_trunc('month', today::timestamp)::date - interval '12 months'
    OR month_start > date_trunc('month', today::timestamp)::date + interval '3 months'
    OR (p_day IS NOT NULL AND (p_day < month_start OR p_day >= month_end)) THEN
    RAISE EXCEPTION 'invalid radar date' USING ERRCODE = '22023';
  END IF;
  WITH followed_works AS (
    SELECT manga_id FROM public.favorites WHERE user_id = uid
    UNION SELECT manga_id FROM public.library_entries WHERE user_id = uid AND reading_status IN ('reading', 'planned')
    UNION SELECT manga_id FROM public.radar_watch_preferences WHERE user_id = uid AND enabled
  ),
  eligible AS (
    SELECT c.id, c.manga_id, c.number, c.published_at,
      timezone('America/Sao_Paulo', c.published_at)::date AS release_day,
      c.published_at > now() AS scheduled,
      m.slug, m.title, m.cover_url,
      EXISTS (SELECT 1 FROM followed_works f WHERE f.manga_id = m.id) AS followed,
      EXISTS (SELECT 1 FROM public.chapter_reads r WHERE r.user_id = uid AND r.chapter_id = c.id) AS is_read
    FROM public.chapters c
    JOIN public.manga m ON m.id = c.manga_id
    WHERE c.status = 'published' AND c.deleted_at IS NULL AND m.published AND m.deleted_at IS NULL
      AND EXISTS (SELECT 1 FROM radar_private.page_counts pg WHERE pg.chapter_id = c.id)
      AND (
        (c.published_at >= (month_start::timestamp AT TIME ZONE 'America/Sao_Paulo')
          AND c.published_at < (month_end::timestamp AT TIME ZONE 'America/Sao_Paulo'))
        OR (p_day IS NULL AND c.published_at <= now())
      )
      AND (NOT coalesce(p_followed, false) OR EXISTS (SELECT 1 FROM followed_works f WHERE f.manga_id = m.id))
      AND (NOT coalesce(p_unread, false) OR (c.published_at <= now() AND NOT EXISTS (
        SELECT 1 FROM public.chapter_reads r WHERE r.user_id = uid AND r.chapter_id = c.id
      )))
  ),
  calendar AS (
    SELECT release_day::text AS day,
      count(*) FILTER (WHERE NOT scheduled)::integer AS released,
      count(*) FILTER (WHERE scheduled)::integer AS scheduled
    FROM eligible WHERE release_day >= month_start AND release_day < month_end
    GROUP BY release_day
  ),
  selected AS (
    SELECT * FROM eligible
    WHERE (p_day IS NULL AND NOT scheduled) OR release_day = p_day
  ),
  paged AS (
    SELECT * FROM selected
    ORDER BY published_at DESC, id DESC LIMIT 40 OFFSET skip_rows
  ),
  rows_with_gap AS (
    SELECT p.*,
      (NOT p.scheduled AND coalesce((
        SELECT p.published_at - c.published_at >= interval '30 days'
        FROM public.chapters c
        WHERE c.manga_id = p.manga_id AND c.status = 'published' AND c.deleted_at IS NULL
          AND c.published_at < p.published_at
          AND EXISTS (SELECT 1 FROM radar_private.page_counts pg WHERE pg.chapter_id = c.id)
        ORDER BY c.published_at DESC LIMIT 1
      ), false)) AS return_after_gap
    FROM paged p
  ),
  hot AS (
    SELECT m.id AS manga_id, m.slug, m.title, m.cover_url,
      sum(r.reads)::integer AS reads
    FROM (
      SELECT chapter_id, manga_id, count(*) AS reads FROM public.chapter_reads
      WHERE read_at >= now() - interval '7 days' AND read_at <= now()
      GROUP BY chapter_id, manga_id
    ) r
    JOIN public.chapters c ON c.id = r.chapter_id AND c.manga_id = r.manga_id
    JOIN public.manga m ON m.id = r.manga_id
    WHERE m.published AND m.deleted_at IS NULL
      AND c.status = 'published' AND c.deleted_at IS NULL AND c.published_at <= now()
      AND EXISTS (SELECT 1 FROM radar_private.page_counts pg WHERE pg.chapter_id = c.id)
    GROUP BY m.id, m.slug, m.title, m.cover_url
    ORDER BY reads DESC, m.id LIMIT 6
  )
  SELECT jsonb_build_object(
    'days', coalesce((SELECT jsonb_agg(to_jsonb(d) ORDER BY d.day) FROM calendar d), '[]'::jsonb),
    'releases', coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.published_at DESC, p.id DESC) FROM rows_with_gap p), '[]'::jsonb),
    'total', (SELECT count(*) FROM selected),
    'trending', coalesce((SELECT jsonb_agg(to_jsonb(h) ORDER BY h.reads DESC, h.manga_id) FROM hot h), '[]'::jsonb)
  ) INTO result;
  RETURN result;
END;
$$;
CREATE OR REPLACE FUNCTION radar_private.sync_notifications()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  uid uuid := auth.uid();
  inserted integer := 0;
BEGIN
  IF uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = uid) THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501';
  END IF;
  -- Concurrent tabs cannot deliver overlapping batches.
  IF NOT pg_try_advisory_xact_lock(hashtextextended('eternal-radar:' || uid::text, 0)) THEN
    RETURN 0;
  END IF;
  WITH watches AS (
    SELECT f.manga_id, f.created_at AS since
    FROM public.favorites f
    WHERE f.user_id = uid
      AND NOT EXISTS (SELECT 1 FROM public.radar_watch_preferences w WHERE w.user_id = uid AND w.manga_id = f.manga_id)
    UNION ALL
    SELECT w.manga_id, w.updated_at AS since
    FROM public.radar_watch_preferences w WHERE w.user_id = uid AND w.enabled
  ),
  candidates AS (
    SELECT c.id, c.manga_id
    FROM watches w
    JOIN public.chapters c ON c.manga_id = w.manga_id
    JOIN public.manga m ON m.id = c.manga_id
    WHERE m.published AND m.deleted_at IS NULL
      AND c.status = 'published' AND c.deleted_at IS NULL
      AND c.published_at <= now() AND c.published_at >= greatest(w.since, now() - interval '30 days')
      AND EXISTS (SELECT 1 FROM radar_private.page_counts pg WHERE pg.chapter_id = c.id)
      AND NOT EXISTS (SELECT 1 FROM public.chapter_reads r WHERE r.user_id = uid AND r.chapter_id = c.id)
      AND NOT EXISTS (SELECT 1 FROM radar_private.deliveries d WHERE d.user_id = uid AND d.chapter_id = c.id)
    ORDER BY c.published_at DESC, c.id LIMIT 200
  ),
  delivered AS (
    INSERT INTO radar_private.deliveries(user_id, chapter_id)
    SELECT uid, id FROM candidates
    ON CONFLICT (user_id, chapter_id) DO NOTHING
    RETURNING chapter_id
  ),
  grouped AS (
    SELECT c.manga_id, count(*) AS amount, max(c.number) AS last_number
    FROM delivered d JOIN public.chapters c ON c.id = d.chapter_id
    GROUP BY c.manga_id
  )
  INSERT INTO public.notifications(user_id, title, body, link)
  SELECT uid,
    CASE WHEN g.amount = 1 THEN 'Novo capítulo de ' || m.title ELSE 'Novos capítulos de ' || m.title END,
    CASE WHEN g.amount = 1 THEN 'Capítulo ' || g.last_number::text || ' disponível na Eternal.'
      ELSE g.amount::text || ' capítulos novos disponíveis.' END,
    '/obra/' || m.slug
  FROM grouped g JOIN public.manga m ON m.id = g.manga_id;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END;
$$;
-- The chapter_reads primary key already enforces (user_id,chapter_id).
CREATE OR REPLACE FUNCTION public.reading_leaderboard(p_limit integer DEFAULT 50)
RETURNS TABLE(user_id uuid, username text, display_name text, avatar_path text, avatar_url text, level integer, xp integer, chapters_read bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT p.id, p.username, p.display_name, p.avatar_path, p.avatar_url, p.level, p.xp,
         totals.chapters_read
    FROM (SELECT cr.user_id, count(*) AS chapters_read FROM public.chapter_reads cr
          GROUP BY cr.user_id) totals
    JOIN public.profiles p ON p.id=totals.user_id
   WHERE (SELECT auth.uid()) IS NOT NULL
   ORDER BY totals.chapters_read DESC, p.xp DESC, p.id ASC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
$$;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('8d025ebd7656ffaa1743c277e7c887e9984877165bba00e7363b753497eedf67',1800019200000);
NOTIFY pgrst, 'reload schema';
COMMIT;
