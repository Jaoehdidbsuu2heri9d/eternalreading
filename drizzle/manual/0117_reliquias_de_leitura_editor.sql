-- Relíquias e técnicas. Execute uma vez após 0116.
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
      ('0112_entidade_suprema', 'a615bc41959d342be43a49e28757dbb57d2a3cf1c38da7b08c171219bc4c7715', 1800192000000::bigint),
      ('0113_sistema_vivo', '73b291d150d680721a5b786548ea2b399b83624e53792a66caa1893bc016caa9', 1800278400000::bigint),
      ('0114_soberanias', '8a9f237d302e477cb2fc97e7653223b01fe80326879965509c360f463bd377f3', 1800364800000::bigint),
      ('0115_constelacao_criador', '617f4afd8a1296279758883c2715540ce3ba7f9b7e9e2cb95b305ca1e00472d8', 1800451200000::bigint),
      ('0116_mercado_e_asas', '73c894fcdc07535fcb1eb5067bbcebcda10a0dcaab2064b0844a4e0aedf2b1ca', 1800537600000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1800624000000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0117. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>117 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0116. Nada aplicado.';
 END IF;
END $check$;
-- A single exhibited relic grants a passive. Older decorations keep their identity.
CREATE TABLE divinity.artifacts (
 n int PRIMARY KEY, label text NOT NULL UNIQUE, rarity text NOT NULL, technique text NOT NULL,
 power int NOT NULL, period int NOT NULL CHECK(period>0)
);
ALTER TABLE divinity.artifacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON divinity.artifacts FROM PUBLIC,anon,authenticated;
INSERT INTO divinity.artifacts VALUES
 (1,'Amuleto do Leitor Suado','Comum','Segundo fôlego',3,1),
 (2,'Pena do Escriba','Comum','Linha de corte',6,2),
 (3,'Luva do Aprendiz','Comum','Punho de pedra',10,3),
 (4,'Lanterna do Vigia','Comum','Facho lunar',4,1),
 (5,'Moeda do Andarilho','Comum','Cara ou coroa',8,2),
 (6,'Chave da Biblioteca','Comum','Página selada',15,4),
 (7,'Gume da Tempestade','Rara','Raio duplo',12,2),
 (8,'Dente do Lobo Branco','Rara','Mordida glacial',6,1),
 (9,'Máscara do Corvo','Rara','Emboscada',20,3),
 (10,'Cálice do Oráculo','Rara','Profecia',32,5),
 (11,'Olho do Basilisco','Rara','Petrificar',24,4),
 (12,'Asas de Mercúrio','Épica','Corte celeste',9,1),
 (13,'Ampulheta Rubra','Épica','Tempo partido',19,2),
 (14,'Rosa do Abismo','Épica','Jardim de espinhos',30,3),
 (15,'Sino da Ruptura','Épica','Ressonância',40,4),
 (16,'Escama do Rei Dragão','Lendária','Sopro imperial',13,1),
 (17,'Coroa da Estrela Morta','Lendária','Supernova',65,5),
 (18,'Espada do Amanhecer','Lendária','Primeira luz',27,2),
 (19,'Coração do Vazio','Mítica','Colapso',48,3),
 (20,'Última Página da Eternidade','Mítica','Reescrever o destino',16,1);
ALTER TABLE divinity.paths ADD COLUMN relic_due int NOT NULL DEFAULT 0;
ALTER TABLE divinity.relics ADD COLUMN art text REFERENCES system_v2.catalog(code);
CREATE UNIQUE INDEX listed_art ON divinity.relics(owner,art) WHERE art IS NOT NULL;
ALTER FUNCTION divinity.walk(uuid,uuid,uuid,jsonb) RENAME TO walk_before_relics;
CREATE FUNCTION divinity.walk(u uuid,w uuid,chapter uuid,attack jsonb) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; countdown int; roll int; pick int; prize divinity.artifacts;
BEGIN
 result:=divinity.walk_before_relics(u,w,chapter,attack);
 BEGIN
  SELECT relic_due-steps INTO STRICT countdown FROM divinity.paths WHERE uid=u;
  IF countdown<=0 OR random()<0.08 THEN
   roll:=floor(random()*100)::int;
   pick:=CASE WHEN countdown<0 THEN 1
      WHEN roll<50 THEN 1+floor(random()*6)::int
      WHEN roll<80 THEN 7+floor(random()*5)::int
      WHEN roll<94 THEN 12+floor(random()*4)::int
      WHEN roll<99 THEN 16+floor(random()*3)::int
      ELSE 19+floor(random()*2)::int END;
   SELECT * INTO STRICT prize FROM divinity.artifacts WHERE n=pick;
   INSERT INTO divinity.relics(owner,label) VALUES(u,prize.label);
   UPDATE divinity.paths SET relic_due=steps+12,journal=(ARRAY['Relíquia · '||prize.label]||journal)[1:24] WHERE uid=u;
   result:=result||jsonb_build_object('artifact',to_jsonb(prize));
  END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Relic drop deferred (%)',SQLSTATE;
 END;
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION divinity.strength(p divinity.paths) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT divinity.strength_before_origin(p)+divinity.creator_bonus(p)+
 CASE WHEN p.exhibit IS NULL THEN 0 ELSE coalesce((
   SELECT a.power FROM divinity.relics r JOIN divinity.artifacts a ON a.label=r.label
   WHERE r.id=p.exhibit AND r.owner=p.uid AND r.offer IS NULL AND (p.steps+1)%a.period=0
 ),0) END
$$;
REVOKE ALL ON FUNCTION divinity.walk(uuid,uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated;
-- Only unbound, ordinary techniques. Keep the skill until the sale commits.
CREATE VIEW divinity.tradable_arts AS
 SELECT code,label,stat,boost FROM system_v2.catalog WHERE bundle IS NULL
 AND kind IN ('active','passive','ultimate') AND school IS NOT NULL AND goal<2147483647
 AND code ~ '^(monarch|assassin|paladin|mage|necromancer)-[0-9]+$';
REVOKE ALL ON divinity.tradable_arts FROM PUBLIC,anon,authenticated;
CREATE FUNCTION divinity.unlist_art() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 DELETE FROM divinity.relics WHERE owner=NEW.owner_id AND art IS NOT NULL
  AND (art=ANY(NEW.equipped) OR NEW.learned->>art IS DISTINCT FROM '1');
 RETURN NEW;
END $$;
CREATE TRIGGER unlist_art AFTER UPDATE OF learned,equipped ON system_v2.heroes
 FOR EACH ROW WHEN (OLD.learned IS DISTINCT FROM NEW.learned OR OLD.equipped IS DISTINCT FROM NEW.equipped)
 EXECUTE FUNCTION divinity.unlist_art();
CREATE FUNCTION divinity.list_art(u uuid,k text,quote int) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT divinity.trader(u) OR quote IS NULL OR quote NOT BETWEEN 1 AND 30000 THEN RAISE EXCEPTION 'Confira o preço e os requisitos'; END IF;
 IF (SELECT count(*) FROM divinity.relics WHERE owner=u AND offer IS NOT NULL)>=3 THEN RAISE EXCEPTION 'Limite de três ofertas'; END IF;
 INSERT INTO divinity.relics(owner,label,art,offer,listed,price)
 SELECT u,a.label,k,gen_random_uuid(),divinity.today(),quote FROM divinity.tradable_arts a
 JOIN system_v2.heroes h ON h.owner_id=u WHERE a.code=k AND h.learned->>k='1' AND NOT k=ANY(h.equipped)
 FOR UPDATE OF h;
 IF NOT FOUND THEN RAISE EXCEPTION 'Escolha uma habilidade comum de nível 1 fora do equipamento'; END IF;
END $$;
ALTER FUNCTION divinity.trade(uuid,text,uuid,int) RENAME TO trade_item;
CREATE FUNCTION divinity.trade(u uuid,action text,item uuid,quote int) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r divinity.relics;
BEGIN
 IF action='withdraw' THEN
   DELETE FROM divinity.relics WHERE owner=u AND id=item AND art IS NOT NULL;
   IF FOUND THEN RETURN; END IF;
 ELSIF action='buy' THEN
   SELECT * INTO r FROM divinity.relics WHERE offer=item AND art IS NOT NULL;
   IF FOUND THEN
     IF r.owner=u THEN RAISE EXCEPTION 'Oferta própria'; END IF;
     INSERT INTO system_v2.heroes(owner_id) VALUES(u) ON CONFLICT DO NOTHING;
     PERFORM 1 FROM system_v2.heroes WHERE owner_id IN (u,r.owner) ORDER BY owner_id FOR UPDATE;
     IF EXISTS(SELECT FROM system_v2.heroes WHERE owner_id=u AND learned ? r.art)
       OR EXISTS(SELECT FROM system_v2.drops WHERE owner_id=u AND accepted_at IS NULL AND contents @> jsonb_build_array(jsonb_build_object('code',r.art)))
       THEN RAISE EXCEPTION 'Você já tem esta habilidade ou uma descoberta pendente'; END IF;
     PERFORM divinity.trade_item(u,action,item,quote);
     DELETE FROM divinity.relics WHERE id=r.id AND owner=u;
     UPDATE system_v2.heroes SET learned=learned-r.art,revision=revision+1
       WHERE owner_id=r.owner AND learned->>r.art='1' AND NOT r.art=ANY(equipped);
     IF NOT FOUND THEN RAISE EXCEPTION 'Oferta encerrada'; END IF;
     UPDATE system_v2.heroes SET learned=learned||jsonb_build_object(r.art,1),revision=revision+1 WHERE owner_id=u;
     RETURN;
   END IF;
 END IF;
 PERFORM divinity.trade_item(u,action,item,quote);
END $$;
REVOKE ALL ON FUNCTION divinity.trade(uuid,text,uuid,int),divinity.list_art(uuid,text,int),divinity.unlist_art() FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.living_system(op text DEFAULT 'hub',arg text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); p divinity.paths; d date:=divinity.today(); wk date:=divinity.week();
 visit jsonb; total_read int; target uuid; msg text;
BEGIN
 IF u IS NULL OR NOT EXISTS(SELECT FROM public.profiles WHERE id=u) THEN RAISE EXCEPTION 'Login necessário'; END IF;
 PERFORM divinity.init(u);
 PERFORM divinity.ensure_path(u);
 IF op NOT IN ('hub','visit','inventory','offers') THEN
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
  ELSIF op='sell_art' THEN PERFORM divinity.list_art(u,split_part(arg,':',1),split_part(arg,':',2)::int);
  ELSIF op IN ('sell','buy','display','withdraw') THEN PERFORM divinity.trade(u,op,split_part(arg,':',1)::uuid,coalesce(nullif(split_part(arg,':',2),'')::int,10));
  ELSIF op IN ('reclass','rebirth') THEN PERFORM divinity.exchange(u,op,arg::jsonb);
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
  'trade',divinity.trader(u),'balance',coalesce((SELECT balance FROM public.coin_wallets WHERE user_id=u),0),
  'role',(SELECT role_name FROM public.rpg_players WHERE player=u),
  'accountDays',(SELECT greatest(0,floor(extract(epoch FROM now()-created_at)/86400)::int) FROM auth.users WHERE id=u),
  'readingDays',(SELECT count(*) FROM (SELECT DISTINCT read_on FROM public.chapter_reads WHERE user_id=u LIMIT 5) days),
  'listings',(SELECT count(*) FROM divinity.relics WHERE owner=u AND offer IS NOT NULL),
  'arts',(SELECT jsonb_agg(jsonb_build_object('id',a.code,'label',a.label,'stat',a.stat,'boost',a.boost,
     'equipped',a.code=ANY(h.equipped),'level',(h.learned->>a.code)::int) ORDER BY a.label)
     FROM system_v2.heroes h JOIN divinity.tradable_arts a ON h.learned ? a.code WHERE h.owner_id=u
     AND NOT EXISTS(SELECT FROM divinity.relics WHERE owner=u AND art=a.code)),
  'items',(SELECT jsonb_agg(x) FROM (SELECT r.id,r.label,r.offer,r.price,r.acquired,r.art,c.stat,c.boost,to_jsonb(a) AS artifact
     FROM divinity.relics r LEFT JOIN divinity.artifacts a ON a.label=r.label LEFT JOIN system_v2.catalog c ON c.code=r.art
     WHERE r.owner=u ORDER BY (r.offer IS NOT NULL) DESC,r.acquired DESC,r.id
     LIMIT 41 OFFSET CASE WHEN op='inventory' THEN greatest(0,arg::int) ELSE 0 END)x),
  'market',(SELECT jsonb_agg(x) FROM (SELECT r.offer,r.label,r.price,r.art,c.stat,c.boost,to_jsonb(a) AS artifact,f.username AS seller
     FROM divinity.relics r JOIN public.profiles f ON f.id=r.owner
     LEFT JOIN divinity.artifacts a ON a.label=r.label LEFT JOIN system_v2.catalog c ON c.code=r.art
     WHERE r.offer IS NOT NULL AND r.owner<>u ORDER BY r.listed DESC,r.offer
     LIMIT 41 OFFSET CASE WHEN op='offers' THEN greatest(0,arg::int) ELSE 0 END)x),
  'friends',(SELECT jsonb_agg(x) FROM (SELECT friend AS id,f.username AS name,coalesce(a.visitors,false) AS open,
    EXISTS(SELECT FROM divinity.rivals WHERE player=friend AND opponent=u AND week=wk AND pending) AS invited
    FROM divinity.friends(u) JOIN public.profiles f ON f.id=friend LEFT JOIN divinity.paths a ON a.uid=friend ORDER BY invited DESC,name LIMIT 100)x),
  'duels',(SELECT jsonb_agg(x) FROM (SELECT r.week,r.opponent,f.username AS name,r.pending,r.score,b.score AS other,r.week=wk AS current_week,r.settled
   FROM divinity.rivals r JOIN public.profiles f ON f.id=r.opponent LEFT JOIN divinity.rivals b ON b.player=r.opponent AND b.week=r.week AND b.opponent=u
   WHERE r.player=u AND (r.week=wk OR NOT r.pending) ORDER BY r.week DESC LIMIT 12)x));
END $$;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('78163988a4c26ff4a411b23b2e0f7e9d24d59a6bd6c2e7f8b6c79e7646cb1c55',1800624000000);
NOTIFY pgrst, 'reload schema';
COMMIT;
