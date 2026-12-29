-- A Grande Ruptura · Temporada 1. Execute uma vez após 0096.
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
      ('0096_anomaly_awakening', '9867ace3a44b18a848bef7c2d6f478b0d2b194d49ce76a8551d4efaf8386d99f', 1798809600000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1798896000000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0097. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>97 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0096. Nada aplicado.';
 END IF;
END $check$;
-- Temporada 1. Additive milestones above the beta's last envelope (250).
INSERT INTO system_v2.catalog(code,label,kind,school,stat,boost,goal,rarity,bundle) VALUES
 ('r1-0','Arauto do Sol','class',NULL,1,9,260,6,NULL),
 ('r1-1','Lança do Zênite','active','monarch',2,5,260,6,'r1-0'),
 ('r1-2','Arco do Dia','active','monarch',3,6,260,6,'r1-0'),
 ('r1-3','Pele Solar','passive','monarch',4,4,260,6,'r1-0'),
 ('r1-4','Supernova','ultimate','monarch',5,10,260,6,'r1-0'),
 ('r2-0','Lâmina do Silêncio','class',NULL,2,9,280,6,NULL),
 ('r2-1','Passo Oco','active','assassin',3,5,280,6,'r2-0'),
 ('r2-2','Estocada Nula','active','assassin',4,6,280,6,'r2-0'),
 ('r2-3','Véu Mudo','passive','assassin',5,4,280,6,'r2-0'),
 ('r2-4','Último Sussurro','ultimate','assassin',6,10,280,6,'r2-0'),
 ('r3-0','Guardião do Recife','class',NULL,3,9,300,6,NULL),
 ('r3-1','Onda de Ferro','active','paladin',4,5,300,6,'r3-0'),
 ('r3-2','Martelo de Sal','active','paladin',5,6,300,6,'r3-0'),
 ('r3-3','Carapaça Azul','passive','paladin',6,4,300,6,'r3-0'),
 ('r3-4','Muralha Abissal','ultimate','paladin',1,10,300,6,'r3-0'),
 ('r4-0','Tecelã das Horas','class',NULL,4,9,320,6,NULL),
 ('r4-1','Fio do Ontem','active','mage',5,5,320,6,'r4-0'),
 ('r4-2','Instante Cindido','active','mage',6,6,320,6,'r4-0'),
 ('r4-3','Relógio Interno','passive','mage',1,4,320,6,'r4-0'),
 ('r4-4','Paradoxo','ultimate','mage',2,10,320,6,'r4-0'),
 ('r5-0','Pastor de Espectros','class',NULL,5,9,340,6,NULL),
 ('r5-1','Convite Fúnebre','active','necromancer',6,5,340,6,'r5-0'),
 ('r5-2','Mão Pálida','active','necromancer',1,6,340,6,'r5-0'),
 ('r5-3','Cortejo','passive','necromancer',2,4,340,6,'r5-0'),
 ('r5-4','Necrópole','ultimate','necromancer',3,10,340,6,'r5-0'),
 ('r6-0','Rei das Cinzas','class',NULL,6,10,360,8,NULL),
 ('r6-1','Trono em Chamas','active','monarch',1,6,360,8,'r6-0'),
 ('r6-2','Lança de Brasa','active','monarch',2,7,360,8,'r6-0'),
 ('r6-3','Coração de Carvão','passive','monarch',3,5,360,8,'r6-0'),
 ('r6-4','Coroa Incandescente','ultimate','monarch',4,11,360,8,'r6-0'),
 ('r7-0','Caçador da Lua','class',NULL,1,10,380,8,NULL),
 ('r7-1','Flecha Crescente','active','assassin',2,6,380,8,'r7-0'),
 ('r7-2','Presa de Prata','active','assassin',3,7,380,8,'r7-0'),
 ('r7-3','Olhar Lunar','passive','assassin',4,5,380,8,'r7-0'),
 ('r7-4','Lua Sangrenta','ultimate','assassin',5,11,380,8,'r7-0'),
 ('r8-0','Sentinela de Jade','class',NULL,2,10,400,8,NULL),
 ('r8-1','Selo de Jade','active','paladin',3,6,400,8,'r8-0'),
 ('r8-2','Golpe Imperial','active','paladin',4,7,400,8,'r8-0'),
 ('r8-3','Alma de Quartzo','passive','paladin',5,5,400,8,'r8-0'),
 ('r8-4','Fortaleza Celeste','ultimate','paladin',6,11,400,8,'r8-0'),
 ('r9-0','Portadora das Marés','class',NULL,3,10,420,8,NULL),
 ('r9-1','Concha Arcana','active','mage',4,6,420,8,'r9-0'),
 ('r9-2','Espiral Azul','active','mage',5,7,420,8,'r9-0'),
 ('r9-3','Sopro Salino','passive','mage',6,5,420,8,'r9-0'),
 ('r9-4','Dilúvio','ultimate','mage',1,11,420,8,'r9-0'),
 ('r10-0','Condutor do Limiar','class',NULL,4,10,440,8,NULL),
 ('r10-1','Barca Sombria','active','necromancer',5,6,440,8,'r10-0'),
 ('r10-2','Foice de Névoa','active','necromancer',6,7,440,8,'r10-0'),
 ('r10-3','Ímpeto das Almas','passive','necromancer',1,5,440,8,'r10-0'),
 ('r10-4','Portão das Trevas','ultimate','necromancer',2,11,440,8,'r10-0'),
 ('r11-0','Soberano do Trovão','class',NULL,5,11,460,9,NULL),
 ('r11-1','Raio Bifurcado','active','monarch',6,7,460,9,'r11-0'),
 ('r11-2','Pulso Elétrico','active','monarch',1,8,460,9,'r11-0'),
 ('r11-3','Sangue de Tempestade','passive','monarch',2,6,460,9,'r11-0'),
 ('r11-4','Juízo dos Céus','ultimate','monarch',3,12,460,9,'r11-0'),
 ('r12-0','Dançarina de Vidro','class',NULL,6,11,480,9,NULL),
 ('r12-1','Estilhaço Fino','active','assassin',1,7,480,9,'r12-0'),
 ('r12-2','Corte de Prisma','active','assassin',2,8,480,9,'r12-0'),
 ('r12-3','Reflexo Vivo','passive','assassin',3,6,480,9,'r12-0'),
 ('r12-4','Balé dos Espelhos','ultimate','assassin',4,12,480,9,'r12-0'),
 ('r13-0','Bastião do Inverno','class',NULL,1,11,500,9,NULL),
 ('r13-1','Punho Glacial','active','paladin',2,7,500,9,'r13-0'),
 ('r13-2','Escudo de Geada','active','paladin',3,8,500,9,'r13-0'),
 ('r13-3','Armadura Boreal','passive','paladin',4,6,500,9,'r13-0'),
 ('r13-4','Era do Gelo','ultimate','paladin',5,12,500,9,'r13-0'),
 ('r14-0','Cartógrafo Astral','class',NULL,2,11,520,9,NULL),
 ('r14-1','Rota Estelar','active','mage',3,7,520,9,'r14-0'),
 ('r14-2','Carta do Norte','active','mage',4,8,520,9,'r14-0'),
 ('r14-3','Bússola Viva','passive','mage',5,6,520,9,'r14-0'),
 ('r14-4','Constelação Perdida','ultimate','mage',6,12,520,9,'r14-0'),
 ('r15-0','Ceifador de Memórias','class',NULL,3,11,540,9,NULL),
 ('r15-1','Roubo de Ecos','active','necromancer',4,7,540,9,'r15-0'),
 ('r15-2','Sino Fúnebre','active','necromancer',5,8,540,9,'r15-0'),
 ('r15-3','Lembrança Imortal','passive','necromancer',6,6,540,9,'r15-0'),
 ('r15-4','Esquecimento','ultimate','necromancer',1,12,540,9,'r15-0'),
 ('r16-0','Herdeiro do Infinito','class',NULL,4,12,560,10,NULL),
 ('r16-1','Ordem de Órion','active','monarch',5,8,560,10,'r16-0'),
 ('r16-2','Cetro de Luz','active','monarch',6,9,560,10,'r16-0'),
 ('r16-3','Legado Astral','passive','monarch',1,7,560,10,'r16-0'),
 ('r16-4','Império Sem Fim','ultimate','monarch',2,13,560,10,'r16-0'),
 ('r17-0','Andarilho do Vazio','class',NULL,5,12,580,10,NULL),
 ('r17-1','Fenda Curva','active','assassin',6,8,580,10,'r17-0'),
 ('r17-2','Salto Dimensional','active','assassin',1,9,580,10,'r17-0'),
 ('r17-3','Passo Espectral','passive','assassin',2,7,580,10,'r17-0'),
 ('r17-4','Vórtice Final','ultimate','assassin',3,13,580,10,'r17-0'),
 ('r18-0','Titã da Aurora','class',NULL,6,12,600,10,NULL),
 ('r18-1','Punho do Amanhã','active','paladin',1,8,600,10,'r18-0'),
 ('r18-2','Coluna de Ouro','active','paladin',2,9,600,10,'r18-0'),
 ('r18-3','Vigília Eterna','passive','paladin',3,7,600,10,'r18-0'),
 ('r18-4','Queda dos Gigantes','ultimate','paladin',4,13,600,10,'r18-0'),
 ('r19-0','Arquiteta de Mundos','class',NULL,1,12,620,10,NULL),
 ('r19-1','Geometria Sacra','active','mage',2,8,620,10,'r19-0'),
 ('r19-2','Chave de Éter','active','mage',3,9,620,10,'r19-0'),
 ('r19-3','Lei da Criação','passive','mage',4,7,620,10,'r19-0'),
 ('r19-4','Gênese','ultimate','mage',5,13,620,10,'r19-0'),
 ('r20-0','Monarca da Ruptura','class',NULL,2,12,640,10,NULL),
 ('r20-1','Garra de Vorath','active','necromancer',3,8,640,10,'r20-0'),
 ('r20-2','Fenda Negra','active','necromancer',4,9,640,10,'r20-0'),
 ('r20-3','Pacto Primordial','passive','necromancer',5,7,640,10,'r20-0'),
 ('r20-4','Fim do Firmamento','ultimate','necromancer',6,13,640,10,'r20-0'),
 ('sunsteel','Couraça de Sol','armor',NULL,3,13,140,5,NULL),
 ('voidskin','Manto de Vorath','armor',NULL,4,18,400,8,NULL),
 ('ruby','Olho da Tempestade','accessory',NULL,5,14,180,5,NULL),
 ('halo','Anel da Gênese','accessory',NULL,2,17,520,9,NULL),
 ('seed','Semente Estelar','relic',NULL,6,15,220,5,NULL),
 ('oath','Juramento do Fim','relic',NULL,1,20,640,10,NULL);
CREATE INDEX IF NOT EXISTS rupture_damage ON anomaly.contributions(encounter,damage DESC,uid);
ALTER TABLE anomaly.contributions ADD COLUMN guild text;
CREATE INDEX rupture_guild ON anomaly.contributions(encounter,guild) WHERE guild IS NOT NULL;
ALTER TABLE anomaly.events ADD COLUMN tier smallint NOT NULL DEFAULT 1,
 ADD COLUMN cancelled boolean NOT NULL DEFAULT false;
ALTER TABLE anomaly.schedule ADD COLUMN appointment timestamptz, ADD COLUMN chosen text;
CREATE OR REPLACE FUNCTION system_v2.discover(u uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE h system_v2.heroes%ROWTYPE; n int; mastered boolean; latest jsonb;
BEGIN
 INSERT INTO system_v2.heroes(owner_id) VALUES(u) ON CONFLICT DO NOTHING;
 SELECT * INTO h FROM system_v2.heroes WHERE owner_id=u FOR UPDATE;

 SELECT greatest(h.peak,count(*)) INTO n FROM public.chapter_reads WHERE user_id=u;
 IF n>h.peak THEN UPDATE system_v2.heroes SET peak=n WHERE owner_id=u; END IF;
 mastered:=n>=250 AND EXISTS(SELECT FROM public.reader_awakenings WHERE user_id=u AND mastery>=2);
 WITH fresh AS (
  INSERT INTO system_v2.drops(owner_id,milestone,contents)
  SELECT u,c.goal,jsonb_agg(jsonb_build_object('code',c.code,'name',c.label,'rarity',c.rarity,'kind',c.kind)
       ORDER BY (c.kind='class') DESC,c.code)
  FROM system_v2.catalog c
  WHERE (c.kind='class' OR c.school IS NOT NULL) AND c.goal<=n AND (c.goal<>250 OR mastered)
  AND NOT (h.learned ? c.code OR c.code=ANY(h.unlocked))
  AND NOT EXISTS(SELECT FROM system_v2.drops d WHERE d.owner_id=u AND d.milestone=c.goal)
  GROUP BY c.goal ON CONFLICT DO NOTHING RETURNING *
 )
 SELECT jsonb_build_object('id',id,'goal',milestone,'items',contents) INTO latest FROM fresh
 ORDER BY milestone DESC LIMIT 1;
 RETURN latest;
END $$;
CREATE OR REPLACE FUNCTION anomaly.open_event(manual boolean, chosen text DEFAULT NULL) RETURNS anomaly.events
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e anomaly.events; s anomaly.schedule; life int; grade int; today date; duration interval; cadence interval;
  names text[] := ARRAY['Varkhos, o Devorador de Páginas','Névara, a Voz do Vazio',
    'Orun, o Último Carrasco','Nix, a Senhora do Eclipse',
    'Vorath, o Devorador de Mundos',
    'Selyra, a Serpente Coral',
    'Kael, o Rei da Fornalha',
    'Aster, a Lua Partida',
    'Morgrin, o Colosso de Gelo',
    'Véspera, a Bruxa do Tempo',
    'Raijin, o Trovão Carmesim',
    'Nerion, o Leviatã',
    'Ithara, a Aranha de Vidro',
    'Ossian, o Guardião das Tumbas',
    'Zair, o Grifo Solar',
    'Eris, a Rainha dos Espelhos'];
BEGIN
  SELECT * INTO s FROM anomaly.schedule;
  SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
  IF NOT manual AND (coalesce(s.appointment>now(),s.mode='manual' OR coalesce(e.next_at,s.first_at)>now())) THEN RETURN e; END IF;
  PERFORM pg_advisory_xact_lock(95001,95);
  SELECT * INTO s FROM anomaly.schedule;
  SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
  IF NOT manual AND (coalesce(s.appointment>now(),s.mode='manual' OR coalesce(e.next_at,s.first_at)>now())) THEN RETURN e; END IF;
  IF e.started_at+interval '24 hours'>now() OR e.ends_at>now() THEN
    IF manual THEN RAISE EXCEPTION 'Aguarde o intervalo de 24 horas entre anomalias.'; END IF;
    RETURN e;
  END IF;
  IF NOT manual THEN chosen:=s.chosen; END IF;
  IF chosen IS NOT NULL AND NOT chosen=ANY(names) THEN RAISE EXCEPTION 'Chefe desconhecido'; END IF;
  UPDATE anomaly.schedule SET appointment=NULL,chosen=NULL WHERE appointment IS NOT NULL;
  grade:=CASE WHEN chosen LIKE 'Vorath,%' THEN 4 ELSE 1+floor(power(random(),2)*4)::int END;
  names := array_remove(names,e.boss);
  duration := CASE WHEN s.mode='daily' THEN interval '8 hours' ELSE interval '24 hours' END;
  cadence := CASE WHEN s.mode='daily' THEN interval '24 hours' ELSE interval '168 hours' END;
  today := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  -- Shorter daily windows require fewer chapters. Life remains fixed once announced.
  SELECT greatest(100, round(count(*) * CASE WHEN s.mode='daily' THEN 0.8 ELSE 2.4 END))::int
    INTO life FROM public.chapter_reads WHERE read_on >= today-7 AND read_on < today;
  IF chosen IS NULL THEN chosen:=names[1+floor(random()*cardinality(names))::int]; END IF;
  IF chosen LIKE 'Vorath,%' THEN grade:=4; END IF;
  life:=round(life*(1+0.18*(grade-1)))::int;
  INSERT INTO anomaly.events(tier,boss,started_at,ends_at,next_at,maximum,hp,prize)
    VALUES(grade,chosen,now(),
      now()+duration,now()+cadence,life,life,10+floor(random()*11)::int) RETURNING * INTO e;
  RETURN e;
END $$;
CREATE OR REPLACE FUNCTION public.admin_anomaly(p_action text DEFAULT 'view',p_value text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE e anomaly.events; s anomaly.schedule; cadence interval; moment timestamptz; target text;
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN
    RAISE EXCEPTION 'Somente administradores' USING ERRCODE='42501';
  END IF;
  IF p_action IN ('schedule','start','plan','end','unplan') THEN
    PERFORM pg_advisory_xact_lock(95001,95);
    SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1 FOR UPDATE;
    SELECT * INTO s FROM anomaly.schedule;
    IF p_action='end' THEN
      IF e.id IS DISTINCT FROM p_value::int OR e.id IS NULL OR e.hp=0 OR e.ends_at<=now() THEN RAISE EXCEPTION 'Evento já encerrado'; END IF;
      UPDATE anomaly.events SET ends_at=now(),cancelled=true WHERE id=e.id;
    ELSIF p_action='plan' THEN
      moment:=(p_value::jsonb->>'at')::timestamptz;
      target:=nullif(p_value::jsonb->>'boss','');
      IF moment IS NULL OR NOT isfinite(moment) OR moment<=now() OR moment<e.started_at+interval '24 hours' THEN
        RAISE EXCEPTION 'Escolha uma data futura respeitando o intervalo de 24 horas'; END IF;
      IF target IS NOT NULL AND target<>ALL(ARRAY['Varkhos, o Devorador de Páginas','Névara, a Voz do Vazio',
    'Orun, o Último Carrasco','Nix, a Senhora do Eclipse','Vorath, o Devorador de Mundos','Selyra, a Serpente Coral','Kael, o Rei da Fornalha','Aster, a Lua Partida','Morgrin, o Colosso de Gelo','Véspera, a Bruxa do Tempo','Raijin, o Trovão Carmesim','Nerion, o Leviatã','Ithara, a Aranha de Vidro','Ossian, o Guardião das Tumbas','Zair, o Grifo Solar','Eris, a Rainha dos Espelhos']) THEN RAISE EXCEPTION 'Chefe desconhecido'; END IF;
      UPDATE anomaly.schedule SET appointment=moment,chosen=target;
    ELSIF p_action='unplan' THEN
      UPDATE anomaly.schedule SET appointment=NULL,chosen=NULL;
    ELSIF p_action='schedule' THEN
      IF p_value IS NULL OR p_value NOT IN ('manual','weekly','daily') THEN RAISE EXCEPTION 'Frequência inválida'; END IF;
      cadence:= CASE WHEN p_value='daily' THEN interval '24 hours' ELSE interval '168 hours' END;
      UPDATE anomaly.schedule SET mode=p_value,first_at=now()+cadence WHERE mode<>p_value;
      IF FOUND THEN
        UPDATE anomaly.events SET next_at=greatest(ends_at+interval '1 hour',now()+cadence)
          WHERE id=(SELECT max(id) FROM anomaly.events);
      END IF;
    ELSE
      IF s.appointment IS NOT NULL THEN RAISE EXCEPTION 'Cancele o agendamento antes de iniciar'; END IF;
      e:=anomaly.open_event(true,p_value);
    END IF;
    INSERT INTO public.admin_logs(actor_id,action,details) VALUES(auth.uid(),'anomaly_'||p_action,
      jsonb_build_object('value',p_value,'event',e.id,'boss',e.boss));
  ELSIF p_action IS DISTINCT FROM 'view' THEN RAISE EXCEPTION 'Ação inválida'; END IF;
  SELECT * INTO s FROM anomaly.schedule;
  SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
  RETURN jsonb_build_object('season',1,'id',e.id,'appointment',s.appointment,'chosen',s.chosen,'mode',s.mode,'boss',e.boss,'hp',e.hp,'endsAt',e.ends_at,
    'active',coalesce(e.hp>0 AND e.ends_at>now(),false),
    'availableAt',CASE WHEN e.started_at+interval '24 hours'>now() THEN e.started_at+interval '24 hours' END,
    'nextAt',coalesce(s.appointment,CASE WHEN s.mode<>'manual' THEN coalesce(e.next_at,s.first_at) END));
END $$;
CREATE FUNCTION anomaly.resonance(u uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 WITH hero AS (
 SELECT h.*,m.goal,m.label,
 (SELECT count(*) FROM system_v2.catalog c WHERE c.code=ANY(h.equipped) AND c.bundle=h.mantle) matched
 FROM system_v2.heroes h LEFT JOIN system_v2.catalog m ON h.mantle=m.code WHERE h.owner_id=u
 ), stages AS (
 SELECT *,CASE WHEN goal IS NULL THEN 0 WHEN peak>=goal+60 THEN 3 WHEN peak>=goal+20 THEN 2 ELSE 1 END evo FROM hero
 )
 SELECT jsonb_build_object('mantle',label,'stage',evo,'combo',matched,
 'next',CASE evo WHEN 1 THEN goal+20 WHEN 2 THEN goal+60 END,
 'boost',greatest(0,evo-1)*3+CASE WHEN matched>=2 THEN matched*3 ELSE 0 END) FROM stages
$$;
REVOKE ALL ON FUNCTION anomaly.resonance(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION anomaly.roll_hit(u uuid,previous int) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE skill text; school text; raw_damage int; resonance jsonb;
  hero record; s int[]; magical boolean; critical boolean; twin boolean; special boolean;
  guard int:=0; passive text; extra text; extra_power int;
BEGIN
  SELECT * INTO hero FROM anomaly.build(u);
  s:=hero.stats;
  WITH available AS (
    SELECT c.label,c.code,c.school,c.boost,(h.learned->>c.code)::int AS lvl,
      array_position(h.equipped,c.code) AS slot
    FROM system_v2.heroes h JOIN system_v2.catalog c ON h.learned ? c.code
    WHERE h.owner_id=u AND c.school IS NOT NULL AND (c.kind<>'exclusive' OR c.school=hero.role_id)
  ), eligible AS (
    SELECT * FROM available WHERE slot IS NOT NULL OR NOT EXISTS
      (SELECT FROM available WHERE slot IS NOT NULL)
  )
  SELECT t.label,t.school,8+t.boost+t.lvl INTO skill,school,raw_damage FROM eligible t
    ORDER BY t.slot,t.code OFFSET (previous % greatest(1,(SELECT count(*) FROM eligible))) LIMIT 1;

  magical:=coalesce(school,hero.role_id,'') IN ('mage','necromancer');
  raw_damage:=coalesce(raw_damage,10)+floor(sqrt(CASE WHEN magical THEN s[4] ELSE s[1] END))::int
    +hero.mastery*2+least(12,floor(sqrt(hero.power/250.0))::int);
  passive:=CASE hero.role_id
    WHEN 'mage' THEN 'Amplificação arcana' WHEN 'assassin' THEN 'Ponto vital'
    WHEN 'paladin' THEN 'Bastião' WHEN 'necromancer' THEN 'Eco espectral'
    WHEN 'monarch' THEN 'Decreto real' END;
  IF hero.role_id='mage' AND magical THEN raw_damage:=raw_damage+3;
  ELSIF hero.role_id='monarch' AND (previous+1)%3=0 THEN raw_damage:=raw_damage+7;
  ELSIF hero.role_id IN ('mage','monarch') THEN passive:=NULL;
  END IF;
  -- Resistance absorbs the boss's counter every fourth strike. No persistent HP or point loss.
  IF (previous+1)%4=0 THEN
    guard:=least(8,1+s[3]/10+CASE WHEN hero.role_id='paladin' THEN 4 ELSE 0 END);
    raw_damage:=raw_damage-(8-guard);
  ELSIF hero.role_id='paladin' THEN passive:=NULL;
  END IF;
  resonance:=anomaly.resonance(u);
  raw_damage:=raw_damage+coalesce((resonance->>'boost')::int,0);
  critical:=random()<least(0.45,0.04+s[5]/700.0+CASE WHEN hero.role_id='assassin' THEN 0.10 ELSE 0 END);
  twin:=random()<least(0.30,0.02+s[2]/800.0);
  special:=random()<least(0.25,0.02+s[6]/900.0+CASE WHEN hero.role_id='necromancer' THEN 0.07 ELSE 0 END);
  IF critical THEN raw_damage:=raw_damage+raw_damage/2; END IF;
  IF twin THEN raw_damage:=raw_damage*2; END IF;
  IF special THEN
    SELECT c.label,c.boost+(h.learned->>c.code)::int INTO extra,extra_power
      FROM system_v2.heroes h JOIN system_v2.catalog c ON h.learned ? c.code
      WHERE h.owner_id=u AND (c.kind='ultimate' OR (c.kind='exclusive' AND c.school=hero.role_id))
      ORDER BY (c.code=ANY(h.equipped)) DESC,2 DESC,c.code LIMIT 1;
    extra:=coalesce(extra,'Pulso da Sorte');
    raw_damage:=raw_damage+coalesce(extra_power,5);
  END IF;
  RETURN jsonb_build_object('skill',coalesce(skill,'Pulso de Leitura'),'raw',raw_damage,'resonance',resonance,
    'magical',magical,'critical',critical,'twin',twin,'extra',extra,'guard',guard,'passive',passive,'mastery',hero.mastery,'power',hero.power);
END $$;
REVOKE ALL ON FUNCTION anomaly.roll_hit(uuid,int) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION anomaly.strike(u uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e anomaly.events; previous int; dealt int; remaining int; hit jsonb; phase int;
BEGIN
  e:=anomaly.current_event();
  IF e.id IS NULL OR e.hp=0 OR e.ends_at<=now() THEN RETURN NULL; END IF;
  SELECT hits INTO previous FROM anomaly.contributions WHERE uid=u AND encounter=e.id;
  hit:=anomaly.roll_hit(u,coalesce(previous,0));
  SELECT hp INTO remaining FROM anomaly.events WHERE id=e.id AND hp>0 AND ends_at>now() FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  phase:=CASE WHEN remaining<=e.maximum/4 THEN 3 WHEN remaining<=e.maximum/2 THEN 2 ELSE 1 END;
  dealt:=least(remaining,greatest(1,(hit->>'raw')::int + CASE phase WHEN 2 THEN -e.tier WHEN 3 THEN e.tier*2 ELSE 0 END));
  INSERT INTO anomaly.contributions AS a(uid,encounter,hits,damage,guild)
    VALUES(u,e.id,1,dealt,(SELECT faction_slug FROM public.user_factions WHERE user_id=u))
    ON CONFLICT(uid,encounter) DO UPDATE SET hits=a.hits+1,damage=a.damage+excluded.damage
    RETURNING hits INTO previous;
  UPDATE anomaly.events SET hp=hp-dealt,fighters=fighters+(previous=1)::int WHERE id=e.id;
  RETURN (hit-'raw')||jsonb_build_object('id',e.id,'boss',e.boss,'phase',phase,'damage',dealt,'hp',remaining-dealt,'maximum',e.maximum);
END $$;
-- Only expose the collective gauge to Realtime, never individual reads or prizes.
CREATE TABLE public.rupture_live (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), encounter integer NOT NULL,
 hp integer NOT NULL, fighters integer NOT NULL, ends_at timestamptz NOT NULL
);
ALTER TABLE public.rupture_live ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rupture_live FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.rupture_live TO authenticated;
CREATE POLICY rupture_gauge ON public.rupture_live FOR SELECT TO authenticated USING(true);
CREATE FUNCTION anomaly.broadcast() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 INSERT INTO public.rupture_live(encounter,hp,fighters,ends_at) VALUES(NEW.id,NEW.hp,NEW.fighters,NEW.ends_at)
 ON CONFLICT(singleton) DO UPDATE SET encounter=NEW.id,hp=NEW.hp,fighters=NEW.fighters,ends_at=NEW.ends_at;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION anomaly.broadcast() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER gauge AFTER INSERT OR UPDATE OF hp,ends_at ON anomaly.events FOR EACH ROW EXECUTE FUNCTION anomaly.broadcast();
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_publication WHERE pubname='supabase_realtime' AND NOT puballtables)
 AND NOT EXISTS(SELECT FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='rupture_live') THEN
 ALTER PUBLICATION supabase_realtime ADD TABLE public.rupture_live;
 END IF;
END $$;
CREATE OR REPLACE FUNCTION public.eternal_anomaly(p_claim int DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; e anomaly.events;
BEGIN
 result:=anomaly.eternal_anomaly(p_claim);
 IF result->>'id' IS NULL THEN RETURN jsonb_build_object('state','idle','pending','[]'::jsonb,'refresh',120,'season',1); END IF;
 SELECT * INTO e FROM anomaly.events WHERE id=(result->>'id')::int;
 RETURN result||jsonb_build_object('season',1,'tier',e.tier,'cancelled',e.cancelled,
 'refresh',CASE WHEN result->>'state'='active' THEN (result->>'refresh')::int ELSE 120 END);
END $$;
CREATE FUNCTION public.rupture_board(p_event int DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE chosen int; u uuid:=auth.uid();
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Login necessário'; END IF;
 chosen:=coalesce(p_event,(SELECT max(id) FROM anomaly.events));
 RETURN jsonb_build_object('id',chosen,'history',coalesce((SELECT jsonb_agg(row_to_json(t)) FROM (
  SELECT e.id,e.boss,e.ends_at,e.tier,e.fighters,coalesce(c.damage,0) damage,
   CASE WHEN e.cancelled THEN 'Encerrada' WHEN e.hp=0 THEN 'Vitória' WHEN e.ends_at>now() THEN 'Em combate' ELSE 'Derrota' END outcome
  FROM anomaly.events e LEFT JOIN anomaly.contributions c ON c.encounter=e.id AND c.uid=u ORDER BY e.id DESC LIMIT 30
 ) t),'[]'),
 'players',coalesce((SELECT jsonb_agg(row_to_json(t)) FROM (
 SELECT p.username AS name,c.damage FROM anomaly.contributions c JOIN public.profiles p ON p.id=c.uid
 WHERE c.encounter=chosen ORDER BY c.damage DESC,c.uid LIMIT 20) t),'[]'),
 'guilds',coalesce((SELECT jsonb_agg(row_to_json(t)) FROM (
 SELECT f.name,sum(c.damage) damage FROM anomaly.contributions c JOIN public.factions f ON f.slug=c.guild
 WHERE c.encounter=chosen GROUP BY f.slug,f.name ORDER BY sum(c.damage) DESC,f.slug LIMIT 20) t),'[]'));
END $$;
REVOKE ALL ON FUNCTION public.rupture_board(int) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rupture_board(int) TO authenticated;
-- Four secret rewards, one per account. The unclaimable catalog goal prevents direct V2 claims.
INSERT INTO system_v2.catalog(code,label,kind,stat,boost,goal,rarity) VALUES
 ('rift-victory','Fragmento de Vorath','relic',4,14,2147483647,8),
 ('rift-hunt','Coroa da Caçada','accessory',5,13,2147483647,7),
 ('rift-echo','Armadura dos Ecos','armor',3,16,2147483647,9),
 ('rift-oath','Selo da Singularidade','relic',6,22,2147483647,10);
CREATE FUNCTION public.rupture_hero(p_action text DEFAULT 'view',p_code text DEFAULT '',p_player uuid DEFAULT NULL)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); h system_v2.heroes; b record; resonance jsonb; power bigint; missions jsonb;
 victories int; hits int; best int; chapter_days int; qualified boolean;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Login necessário'; END IF;
 IF p_action='power' THEN
   SELECT * INTO b FROM anomaly.build(p_player);
   IF b.role_id IS NULL THEN RETURN NULL; END IF;
   RETURN jsonb_build_object('power',b.power+(SELECT sum(x) FROM unnest(b.stats) x)*5+coalesce((anomaly.resonance(p_player)->>'boost')::int,0)*10);
 END IF;
 IF p_action='train' THEN
  IF p_code IS NULL OR p_code !~ '^[0-9]{1,3}$' THEN RAISE EXCEPTION 'Treino inválido'; END IF;
  RETURN anomaly.roll_hit(u,p_code::int);
 END IF;
 IF p_action IS NULL OR p_action NOT IN ('view','claim') THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 IF p_action='claim' THEN PERFORM 1 FROM system_v2.heroes WHERE owner_id=u FOR UPDATE; END IF;
 SELECT * INTO h FROM system_v2.heroes WHERE owner_id=u;
 IF NOT FOUND THEN RAISE EXCEPTION 'Abra a ficha primeiro'; END IF;
 SELECT count(*) FILTER(WHERE e.hp=0),coalesce(sum(c.hits),0),coalesce(max(e.tier) FILTER(WHERE e.hp=0),0)
 INTO victories,hits,best FROM anomaly.contributions c JOIN anomaly.events e ON e.id=c.encounter WHERE c.uid=u;
 SELECT count(DISTINCT read_on) INTO chapter_days FROM public.chapter_reads WHERE user_id=u;
 SELECT jsonb_agg(jsonb_build_object('code',c.code,'label',c.label,'progress',m.done,'goal',m.goal,'owned',h.gear?c.code,'hint',m.hint) ORDER BY c.code),
 bool_or(c.code=p_code AND m.done>=m.goal) INTO missions,qualified
 FROM (VALUES ('rift-victory',victories,1,'Vença uma anomalia'),('rift-hunt',hits,25,'Acerte 25 golpes em anomalias'),
 ('rift-echo',chapter_days,7,'Leia em 7 dias diferentes'),('rift-oath',best,4,'Vença uma anomalia de grau 4')) m(code,done,goal,hint)
 JOIN system_v2.catalog c USING(code);
 IF p_action='claim' THEN
  IF qualified IS NOT TRUE THEN RAISE EXCEPTION 'Missão incompleta'; END IF;
  UPDATE system_v2.heroes SET gear=gear||jsonb_build_object(p_code,1),revision=revision+1
   WHERE owner_id=u AND NOT gear?p_code;
  RETURN public.rupture_hero();
 END IF;
 resonance:=anomaly.resonance(u);
 RETURN public.rupture_hero('power','',u)||jsonb_build_object('resonance',resonance,'missions',missions);
END $$;
REVOKE ALL ON FUNCTION public.rupture_hero(text,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rupture_hero(text,text,uuid) TO authenticated;
-- Preserve the percentage checkpoint for older clients.
ALTER TABLE public.reading_history ADD COLUMN page_anchor uuid,
 ADD COLUMN page_offset real CHECK(page_offset BETWEEN 0 AND 1);
CREATE TABLE anomaly.offline_rights(work uuid PRIMARY KEY REFERENCES public.manga(id) ON DELETE CASCADE);
ALTER TABLE anomaly.offline_rights ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON anomaly.offline_rights FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.rupture_offline(p_slug text,p_allow boolean DEFAULT NULL) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); w uuid;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Login necessário'; END IF;
 SELECT id INTO w FROM public.manga WHERE slug=p_slug AND deleted_at IS NULL AND published;
 IF w IS NULL THEN RAISE EXCEPTION 'Obra indisponível'; END IF;
 IF p_allow IS NOT NULL THEN
  IF NOT coalesce(public.has_role(u,'admin'),false) THEN RAISE EXCEPTION 'Somente administradores' USING ERRCODE='42501'; END IF;
  IF p_allow THEN INSERT INTO anomaly.offline_rights VALUES(w) ON CONFLICT DO NOTHING;
  ELSE DELETE FROM anomaly.offline_rights WHERE work=w; END IF;
  INSERT INTO public.admin_logs(actor_id,action,details) VALUES(u,'offline_permission',jsonb_build_object('work',w,'allow',p_allow));
 END IF;
 RETURN EXISTS(SELECT FROM anomaly.offline_rights WHERE work=w);
END $$;
REVOKE ALL ON FUNCTION public.rupture_offline(text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rupture_offline(text,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.reader_signal(p_kind text,p_chapter uuid DEFAULT NULL,p_page integer DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR p_kind IS NULL OR p_kind NOT IN ('active','image','sync','script','promise','gpu','stall','discard') THEN RETURN; END IF;
 IF p_kind IN ('active','image','sync') AND NOT EXISTS(SELECT FROM public.chapters c WHERE c.id=p_chapter AND c.status='published' AND c.published_at<=now() AND c.deleted_at IS NULL) THEN RETURN; END IF;
 IF p_kind='image' AND NOT EXISTS(SELECT FROM public.chapter_pages WHERE chapter_id=p_chapter AND page_number=p_page) THEN RETURN; END IF;
 IF p_kind IN ('gpu','stall','discard') THEN p_chapter:=NULL; p_page:=NULL; END IF;
 INSERT INTO public.reader_signals VALUES(auth.uid(),p_kind,p_chapter,p_page,now())
 ON CONFLICT(person,kind) DO UPDATE SET seen=now(),chapter=excluded.chapter,page_no=excluded.page_no
 WHERE public.reader_signals.seen<now()-interval '10 seconds';
END $$;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('16b7de5479f89e7c7aa25b6f04337f8b8f405bfcd984655c5c3cae8e791c2f63',1798896000000);
NOTIFY pgrst, 'reload schema';
COMMIT;
