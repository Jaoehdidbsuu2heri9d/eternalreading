-- Eternal System V4. Execute uma vez após 0112.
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
      ('0109_adiamento_alvorecer', '9fdbba9e1b321bfe28a3c765d1f6ee4d3418b0f97f27a9c00c51804ae12c7894', 1799932800000::bigint),
      ('0110_eternal_optimize_v2', '8d025ebd7656ffaa1743c277e7c887e9984877165bba00e7363b753497eedf67', 1800019200000::bigint),
      ('0111_primeiro_alvorecer', '2e0d22504ed8a973153057dcd9d4f3fad48a7781b966fce899eeed5fa38f1e02', 1800105600000::bigint),
      ('0112_entidade_suprema', 'a615bc41959d342be43a49e28757dbb57d2a3cf1c38da7b08c171219bc4c7715', 1800192000000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1800278400000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0113. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>113 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0112. Nada aplicado.';
 END IF;
END $check$;
-- V4 is additive. V3 owns the validated total, choices, powers and chapter gate.
CREATE TABLE divinity.paths (
 uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
 steps int NOT NULL DEFAULT 0, lineage text, alignment text NOT NULL DEFAULT 'Neutro',
 studies jsonb NOT NULL DEFAULT '{}', domain text NOT NULL DEFAULT 'Observatório',
 visitors boolean NOT NULL DEFAULT false, exhibit uuid,
 fate text NOT NULL, goal int NOT NULL, fulfilled boolean NOT NULL DEFAULT false,
 mission text, objective text, last_chapter uuid, deadline date, progress int NOT NULL DEFAULT 0, contracts int NOT NULL DEFAULT 0,
 foe int NOT NULL DEFAULT 0, health int NOT NULL DEFAULT 0, slain int NOT NULL DEFAULT 0,
 voice text, reply text, revisit int, encounters int NOT NULL DEFAULT 0,
 eclipse boolean NOT NULL DEFAULT false, moon_day date, moon_reads int NOT NULL DEFAULT 0, victories int NOT NULL DEFAULT 0,
 journal text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE divinity.crowns (
 name text PRIMARY KEY, holder uuid REFERENCES auth.users ON DELETE SET NULL,
 until_day date
);
INSERT INTO divinity.crowns(name) VALUES ('Tempo'),('Espaço'),('Morte'),('Criação'),('Vazio');
CREATE UNIQUE INDEX one_crown_each ON divinity.crowns(holder);
CREATE TABLE divinity.headlines (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, owner uuid REFERENCES auth.users ON DELETE CASCADE,
 feat text NOT NULL, moment timestamptz DEFAULT now(), UNIQUE(owner,feat)
);
CREATE TABLE divinity.relics (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 label text NOT NULL, offer uuid UNIQUE, listed date, acquired date NOT NULL DEFAULT divinity.today()
);
CREATE INDEX relic_owner ON divinity.relics(owner,acquired DESC);
CREATE INDEX relic_market ON divinity.relics(listed DESC) WHERE offer IS NOT NULL;
CREATE TABLE divinity.ballots (
 week date, voter uuid REFERENCES auth.users ON DELETE CASCADE,
 vote text NOT NULL CHECK(vote IN ('Aurora','Umbra')), PRIMARY KEY(week,voter)
);
CREATE TABLE divinity.rivals (
 player uuid REFERENCES auth.users ON DELETE CASCADE, week date,
 opponent uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE, pending boolean NOT NULL,
 score int NOT NULL DEFAULT 0, settled boolean NOT NULL DEFAULT false,
 PRIMARY KEY(player,week), CHECK(player<>opponent)
);
CREATE INDEX rival_invites ON divinity.rivals(opponent,week);
DO $$ DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['paths','crowns','headlines','relics','ballots','rivals'] LOOP
  EXECUTE format('ALTER TABLE divinity.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON divinity.%I FROM PUBLIC,anon,authenticated',t);
 END LOOP;
END $$;
CREATE FUNCTION divinity.eclipse_active() RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT extract(isodow FROM divinity.today())=7
$$;
CREATE FUNCTION divinity.edict() RETURNS text LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT coalesce((SELECT vote FROM divinity.ballots WHERE week=divinity.week()-7
 GROUP BY vote ORDER BY count(*) DESC,vote LIMIT 1),'Aurora')
$$;
CREATE FUNCTION divinity.ensure_path(u uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT EXISTS(SELECT FROM divinity.paths WHERE uid=u) THEN
   INSERT INTO divinity.paths(uid,fate,goal)
   SELECT u,(ARRAY['Oráculo das Cinzas','Guardião do Limiar','Herdeiro das Marés'])[1+floor(random()*3)::int],
     total+12 FROM divinity.souls WHERE uid=u ON CONFLICT DO NOTHING;
 END IF;
END $$;
CREATE FUNCTION divinity.strength(p divinity.paths) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT (p.lineage IS NOT NULL)::int + (p.fulfilled)::int*2 + coalesce((p.reply='permitir')::int,0)
 + (p.eclipse AND divinity.eclipse_active())::int*3
 + least(3,p.contracts) + least(3,(SELECT count(*)::int FROM jsonb_each_text(p.studies) j WHERE j.value::int>=10))
 + CASE WHEN EXISTS(SELECT FROM divinity.crowns WHERE holder=p.uid AND until_day>divinity.today()) THEN 3 ELSE 0 END
$$;
-- The original roll still applies equipped techniques, V3, guards and guilds.
ALTER FUNCTION divinity.power(divinity.souls) RENAME TO power_v3;
CREATE FUNCTION divinity.power(s divinity.souls) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT divinity.power_v3(s)+coalesce((SELECT divinity.strength(p) FROM divinity.paths p WHERE p.uid=s.uid),0)
$$;
CREATE FUNCTION divinity.walk(u uuid,w uuid,chapter uuid,attack jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE p divinity.paths; s divinity.souls; d date:=divinity.today(); eclipse boolean:=divinity.eclipse_active();
 notes text[]:='{}'; genre text; n int; schools text[]:='{}'; rewards text[]:='{}'; bonus_xp int:=0; hit int; feat text; reward text; ruler text; crown text;
BEGIN
 SELECT * INTO STRICT s FROM divinity.souls WHERE uid=u;
 PERFORM divinity.ensure_path(u);
 SELECT * INTO STRICT p FROM divinity.paths WHERE uid=u FOR UPDATE;
 p.steps:=p.steps+1;
 SELECT name INTO crown FROM divinity.crowns WHERE holder=u AND until_day>d;
 UPDATE divinity.rivals SET score=score+1 WHERE player=u AND week=divinity.week() AND NOT pending;
 FOR genre IN SELECT DISTINCT CASE
   WHEN lower(g.name) LIKE '%romance%' THEN 'Encantamento'
   WHEN lower(g.name) ~ 'murim|marciais' THEN 'Energia interna'
   WHEN lower(g.name) LIKE '%fantas%' THEN 'Mana'
   WHEN lower(g.name) ~ 'terror|horror' THEN 'Sanidade'
   WHEN lower(g.name) ~ 'ação|acao|action' THEN 'Força'
   WHEN lower(g.name) LIKE '%regress%' THEN 'Manipulação temporal'
   ELSE 'Percepção' END
   FROM public.manga_genres m JOIN public.genres g ON g.id=m.genre_id WHERE m.manga_id=w
 LOOP
   schools:=array_append(schools,genre);
   n:=coalesce((p.studies->>genre)::int,0)+1;
   p.studies:=p.studies||jsonb_build_object(genre,n);
   IF n=10 THEN notes:=array_append(notes,genre||' despertou em você.'); END IF;
 END LOOP;
 IF p.steps=1 THEN notes:=array_append(notes,'Ouço seus passos. Deixei uma profecia para você.'); END IF;
 IF p.lineage IS NULL AND s.total>=5 AND (random()<0.25 OR p.steps>=12) THEN
   p.lineage:=(ARRAY['Humano primordial','Dragão ancestral','Demônio superior','Serafim caído','Vampiro verdadeiro','Entidade desconhecida'])[1+floor(random()*6)::int];
   notes:=array_append(notes,'O sangue respondeu. Sua linhagem é '||p.lineage||'.');
 END IF;
 IF p.mission IS NOT NULL AND d>=p.deadline THEN
   notes:=array_append(notes,'O contrato expirou. A constelação recolheu o selo.');
   p.mission:=NULL; p.progress:=0;
 END IF;
 IF p.mission IS NULL AND p.steps%7=1 THEN
   -- Offer a contextual objective only when it is actually playable.
   p.objective:=NULL; p.last_chapter:=NULL;
   IF attack->>'skill' IS NOT NULL AND (attack->>'hp')::int>0 AND p.steps%2=0 THEN
     p.mission:='Tigre de Cobalto'; p.objective:=attack->>'skill';
   ELSE
    SELECT final.id,m.title INTO p.last_chapter,p.objective
     FROM public.library_entries l JOIN public.manga m ON m.id=l.manga_id
     CROSS JOIN LATERAL (SELECT c.id FROM public.chapters c WHERE c.manga_id=m.id
       AND c.status='published' AND c.deleted_at IS NULL AND c.published_at<=now()
       ORDER BY c.number DESC,c.id LIMIT 1) final
     WHERE l.user_id=u AND l.reading_status IN ('paused','dropped') AND m.status='completed'
       AND m.published AND m.deleted_at IS NULL
       AND NOT EXISTS(SELECT FROM public.chapter_reads WHERE user_id=u AND chapter_id=final.id)
     ORDER BY l.updated_at DESC LIMIT 1;
    IF p.last_chapter IS NOT NULL AND p.steps%2=1 THEN p.mission:='Baleia de Ossos';
    ELSE
     p.last_chapter:=NULL; p.objective:=NULL;
     p.mission:=(ARRAY['Falcão de Âmbar','Lobo Errante','Lebre de Vidro','Corvo sem Sombra','Serpente do Meridiano'])[1+floor(random()*5)::int];
    END IF;
   END IF;
   p.deadline:=d+CASE WHEN crown='Tempo' THEN 9 ELSE 7 END; p.progress:=0;
   notes:=array_append(notes,p.mission||' ofereceu um contrato de '||(p.deadline-d)||' dias.');
 ELSIF p.mission IS NOT NULL THEN
   IF p.mission='Falcão de Âmbar'
    OR (p.mission='Tigre de Cobalto' AND attack->>'skill'=p.objective AND (attack->>'hp')::int=0)
    OR (p.mission='Baleia de Ossos' AND chapter=p.last_chapter)
    OR (p.mission='Lobo Errante' AND schools && ARRAY['Força','Energia interna','Sanidade'])
    OR (p.mission='Lebre de Vidro' AND schools && ARRAY['Encantamento','Mana','Manipulação temporal'])
    OR (p.mission='Corvo sem Sombra' AND 'Sanidade'=ANY(schools))
    OR (p.mission='Serpente do Meridiano' AND w IS NOT NULL AND
        NOT EXISTS(SELECT FROM public.chapter_reads WHERE user_id=u AND manga_id=w OFFSET 1))
   THEN p.progress:=p.progress+CASE WHEN crown='Espaço' THEN 2 ELSE 1 END; END IF;
   IF p.progress>=(CASE p.mission WHEN 'Tigre de Cobalto' THEN 1 WHEN 'Baleia de Ossos' THEN 1 WHEN 'Falcão de Âmbar' THEN 10 WHEN 'Corvo sem Sombra' THEN 30 ELSE 5 END) THEN
     p.contracts:=p.contracts+1; bonus_xp:=bonus_xp+50; rewards:=array_append(rewards,'Selo de '||p.mission);
     notes:=array_append(notes,'Contrato cumprido. '||p.mission||' reconheceu seu feito.');
     p.mission:=NULL; p.progress:=0;
   END IF;
 END IF;
 IF p.steps%6=0 THEN
   bonus_xp:=bonus_xp+CASE WHEN crown='Criação' THEN 20 ELSE 10 END;
   notes:=array_append(notes,CASE WHEN p.progress>0 THEN 'O Falcão de Âmbar admira sua disciplina.'
    WHEN p.reply='resistir' THEN 'O Corvo sem Sombra aplaude sua resistência.'
    WHEN p.slain>0 THEN 'O Lobo Errante fareja o sangue de sua última caça.'
    ELSE 'A Lebre de Vidro acompanha sua jornada.' END);
 END IF;
 IF p.health=0 AND p.steps>=3 AND (p.foe=0 OR p.steps%5=0) THEN
   p.foe:=p.foe+1; p.health:=30+10*p.foe;
   notes:=array_append(notes,'Seu reflexo atravessou o espelho. Uma caçada pessoal começou.');
 ELSIF p.health>0 THEN
   hit:=10+least(10,divinity.power(s))+CASE WHEN p.alignment IN ('Vilão','Anti-herói') THEN 3 ELSE 0 END;
   hit:=least(hit+CASE WHEN crown='Morte' THEN 5 WHEN crown='Vazio' AND p.health<=(30+10*p.foe)/4 THEN p.health ELSE 0 END,p.health);
   p.health:=p.health-hit;
   IF p.health=0 THEN
     p.slain:=p.slain+1; bonus_xp:=bonus_xp+25;
     rewards:=array_append(rewards,CASE WHEN eclipse THEN 'Garra do dragão lunar' ELSE 'Fragmento do espelho' END);
     notes:=array_append(notes,'O espelho se partiu. Seu reflexo foi derrotado.');
   END IF;
 END IF;
 IF eclipse AND NOT p.eclipse THEN
   p.eclipse:=true; notes:=array_append(notes,'Eclipse · A serpente astral concedeu Corte Lunar. +3 de poder aos domingos.');
 END IF;
 IF eclipse THEN
   p.moon_reads:=CASE WHEN p.moon_day=d THEN p.moon_reads+1 ELSE 1 END;
   p.moon_day:=d;
 END IF;
 IF eclipse AND p.moon_reads%5=0 THEN
   IF divinity.edict()='Aurora' THEN bonus_xp:=bonus_xp+15; ELSE rewards:=array_append(rewards,'Flor da noite eterna'); END IF;
 END IF;
 FOREACH reward IN ARRAY rewards LOOP
   INSERT INTO divinity.relics(owner,label) VALUES(u,reward);
   notes:=array_append(notes,'Relíquia obtida · '||reward);
 END LOOP;
 IF p.voice IS NULL AND p.steps>=4 AND (p.revisit IS NULL OR p.steps>=p.revisit) AND
   (random()<0.15 OR p.steps>=coalesce(p.revisit,4)+6) THEN
   p.voice:=CASE WHEN p.reply='resistir' AND p.encounters>1 THEN 'Nossas vozes já se cruzaram '||p.encounters||' vezes. Que nome devo usar para que me escute?'
     WHEN p.reply='resistir' THEN 'Você achou que eu esqueceria sua recusa? Desta vez, trouxe seu reflexo.'
     WHEN p.reply='permitir' THEN 'Você abriu a porta uma vez. Posso ficar mais um pouco?'
     WHEN EXISTS(SELECT FROM anomaly.events e JOIN anomaly.contributions a ON a.encounter=e.id WHERE e.supreme AND e.hp=0 AND a.uid=u)
       THEN 'Você ouviu minha morte, mas nunca encontrou meu corpo. — Nêmesis'
     WHEN cardinality(s.declined)>0 THEN 'Você já recusou um deus. Vai recusar a mim também?'
     ELSE 'Há uma segunda presença no seu corpo. Posso assumir o controle?' END;
   p.voice:=coalesce((SELECT username||', ' FROM public.profiles WHERE id=u),'')||p.voice;
   notes:=array_append(notes,'Tentativa de possessão · '||p.voice);
 END IF;
 p.alignment:=CASE WHEN p.fulfilled AND p.encounters>=3 THEN 'Transcendente'
   WHEN p.encounters>=2 AND p.reply='permitir' AND s.affinity>0 THEN 'Caótico'
   WHEN p.reply='permitir' THEN 'Vilão' WHEN p.reply='resistir' AND s.affinity<0 THEN 'Anti-herói'
   WHEN p.reply='resistir' OR s.affinity>0 THEN 'Herói' WHEN s.affinity<0 THEN 'Anti-herói' ELSE 'Neutro' END;
 IF NOT p.fulfilled AND s.total>=p.goal AND p.slain>=1 THEN
   p.fulfilled:=true; feat:='cumpriu a profecia de '||p.fate;
   INSERT INTO divinity.headlines(owner,feat) VALUES(u,feat) ON CONFLICT DO NOTHING;
   feat:=NULL;
   notes:=array_append(notes,'Seu verdadeiro nome foi revelado · '||p.fate);
 END IF;
 IF p.fulfilled AND p.steps%5=0 AND (random()<0.20 OR p.steps%30=0) THEN
   SELECT name INTO ruler FROM divinity.crowns WHERE (holder IS NULL OR until_day<=d)
     AND NOT EXISTS(SELECT FROM divinity.crowns WHERE holder=u AND until_day>d)
     ORDER BY random() LIMIT 1 FOR UPDATE SKIP LOCKED;
   IF FOUND THEN
     UPDATE divinity.crowns SET holder=NULL WHERE holder=u;
     UPDATE divinity.crowns SET holder=u,until_day=d+7 WHERE name=ruler;
     feat:='herdou a Autoridade de '||ruler; notes:=array_append(notes,feat);
   END IF;
 END IF;
 IF feat IS NOT NULL THEN
   INSERT INTO divinity.headlines(owner,feat) VALUES(u,feat) ON CONFLICT DO NOTHING;
 END IF;
 IF bonus_xp>0 THEN
   UPDATE public.profiles SET xp=profiles.xp+bonus_xp,level=greatest(level,floor(sqrt((profiles.xp+bonus_xp)/100.0))::int+1) WHERE id=u;
   notes:=array_append(notes,'Patrocínio · +'||bonus_xp||' XP');
 END IF;
 UPDATE divinity.paths SET steps=p.steps,lineage=p.lineage,studies=p.studies,alignment=p.alignment,
   mission=p.mission,objective=p.objective,last_chapter=p.last_chapter,deadline=p.deadline,progress=p.progress,contracts=p.contracts,foe=p.foe,
   health=p.health,slain=p.slain,voice=p.voice,eclipse=p.eclipse,fulfilled=p.fulfilled,
   moon_day=p.moon_day,moon_reads=p.moon_reads,journal=(notes||journal)[1:24] WHERE uid=u;
 RETURN jsonb_build_object('notes',notes,'voice',p.voice,'damage',hit,'hp',p.health);
END $$;
-- Preserve the 0105 validation path. Use the server's actual attack and chapter,
-- never client-supplied counters. A V4 failure cannot discard a V3 reward.
CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; w uuid; u uuid:=auth.uid(); signal jsonb;
BEGIN
 result:=divinity.confirm_before_divinity(p_chapter);
 IF result->>'valid'='true' AND result->>'chapter_added'='true' THEN
   BEGIN
    SELECT manga_id INTO w FROM public.chapter_reads WHERE user_id=u AND chapter_id=p_chapter;
    IF FOUND THEN
      signal:=divinity.advance(u,w);
      BEGIN
       signal:=signal||jsonb_build_object('living',divinity.walk(u,w,p_chapter,result->'anomaly_hit'));
      EXCEPTION WHEN OTHERS THEN RAISE WARNING 'V4 deferred (%)',SQLSTATE;
      END;
      result:=result||jsonb_build_object('divinity',signal);
    END IF;
   EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Divinity deferred (%)',SQLSTATE;
   END;
 END IF;
 RETURN result;
END $$;
-- Piggyback public announcements on the existing authenticated status poll.
ALTER FUNCTION public.eternal_anomaly(int) RENAME TO status_v3;
ALTER FUNCTION public.status_v3(int) SET SCHEMA divinity;
REVOKE ALL ON FUNCTION divinity.status_v3(int) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.eternal_anomaly(p_claim int DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 result:=divinity.status_v3(p_claim);
 RETURN result||jsonb_build_object('eclipse',divinity.eclipse_active(),'headline',
   (SELECT jsonb_build_object('id',h.id,'text',p.username||' '||h.feat)
    FROM divinity.headlines h JOIN public.profiles p ON p.id=h.owner
    WHERE h.moment>now()-interval '15 minutes' ORDER BY h.id DESC LIMIT 1));
END $$;
REVOKE ALL ON FUNCTION public.eternal_anomaly(int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_anomaly(int) TO authenticated;
CREATE FUNCTION divinity.friends(u uuid) RETURNS TABLE(friend uuid) LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN a=u THEN b ELSE a END FROM public.peer_links
 WHERE (a=u OR b=u) AND thread IS NOT NULL AND NOT block_a AND NOT block_b
$$;
CREATE FUNCTION divinity.realm(u uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT jsonb_build_object('name',f.username,'domain',p.domain,'stage',least(5,1+p.steps/15),
 'lineage',p.lineage,'alignment',p.alignment,'relic',r.label,'victories',p.victories)
 FROM divinity.paths p JOIN public.profiles f ON f.id=p.uid
 LEFT JOIN divinity.relics r ON r.owner=p.uid AND r.id=p.exhibit WHERE p.uid=u
$$;
CREATE FUNCTION divinity.trader(u uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT EXISTS(SELECT FROM auth.users WHERE id=u AND created_at<=now()-interval '7 days')
 AND EXISTS(SELECT FROM divinity.paths WHERE uid=u AND steps>=50)
 AND (SELECT count(*) FROM (SELECT DISTINCT read_on FROM public.chapter_reads WHERE user_id=u LIMIT 5) d)=5
$$;
CREATE FUNCTION divinity.trade(u uuid,action text,item uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r divinity.relics; d date:=divinity.today(); ref text;
BEGIN
 IF action='display' THEN
  UPDATE divinity.paths SET exhibit=item WHERE uid=u AND (item IS NULL OR EXISTS(
   SELECT FROM divinity.relics WHERE owner=u AND id=item AND offer IS NULL));
  IF NOT FOUND THEN RAISE EXCEPTION 'Relíquia indisponível'; END IF;
  RETURN;
 END IF;
 IF action='withdraw' THEN
  UPDATE divinity.relics SET offer=NULL,listed=NULL WHERE id=item AND owner=u AND offer IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Oferta encerrada'; END IF;
  RETURN;
 END IF;
 IF NOT divinity.trader(u) THEN RAISE EXCEPTION 'Mercado bloqueado'; END IF;
 IF action='sell' THEN
  IF (SELECT count(*) FROM divinity.relics WHERE owner=u AND offer IS NOT NULL)>=3 THEN RAISE EXCEPTION 'Limite de três ofertas'; END IF;
  UPDATE divinity.relics SET offer=gen_random_uuid(),listed=d WHERE id=item AND owner=u AND offer IS NULL AND acquired<d;
  IF NOT FOUND THEN RAISE EXCEPTION 'Aguarde até amanhã ou atualize as ofertas'; END IF;
  UPDATE divinity.paths SET exhibit=NULL WHERE uid=u AND exhibit=item;
  RETURN;
 END IF;
 SELECT * INTO r FROM divinity.relics WHERE offer=item FOR UPDATE;
 IF NOT FOUND OR u=r.owner OR NOT divinity.trader(r.owner) THEN RAISE EXCEPTION 'Oferta indisponível'; END IF;
 ref:='relic:'||item;
 IF public.coins_apply(u,-10,'purchase','Relíquia · '||r.label,ref||':buy',NULL,u) IS NULL THEN RAISE EXCEPTION 'Compra repetida'; END IF;
 IF public.coins_apply(r.owner,10,'event','Venda · '||r.label,ref||':sell',NULL,r.owner) IS NULL THEN RAISE EXCEPTION 'Venda repetida'; END IF;
 UPDATE divinity.relics SET owner=u,acquired=d,offer=NULL,listed=NULL WHERE id=r.id;
END $$;
CREATE FUNCTION divinity.rival(u uuid,action text,target uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE wk date:=divinity.week(); r divinity.rivals; other int;
BEGIN
 IF action='settle' THEN
  SELECT * INTO r FROM divinity.rivals WHERE player=u AND week<wk AND NOT pending AND NOT settled ORDER BY week LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Sem resultado pendente'; END IF;
  SELECT score INTO STRICT other FROM divinity.rivals WHERE player=r.opponent AND week=r.week;
  UPDATE divinity.rivals SET settled=true WHERE player=u AND week=r.week;
  IF r.score>other THEN
   UPDATE divinity.paths SET victories=victories+1 WHERE uid=u;
   INSERT INTO divinity.relics(owner,label) VALUES(u,'Laurel dos rivais');
  END IF;
  RETURN;
 END IF;
 IF target IS NULL OR target=u THEN RAISE EXCEPTION 'Escolha um amigo'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(least(u,target)::text,113));
 PERFORM pg_advisory_xact_lock(hashtextextended(greatest(u,target)::text,113));
 IF action='cancel' THEN
   DELETE FROM divinity.rivals WHERE week=wk AND pending AND
     ((player=u AND opponent=target) OR (player=target AND opponent=u));
   RETURN;
 END IF;
 IF NOT EXISTS(SELECT FROM divinity.friends(u) WHERE friend=target) THEN RAISE EXCEPTION 'Amizade necessária'; END IF;
 IF action='invite' THEN
   IF EXISTS(SELECT FROM divinity.rivals WHERE player=target AND week=wk) THEN RAISE EXCEPTION 'Amigo já em disputa'; END IF;
   INSERT INTO divinity.rivals(player,opponent,week,pending) VALUES(u,target,wk,true);
 ELSE
   UPDATE divinity.rivals SET pending=false WHERE player=target AND opponent=u AND week=wk AND pending;
   IF NOT FOUND THEN RAISE EXCEPTION 'Convite indisponível'; END IF;
   INSERT INTO divinity.rivals(player,opponent,week,pending) VALUES(u,target,wk,false);
   DELETE FROM divinity.rivals WHERE opponent IN (u,target) AND week=wk AND pending;
 END IF;
END $$;
CREATE FUNCTION public.living_system(op text DEFAULT 'hub',arg text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); p divinity.paths; d date:=divinity.today(); wk date:=divinity.week();
 visit jsonb; total_read int; target uuid; msg text;
BEGIN
 IF u IS NULL OR NOT EXISTS(SELECT FROM public.profiles WHERE id=u) THEN RAISE EXCEPTION 'Login necessário'; END IF;
 PERFORM divinity.init(u);
 PERFORM divinity.ensure_path(u);
 IF op NOT IN ('hub','visit') THEN
  SELECT * INTO STRICT p FROM divinity.paths WHERE uid=u FOR UPDATE;
  IF op='answer' AND p.voice IS NOT NULL AND arg IN ('resistir','permitir') THEN
   msg:=CASE WHEN arg='permitir' THEN 'A voz habita em você. +1 de poder.' ELSE 'Você protegeu sua vontade. A voz se retirou.' END;
   UPDATE divinity.paths SET voice=NULL,reply=arg,revisit=steps+12,encounters=encounters+1,
     alignment=CASE WHEN arg='permitir' THEN 'Vilão' ELSE 'Herói' END,journal=(ARRAY[msg]||journal)[1:24] WHERE uid=u;
  ELSIF op='build' AND arg IN ('Observatório','Templo','Castelo','Reino') THEN
   IF p.steps<(CASE arg WHEN 'Reino' THEN 45 WHEN 'Castelo' THEN 30 WHEN 'Templo' THEN 15 ELSE 0 END) THEN RAISE EXCEPTION 'Domínio bloqueado'; END IF;
   UPDATE divinity.paths SET domain=arg WHERE uid=u;
  ELSIF op='privacy' AND arg IN ('open','close') THEN
   UPDATE divinity.paths SET visitors=(arg='open') WHERE uid=u;
  ELSIF op='vote' AND p.fulfilled THEN
   INSERT INTO divinity.ballots VALUES(wk,u,arg);
  ELSIF op IN ('sell','buy','display','withdraw') THEN PERFORM divinity.trade(u,op,arg::uuid);
  ELSIF op IN ('invite','accept','cancel','settle') THEN PERFORM divinity.rival(u,op,arg::uuid);
  ELSE RAISE EXCEPTION 'Decisão indisponível'; END IF;
 ELSIF op='visit' THEN
  target:=arg::uuid;
  IF NOT EXISTS(SELECT FROM divinity.friends(u) JOIN divinity.paths ON uid=friend WHERE friend=target AND visitors) THEN
   RAISE EXCEPTION 'Visita indisponível';
  END IF;
  visit:=divinity.realm(target);
 END IF;
 SELECT * INTO STRICT p FROM divinity.paths WHERE uid=u;
 SELECT total INTO total_read FROM divinity.souls WHERE uid=u;
 RETURN jsonb_build_object(
  'path',to_jsonb(p)-'uid'-'last_chapter','total',total_read,'bonus',divinity.strength(p),'day',d,
  'eclipse',divinity.eclipse_active(),'edict',divinity.edict(),'realm',divinity.realm(u),'visit',visit,
  'crowns',(SELECT jsonb_agg(jsonb_build_object('name',c.name,'owner',f.username,'until',c.until_day,'mine',c.holder=u AND c.until_day>d) ORDER BY c.name)
   FROM divinity.crowns c LEFT JOIN public.profiles f ON f.id=c.holder AND c.until_day>d),
  'news',(SELECT jsonb_agg(x) FROM (SELECT f.username AS name,h.feat FROM divinity.headlines h JOIN public.profiles f ON f.id=h.owner ORDER BY h.id DESC LIMIT 12)x),
  'vote',(SELECT vote FROM divinity.ballots WHERE voter=u AND week=wk),
  'votes',(SELECT jsonb_object_agg(vote,n) FROM (SELECT vote,count(*) n FROM divinity.ballots WHERE week=wk GROUP BY vote)x),
  'trade',divinity.trader(u),
  'items',(SELECT jsonb_agg(x) FROM (SELECT id,label,offer,acquired FROM divinity.relics WHERE owner=u ORDER BY (offer IS NOT NULL) DESC,acquired DESC,id LIMIT 100)x),
  'market',(SELECT jsonb_agg(x) FROM (SELECT offer,label,f.username AS seller FROM divinity.relics r JOIN public.profiles f ON f.id=r.owner WHERE offer IS NOT NULL AND owner<>u ORDER BY listed DESC,offer LIMIT 50)x),
  'friends',(SELECT jsonb_agg(x) FROM (SELECT friend AS id,f.username AS name,coalesce(a.visitors,false) AS open,
    EXISTS(SELECT FROM divinity.rivals WHERE player=friend AND opponent=u AND week=wk AND pending) AS invited
    FROM divinity.friends(u) JOIN public.profiles f ON f.id=friend LEFT JOIN divinity.paths a ON a.uid=friend ORDER BY invited DESC,name LIMIT 100)x),
  'duels',(SELECT jsonb_agg(x) FROM (SELECT r.week,r.opponent,f.username AS name,r.pending,r.score,b.score AS other,r.week=wk AS current_week,r.settled
   FROM divinity.rivals r JOIN public.profiles f ON f.id=r.opponent LEFT JOIN divinity.rivals b ON b.player=r.opponent AND b.week=r.week AND b.opponent=u
   WHERE r.player=u AND (r.week=wk OR NOT r.pending) ORDER BY r.week DESC LIMIT 12)x));
END $$;
REVOKE ALL ON FUNCTION public.living_system(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.living_system(text,text) TO authenticated;
REVOKE ALL ON FUNCTION divinity.eclipse_active(),divinity.edict(),divinity.ensure_path(uuid),
 divinity.strength(divinity.paths),divinity.power(divinity.souls),divinity.walk(uuid,uuid,uuid,jsonb),
 divinity.friends(uuid),divinity.realm(uuid),divinity.trader(uuid),
 divinity.trade(uuid,text,uuid),divinity.rival(uuid,text,uuid) FROM PUBLIC,anon,authenticated;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('73b291d150d680721a5b786548ea2b399b83624e53792a66caa1893bc016caa9',1800278400000);
NOTIFY pgrst, 'reload schema';
COMMIT;
