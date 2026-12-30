-- Interferências celestes. Execute uma vez após 0106.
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
      ('0106_encontros_divinos', 'b1a901d46fb652bbc0086e6687357a31165056a0d6d25223f0c4388c255b6a95', 1799673600000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1799760000000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0107. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>107 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0106. Nada aplicado.';
 END IF;
END $check$;
-- Only a validated chapter may originate an interference. Names and stories stay private until found.
CREATE TABLE divinity.skies (
 id int PRIMARY KEY, deity text UNIQUE NOT NULL, constellation text UNIQUE NOT NULL, school text NOT NULL
);
CREATE TABLE divinity.secrets (
 id int PRIMARY KEY CHECK(id BETWEEN 1 AND 50), sky int NOT NULL REFERENCES divinity.skies,
 title text UNIQUE NOT NULL, story text NOT NULL, skill text UNIQUE NOT NULL, stat int NOT NULL,
 chapters int NOT NULL, gate text NOT NULL CHECK(gate IN ('obra','obras','dias','destino','estagio','familiares')),
 required int NOT NULL, code text GENERATED ALWAYS AS ('sky-'||id) STORED UNIQUE
);
ALTER TABLE divinity.skies ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON divinity.skies,divinity.secrets FROM PUBLIC,anon,authenticated;
ALTER TABLE divinity.souls ADD COLUMN last_secret int NOT NULL DEFAULT 0,
 ADD COLUMN secret_misses int NOT NULL DEFAULT 0;
INSERT INTO divinity.skies VALUES
 (1,'Aelion, deus da aurora','Falcão de Âmbar','paladin'),
 (2,'Névara, deusa dos sonhos','Lebre de Vidro','mage'),
 (3,'Tharos, deus das marés','Leviatã Azul','monarch'),
 (4,'Véspera, deusa do silêncio','Corvo sem Sombra','assassin'),
 (5,'Odran, deus dos exilados','Lobo Errante','necromancer'),
 (6,'Iriá, deusa das colheitas','Cerva dos Mil Sóis','paladin'),
 (7,'Kairon, deus dos instantes','Serpente do Meridiano','assassin'),
 (8,'Zaira, deusa das tempestades','Tigre de Cobalto','monarch'),
 (9,'Morven, deus dos epitáfios','Baleia de Ossos','necromancer'),
 (10,'Elyra, deusa da criação','Olho do Infinito','mage');
INSERT INTO divinity.secrets(id,sky,title,story,skill,stat,chapters,gate,required) VALUES
 (1,1,'O sol na margem','Um falcão risca a página. A pena que ele deixa ainda guarda a luz do primeiro dia.','Pluma do Alvorecer',5,3,'obra',1),
 (2,1,'A muralha de cera','A cidade derrete ao amanhecer. Um anjo pede que você sustente o sol por um instante.','Escudo de Âmbar',3,12,'obra',5),
 (3,1,'Cinzas do meio-dia','No pátio de um templo vazio, sua sombra empunha uma lança de fogo.','Estocada Solar',1,34,'estagio',1),
 (4,1,'O farol enterrado','Um faroleiro cego entrega a última chama aos seus cuidados. Ela aponta para casa.','Vigília dos Clarões',6,95,'dias',4),
 (5,1,'Aurora em julgamento','Os juízes da noite condenaram o sol. Só sua voz pode suspender a sentença.','Veredicto da Manhã',1,240,'destino',3),
 (6,2,'Um sonho emprestado','Uma lebre dorme entre duas palavras. Em seus olhos fechados, você vê um caminho.','Passo de Cristal',2,4,'obra',2),
 (7,2,'Travesseiro de estrelas','Uma criança oferece uma estrela em troca do pesadelo que você acaba de atravessar.','Sono de Safira',4,18,'dias',2),
 (8,2,'O teatro adormecido','As máscaras se viram para a plateia. Uma delas tem seu rosto e sussurra o próximo golpe.','Máscara Onírica',5,45,'obras',3),
 (9,2,'A décima terceira hora','No sonho de um gigante, seus passos acordam um exército de miniaturas.','Marcha dos Sonâmbulos',3,111,'familiares',1),
 (10,2,'O despertar impossível','Você acorda dentro da mesma página pela sétima vez. Uma rachadura aparece no céu.','Ruptura do Sonho',4,285,'estagio',3),
 (11,3,'Maré de tinta','A tinta sobe até seus dedos. Uma criatura imensa respira sob a superfície.','Pulso Abissal',1,6,'obra',3),
 (12,3,'O sino afogado','Um sino toca no fundo do oceano. A cada badalada seus pulmões se enchem de ar.','Fôlego das Fossas',3,22,'obra',10),
 (13,3,'A bússola de sal','O ponteiro gira entre três destinos e para no nome de um navio desaparecido.','Rota do Náufrago',6,58,'destino',2),
 (14,3,'Ilha à deriva','Sob a areia há escamas. O leviatã permite que você conduza sua próxima travessia.','Rédeas da Correnteza',2,132,'obras',5),
 (15,3,'A última costa','Toda a água recua. Na linha do horizonte, um tridente espera sua ordem.','Dilúvio das Sete Coroas',1,320,'dias',7),
 (16,4,'O espaço entre falas','Uma voz apaga o próprio som e deixa três pegadas no ar.','Gesto Mudo',2,9,'obra',4),
 (17,4,'Mensageiro sem rosto','O corvo traz uma carta em branco. A mensagem aparece quando você fecha os olhos.','Leitura às Cegas',5,28,'obras',2),
 (18,4,'O pacto das cortinas','Atrás do pano, um assassino oferece o segredo de caminhar sem fazer o mundo notar.','Véu do Intervalo',2,66,'dias',3),
 (19,4,'Biblioteca sem ecos','Um livro se abre sozinho. Cada som que entra nele se transforma em uma lâmina.','Adaga do Silêncio',1,145,'obra',32),
 (20,4,'O último aplauso','Uma rainha ergue a mão. O mundo inteiro prende a respiração, menos você.','Domínio da Quietude',5,360,'estagio',4),
 (21,5,'Estrada sem volta','Um lobo fareja a trilha de quem foi apagado da história. Ele aceita sua companhia.','Faro do Exílio',5,11,'obras',2),
 (22,5,'A fogueira vazia','Cinco tigelas cercam uma fogueira. Quando você se senta, uma sexta aparece.','Abrigo dos Sem Nome',3,32,'dias',2),
 (23,5,'A patrulha perdida','Seu familiar rosna para uma ponte vazia. Os guardas esquecidos voltam a marchar.','Alcateia Espectral',1,73,'familiares',1),
 (24,5,'Mapa de cicatrizes','Um andarilho desenha em seu braço a estrada que liga os mundos banidos.','Atalho dos Condenados',2,160,'destino',3),
 (25,5,'Retorno do rei ausente','Mil exilados ajoelham diante de um trono vazio. O manto se ergue e escolhe você.','Regência dos Esquecidos',4,405,'obras',8),
 (26,6,'O grão dourado','Uma semente brota onde sua sombra toca o chão. A primeira folha tem seu nome.','Sorte da Semeadura',6,14,'obra',6),
 (27,6,'Jardim de ferro','As flechas fincadas no solo florescem. A cerva ensina você a colher suas pontas.','Espinhos de Aço',1,39,'estagio',1),
 (28,6,'Fruto de inverno','Há uma única maçã na árvore congelada. Dentro dela ainda é verão.','Seiva Perene',3,88,'dias',4),
 (29,6,'A vinha suspensa','Raízes pendem do céu. Cada fruto guarda a lembrança de uma escolha sua.','Memória do Pomar',4,185,'destino',4),
 (30,6,'Safra dos cometas','O campo se ilumina. Seus companheiros encontram um sol adormecido em cada espiga.','Colheita de Supernovas',6,450,'familiares',2),
 (31,7,'Um segundo perdido','O relógio tropeça. Antes que o ponteiro volte ao lugar, você atravessa a distância.','Salto de Instante',2,17,'obra',8),
 (32,7,'O relógio invertido','Uma ampulheta devolve à sua mão um grão de areia que ainda vai cair.','Presságio de Quartzo',5,48,'obras',3),
 (33,7,'Duelo com o amanhã','Seu adversário é você um dia mais velho. Ele revela a abertura no próprio golpe.','Corte do Futuro',1,99,'dias',5),
 (34,7,'A serpente imóvel','Uma serpente dá a volta no horizonte. Entre as escamas, a passagem do tempo cessa.','Pele de Eternidade',3,200,'estagio',3),
 (35,7,'O minuto roubado','Todos os relógios param. O deus dos instantes devolve a você o minuto que faltava.','Reversão do Meridiano',4,500,'obra',60),
 (36,8,'Antes do trovão','Seu cabelo se arrepia. Um tigre corre pelo céu e pousa sobre a ponta de sua espada.','Garra de Cobalto',1,21,'destino',1),
 (37,8,'A chuva de baixo','As gotas sobem do chão. Entre elas, você encontra uma escada até as nuvens.','Degraus do Ciclone',2,55,'obra',16),
 (38,8,'O tambor da montanha','O trovão acompanha seu pulso. Um tambor esquecido responde de dentro da rocha.','Coração de Granito',3,118,'obras',4),
 (39,8,'A dança dos para-raios','Seu familiar desvia de cada raio antes de ele nascer. Por um instante vocês dividem a visão.','Reflexo da Tormenta',5,235,'familiares',2),
 (40,8,'O cetro partido','Dois relâmpagos disputam o céu. Você une as metades de um cetro e a tempestade se curva.','Soberania do Trovão',1,550,'dias',9),
 (41,9,'A lápide em branco','Uma pedra aguarda o nome de um herói. Você escreve uma promessa em seu lugar.','Juramento de Basalto',3,26,'dias',2),
 (42,9,'O barqueiro de ossos','O barqueiro dispensa a moeda. Em troca de uma história, oferece passagem entre as margens.','Travessia Pálida',6,62,'obras',4),
 (43,9,'Canto sob a terra','O canto de uma baleia atravessa o cemitério. Cada túmulo responde com uma memória.','Coro das Profundezas',4,128,'destino',3),
 (44,9,'O soldado de mármore','Uma estátua abandona a guarda do mausoléu. Sua espada ainda se lembra de lutar.','Gume do Epitáfio',1,280,'obra',45),
 (45,9,'A procissão celeste','Um cortejo de estrelas carrega a noite em um caixão. A baleia abre a boca e engole o fim.','Réquiem do Firmamento',6,620,'estagio',5),
 (46,10,'A página que observa','Um olho se abre no espaço entre os quadros. Ele pisca quando você pensa em virar a página.','Íris do Vazio',5,30,'obra',12),
 (47,10,'Constelação incompleta','Falta uma estrela para o desenho ganhar vida. A ponta do seu dedo começa a brilhar.','Traço Estelar',4,80,'destino',2),
 (48,10,'Rascunho do mundo','Montanhas de papel se dobram diante de você. Uma linha muda o curso de um rio.','Dobra da Realidade',2,175,'obras',6),
 (49,10,'A tinta primordial','Um frasco contém a primeira cor que existiu. Uma gota se desprende e flutua até você.','Pigmento da Origem',6,380,'dias',8),
 (50,10,'Interferência na criação','Uma existência atravessou a margem do universo. Por um segundo, você enxerga as mãos que escrevem o mundo.','Olhos do Criador',5,500,'destino',5);
-- Same non-milestone goal as pacts. All schools may equip these skills.
INSERT INTO system_v2.catalog(code,label,kind,school,stat,boost,goal,rarity)
 SELECT e.code,e.skill,(ARRAY['passive','active','passive','active','ultimate'])[r],
 s.school,e.stat,(ARRAY[3,4,5,6,8])[r],2147483647,
 CASE WHEN e.id=50 THEN 11 ELSE (ARRAY[4,5,6,8,9])[r] END
 FROM divinity.secrets e JOIN divinity.skies s ON s.id=e.sky
 CROSS JOIN LATERAL (SELECT 1+(e.id-1)%5 AS r) pos;
CREATE FUNCTION divinity.interference(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE s divinity.souls; e divinity.secrets; sky divinity.skies; art system_v2.catalog;
 pool int[]; works int; days int; here int; chance int; chosen int; gift uuid; item jsonb;
BEGIN
 SELECT * INTO STRICT s FROM divinity.souls WHERE uid=u FOR UPDATE;
 IF s.total<3 OR s.total-s.last_secret<3 THEN RETURN NULL; END IF;
 IF (SELECT count(*) FROM system_v2.drops WHERE owner_id=u AND milestone<0)>=50 THEN RETURN NULL; END IF;
 SELECT count(DISTINCT manga_id),count(DISTINCT read_on),count(*) FILTER(WHERE manga_id=w)
 INTO works,days,here FROM public.chapter_reads WHERE user_id=u;
 SELECT array_agg(x.id) INTO pool FROM divinity.secrets x
 WHERE x.chapters<=s.total AND x.required<=CASE x.gate
  WHEN 'obra' THEN here WHEN 'obras' THEN works WHEN 'dias' THEN days
  WHEN 'destino' THEN cardinality(s.choices) WHEN 'estagio' THEN s.stage
  WHEN 'familiares' THEN cardinality(s.pets) END
 AND NOT EXISTS(SELECT FROM system_v2.drops d WHERE d.owner_id=u AND d.milestone=-x.id)
 AND NOT EXISTS(SELECT FROM system_v2.heroes h WHERE h.owner_id=u AND h.learned ? x.code);
 IF pool IS NULL THEN RETURN NULL; END IF;

 -- The final gift rolls independently of luck and the ordinary guarantee.
 IF 50=ANY(pool) AND random()<0.0005 THEN
   chosen:=50;
 ELSE
   pool:=array_remove(pool,50);
   IF cardinality(pool)=0 THEN RETURN NULL; END IF;
   SELECT 15+least(10,greatest(0,stats[6]-10)/5) INTO chance FROM anomaly.build(u);
   IF s.last_secret>0 AND s.secret_misses<9 AND random()*100>=chance THEN
     UPDATE divinity.souls SET secret_misses=secret_misses+1 WHERE uid=u;
     RETURN NULL;
   END IF;
   chosen:=pool[1+floor(random()*cardinality(pool))::int];
 END IF;
 SELECT * INTO STRICT e FROM divinity.secrets WHERE id=chosen;
 SELECT * INTO STRICT sky FROM divinity.skies WHERE id=e.sky;
 SELECT * INTO STRICT art FROM system_v2.catalog WHERE code=e.code;
 item:=jsonb_build_object('code',art.code,'name',art.label,'rarity',art.rarity,'kind',art.kind,
   'secret',jsonb_build_object('title',e.title,'story',e.story,'sky',e.sky,'deity',sky.deity,
   'constellation',sky.constellation,'stat',art.stat,'boost',art.boost,'chapters',e.chapters,
   'gate',e.gate,'required',e.required,'total',s.total));
 -- Negative keys reserve a separate range from chapter milestones. Existing acceptance is idempotent.
 INSERT INTO system_v2.drops(owner_id,milestone,contents) VALUES(u,-chosen,jsonb_build_array(item))
 ON CONFLICT(owner_id,milestone) DO NOTHING RETURNING id INTO gift;
 IF gift IS NULL THEN RETURN NULL; END IF;
 UPDATE divinity.souls SET last_secret=total,secret_misses=CASE WHEN chosen=50 THEN secret_misses ELSE 0 END WHERE uid=u;
 RETURN jsonb_build_object('id',gift,'goal',s.total,'items',jsonb_build_array(item));
END $$;
REVOKE ALL ON FUNCTION divinity.interference(uuid,uuid) FROM PUBLIC,anon,authenticated;
ALTER FUNCTION divinity.advance(uuid,uuid) RENAME TO advance_106;
CREATE FUNCTION divinity.advance(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; gift jsonb;
BEGIN
 result:=divinity.advance_106(u,w);
 IF result ? 'encounter' THEN RETURN result; END IF;
 BEGIN
   gift:=divinity.interference(u,w);
   IF gift IS NOT NULL THEN RETURN result||jsonb_build_object('secret',gift); END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Interference deferred (%)',SQLSTATE;
 END;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION divinity.advance(uuid,uuid) FROM PUBLIC,anon,authenticated;
-- Reject only an outstanding secret. It can be drawn again with a fresh id.
CREATE FUNCTION public.decline_interference(p_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid();
BEGIN
 PERFORM 1 FROM system_v2.heroes WHERE owner_id=u FOR UPDATE;
 DELETE FROM system_v2.drops WHERE owner_id=u AND id=p_id AND milestone BETWEEN -50 AND -1
 AND accepted_at IS NULL AND contents->0 ? 'secret';
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE system_v2.heroes SET revision=revision+1 WHERE owner_id=u;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.decline_interference(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.decline_interference(uuid) TO authenticated;
-- Keep unrevealed skills out of the public sheet. Preserve the event in the Codex after acceptance.
ALTER FUNCTION public.system_v2_hub(text,text,int) RENAME TO hub_before_skies;
ALTER FUNCTION public.hub_before_skies(text,text,int) SET SCHEMA divinity;
REVOKE ALL ON FUNCTION divinity.hub_before_skies(text,text,int) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.system_v2_hub(p_action text DEFAULT 'view',p_code text DEFAULT '',p_revision int DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE sheet jsonb; known jsonb; assets jsonb; waiting jsonb;
BEGIN
 IF p_action IS NULL THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 sheet:=divinity.hub_before_skies(p_action,p_code,p_revision);
 IF p_action IS DISTINCT FROM 'view' THEN RETURN sheet; END IF;
 SELECT coalesce(jsonb_object_agg(contents->0->>'code',contents->0->'secret'),'{}') INTO known
 FROM system_v2.drops WHERE owner_id=auth.uid() AND milestone<0;
 SELECT jsonb_agg(item ORDER BY pos) INTO assets FROM jsonb_array_elements(sheet->'catalog') WITH ORDINALITY a(item,pos)
 WHERE item->>'code' NOT LIKE 'sky-%' OR known ? (item->>'code') OR (sheet->'learned') ? (item->>'code');
 SELECT coalesce(jsonb_agg(CASE WHEN item->'items'->0 ? 'secret'
   THEN jsonb_set(item,'{goal}',item->'items'->0->'secret'->'total') ELSE item END ORDER BY pos),'[]')
 INTO waiting FROM jsonb_array_elements(sheet->'pending') WITH ORDINALITY a(item,pos);
 RETURN sheet||jsonb_build_object('catalog',assets,'pending',waiting,'skies',known);
END $$;
REVOKE ALL ON FUNCTION public.system_v2_hub(text,text,int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.system_v2_hub(text,text,int) TO authenticated;
-- Triple only the beta finale, preserving the adaptive baseline and any damage already dealt.
CREATE FUNCTION era.final_strength(base int) RETURNS int LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
 SELECT least(2147483647,base::bigint*3)::int
$$;
CREATE FUNCTION era.strengthen_finale() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 NEW.hp:=era.final_strength(NEW.maximum)-(NEW.maximum-NEW.hp);
 NEW.maximum:=era.final_strength(NEW.maximum);
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION era.final_strength(int),era.strengthen_finale() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER strengthen_finale BEFORE INSERT ON anomaly.events
 FOR EACH ROW WHEN (NEW.finale) EXECUTE FUNCTION era.strengthen_finale();
UPDATE anomaly.events SET maximum=era.final_strength(maximum),hp=era.final_strength(maximum)-(maximum-hp)
 WHERE finale AND hp>0 AND NOT cancelled AND ends_at>now();

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('6584cb764063b21a0bbfb13311dbef7d6723a80dc0929b7a116452e2fc5ae7e6',1799760000000);
NOTIFY pgrst, 'reload schema';
COMMIT;
