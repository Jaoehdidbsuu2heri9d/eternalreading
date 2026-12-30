-- Era das Divindades. Execute uma vez após 0104.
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
      ('0104_socorro_divino', 'ecc1d30be4e0975f3b8128e071feaec23d94215f99a2b7af9528b5b0a594ab9f', 1799500800000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1799587200000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0105. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>105 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0104. Nada aplicado.';
 END IF;
END $check$;
-- Eternal System V3. Keep beta records authoritative and add only new state.
CREATE SCHEMA divinity;
REVOKE ALL ON SCHEMA divinity FROM PUBLIC,anon,authenticated;
CREATE TABLE divinity.souls (
 uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
 total int NOT NULL, stage int NOT NULL DEFAULT 0, patron int NOT NULL DEFAULT 0,
 declined int[] NOT NULL DEFAULT '{}', pledged int NOT NULL DEFAULT 0, mastered boolean NOT NULL DEFAULT false,
 choices int[] NOT NULL DEFAULT '{}', affinity int NOT NULL DEFAULT 0,
 taint int NOT NULL DEFAULT 0 CHECK(taint BETWEEN 0 AND 100), forbidden boolean NOT NULL DEFAULT false,
 cleanse int, shards int NOT NULL DEFAULT 0 CHECK(shards>=0),
 pets int[] NOT NULL DEFAULT '{}', companion int NOT NULL DEFAULT 0,
 bond int[] NOT NULL DEFAULT '{0,0,0,0,0}'
);
CREATE TABLE divinity.book(
 uid uuid REFERENCES auth.users ON DELETE CASCADE, entry text, label text NOT NULL,
 moment timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(uid,entry)
);
CREATE TABLE divinity.thrones(
 week date, throne int CHECK(throne BETWEEN 1 AND 5), uid uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 PRIMARY KEY(week,throne), UNIQUE(week,uid)
);
CREATE TABLE divinity.flags(
 week date, genre uuid, guild text, score bigint NOT NULL DEFAULT 1, PRIMARY KEY(week,genre,guild)
);
CREATE TABLE divinity.siege (
 day date, uid uuid REFERENCES auth.users ON DELETE CASCADE, damage int NOT NULL, PRIMARY KEY(day,uid)
);
ALTER TABLE divinity.souls ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.book ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.thrones ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE divinity.siege ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA divinity FROM PUBLIC,anon,authenticated;
CREATE INDEX divinity_reads ON public.chapter_reads(manga_id, read_on, user_id);
CREATE FUNCTION divinity.today() RETURNS date LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date
$$;
CREATE FUNCTION divinity.week() RETURNS date LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date
$$;
CREATE FUNCTION divinity.territories() RETURNS TABLE(genre uuid,guild text,score bigint)
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT DISTINCT ON (f.genre) f.genre,f.guild,f.score FROM divinity.flags f
 JOIN public.factions g ON g.slug=f.guild
 WHERE f.week=divinity.week() ORDER BY f.genre,f.score DESC,f.guild
$$;
CREATE FUNCTION divinity.sovereignty(u uuid) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT least(3,count(*))::int FROM divinity.territories() t
 JOIN public.user_factions f ON f.faction_slug=t.guild WHERE f.user_id=u
$$;
CREATE FUNCTION divinity.init(u uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT EXISTS(SELECT FROM divinity.souls WHERE uid=u) THEN
   INSERT INTO divinity.souls(uid,total) SELECT u,greatest(count(*),coalesce((SELECT peak FROM system_v2.heroes WHERE owner_id=u),0))
   FROM public.chapter_reads WHERE user_id=u ON CONFLICT DO NOTHING;
 END IF;
END $$;
CREATE FUNCTION divinity.seat(u uuid) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT coalesce((SELECT throne FROM divinity.thrones WHERE uid=u AND week=divinity.week()),0)
$$;
CREATE FUNCTION divinity.power(s divinity.souls) RETURNS int LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT s.stage + CASE WHEN s.mastered THEN 3 ELSE 0 END
 + CASE WHEN s.companion>0 THEN least(5,1+s.bond[s.companion]/10) ELSE 0 END
 + CASE WHEN s.forbidden AND s.taint<100 THEN 6 ELSE 0 END
 + CASE WHEN abs(s.affinity)>=2 THEN 2 ELSE 0 END
 + CASE WHEN s.patron=1 THEN 2 WHEN s.patron=2 AND s.taint>=30 THEN 5
        WHEN s.patron=3 AND s.taint=0 THEN 3 WHEN s.patron=4 THEN 1 WHEN s.patron=5 THEN 4 ELSE 0 END
 + coalesce((SELECT CASE throne WHEN 1 THEN 3 WHEN 2 THEN 5 WHEN 3 THEN 2 WHEN 4 THEN 4 ELSE 6 END
    FROM divinity.thrones WHERE uid=s.uid AND week=divinity.week()),0)
 + divinity.sovereignty(s.uid)
$$;
-- Add to the existing combat roll. Never manufacture a read or replace skills.
ALTER FUNCTION anomaly.roll_hit(uuid,int) RENAME TO roll_before_divinity;
CREATE FUNCTION anomaly.roll_hit(u uuid,previous int) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; bonus int;
BEGIN
 result:=anomaly.roll_before_divinity(u,previous);
 BEGIN
   SELECT divinity.power(s) INTO bonus FROM divinity.souls s WHERE uid=u;
   IF bonus>0 AND (result->>'critical')::boolean AND divinity.seat(u)=2 THEN bonus:=bonus+2; END IF;
   IF bonus>0 THEN result:=result||jsonb_build_object('raw',(result->>'raw')::int+bonus,'celestial',bonus); END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Divinity bonus deferred (%)',SQLSTATE;
 END;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION anomaly.roll_hit(uuid,int) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION divinity.portal(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE wk date:=divinity.week(); tier int; goal int; amount int; personal int; visit int; prize int;
BEGIN
 IF NOT EXISTS(SELECT FROM public.manga WHERE id=w AND published AND deleted_at IS NULL) THEN RETURN NULL; END IF;
 tier:=1+((get_byte(uuid_send(w),15)+(wk-date '2020-01-06')/7)%5);
 goal:=(ARRAY[3,15,30,50,3])[tier]; prize:=(ARRAY[1,3,5,4,5])[tier];
 IF divinity.seat(u)=3 THEN prize:=prize+2; END IF;
 IF tier=4 THEN
   SELECT count(*), count(*) FILTER(WHERE user_id=u) INTO amount,personal
     FROM public.chapter_reads WHERE manga_id=w AND read_on>=wk AND read_on<wk+7;
 ELSE
   SELECT count(*),count(DISTINCT read_on) INTO personal,visit FROM public.chapter_reads
     WHERE manga_id=w AND user_id=u AND read_on>=wk AND read_on<wk+7;
   amount:=CASE WHEN tier=5 THEN visit ELSE personal END;
 END IF;
 RETURN jsonb_build_object('tier',tier,'goal',goal,'progress',amount,'mine',personal,'reward',prize,
 'claimed',EXISTS(SELECT FROM divinity.book WHERE uid=u AND entry='portal:'||wk||':'||w));
END $$;
CREATE FUNCTION divinity.invasion(u uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT jsonb_build_object('live',extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo') BETWEEN 20 AND 21,
 'boss',1+(divinity.today()-date '2020-01-01')%3,'hp',greatest(0,150-coalesce(sum(damage),0)),
 'mine',coalesce(max(damage) FILTER(WHERE uid=u),0),
 'claimed',EXISTS(SELECT FROM divinity.book WHERE uid=u AND entry='siege:'||divinity.today()))
 FROM divinity.siege WHERE day=divinity.today()
$$;
CREATE FUNCTION divinity.gifts(s divinity.souls) RETURNS boolean[] LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT ARRAY[s.total>=3, s.total>=12 AND (s.affinity<0 OR s.taint>0 OR s.total>=35),
 count(DISTINCT read_on)>=2 OR s.affinity>0, count(DISTINCT manga_id)>=3,
 s.total>=50 AND cardinality(s.choices)>=3]
 FROM public.chapter_reads WHERE user_id=s.uid
$$;
-- Only a newly validated chapter in the existing transaction advances V3.
CREATE FUNCTION divinity.advance(u uuid,w uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE s divinity.souls; g text; day_key date:=divinity.today(); dmg int:=0; left_hp int; cost int:=CASE WHEN divinity.seat(u)=4 THEN 2 ELSE 5 END;
BEGIN
 UPDATE divinity.souls SET total=total+1 WHERE uid=u;
 IF NOT FOUND THEN PERFORM divinity.init(u); END IF;
 SELECT * INTO s FROM divinity.souls WHERE uid=u FOR UPDATE;
 IF s.companion>0 THEN
   UPDATE divinity.souls SET bond[s.companion]=bond[s.companion]+CASE WHEN divinity.seat(u)=1 THEN 2 ELSE 1 END WHERE uid=u;
 END IF;
 IF s.forbidden THEN
   UPDATE divinity.souls SET taint=least(100,taint+cost),forbidden=taint+cost<100 WHERE uid=u;
 END IF;
 SELECT faction_slug INTO g FROM public.user_factions WHERE user_id=u;
 IF g IS NOT NULL THEN
   INSERT INTO divinity.flags AS f(week,genre,guild)
    SELECT DISTINCT divinity.week(),genre_id,g FROM public.manga_genres WHERE manga_id=w ORDER BY genre_id
    ON CONFLICT(week,genre,guild) DO UPDATE SET score=f.score+1;
 END IF;
 IF extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo') BETWEEN 20 AND 21 THEN
   PERFORM pg_advisory_xact_lock(105,30);
   SELECT greatest(0,150-coalesce(sum(damage),0)) INTO left_hp FROM divinity.siege WHERE day=day_key;
   dmg:=least(left_hp,1+divinity.power(s)/4+CASE WHEN divinity.seat(u)=5 THEN 2 ELSE 0 END);
   IF dmg>0 THEN
     INSERT INTO divinity.siege AS i VALUES(day_key,u,dmg)
       ON CONFLICT(day,uid) DO UPDATE SET damage=i.damage+excluded.damage;
   END IF;
 END IF;
 RETURN jsonb_build_object('damage',dmg,'story',cardinality(s.choices)+1,'choice',s.total=ANY(ARRAY[1,8,20,45,80]) AND cardinality(s.choices)<5,
   'ready',s.total=ANY(ARRAY[3,15,50,150,500]) AND s.stage<5,
   'sealed',s.forbidden AND s.taint+cost>=100,'contract',s.patron=0 AND s.total IN (3,12,35,50) AND true=ANY(divinity.gifts(s)));
END $$;
ALTER FUNCTION public.record_chapter_read_with_rewards(uuid) RENAME TO confirm_before_divinity;
ALTER FUNCTION public.confirm_before_divinity(uuid) SET SCHEMA divinity;
REVOKE ALL ON FUNCTION divinity.confirm_before_divinity(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; w uuid; u uuid:=auth.uid();
BEGIN
 result:=divinity.confirm_before_divinity(p_chapter);
 IF result->>'valid'='true' AND result->>'chapter_added'='true' THEN
   BEGIN
    SELECT manga_id INTO w FROM public.chapter_reads WHERE user_id=u AND chapter_id=p_chapter;
    IF FOUND THEN result:=result||jsonb_build_object('divinity',divinity.advance(u,w)); END IF;
   EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Divinity deferred (%)',SQLSTATE;
   END;
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;
CREATE FUNCTION public.divine_marks(p_users uuid[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_object_agg(s.uid,jsonb_build_object('stage',s.stage,'patron',s.patron,
 'pet',s.companion,'level',least(5,1+s.bond[s.companion]/10),'dark',s.taint>=50,'path',s.affinity,
 'seat',t.throne)), '{}') FROM divinity.souls s LEFT JOIN divinity.thrones t
 ON t.uid=s.uid AND t.week=divinity.week()
 WHERE auth.uid() IS NOT NULL AND s.uid=ANY(p_users) AND cardinality(p_users)<=200
$$;
REVOKE ALL ON FUNCTION public.divine_marks(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.divine_marks(uuid[]) TO authenticated;
CREATE FUNCTION public.divine_system(op text DEFAULT 'hub',n int DEFAULT 0,work uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); s divinity.souls; wk date:=divinity.week(); day_key date:=divinity.today();
 sig text; label_in text; grant_n int:=0; gate jsonb; raid jsonb; ok boolean:=false; target int; idx int;
 leaders jsonb; roster jsonb; doors jsonb; history jsonb; old jsonb; guild_id text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sessão necessária'; END IF;
 raid:=divinity.invasion(u);
 IF op='world' THEN RETURN raid; END IF;
 IF op='work' THEN RETURN divinity.portal(u,work); END IF;
 PERFORM divinity.init(u);
 SELECT * INTO s FROM divinity.souls WHERE uid=u FOR UPDATE;
 IF op='hub' THEN
   SELECT greatest(s.total,count(*),coalesce((SELECT peak FROM system_v2.heroes WHERE owner_id=u),0)) INTO target
    FROM public.chapter_reads WHERE user_id=u;
   IF target>s.total THEN UPDATE divinity.souls SET total=target WHERE uid=u; END IF;
 ELSE
   IF n IS NULL THEN RAISE EXCEPTION 'Escolha inválida'; END IF;
   IF op IN ('pledge','decline') AND s.patron=0 AND n BETWEEN 1 AND 5
      AND (divinity.gifts(s))[n] AND NOT n=ANY(s.declined) THEN
     IF op='pledge' THEN
       UPDATE divinity.souls SET patron=n,pledged=total WHERE uid=u;
       sig:='contract'; label_in:='Contrato · '||(ARRAY['Deus da Guerra','Monarca do Abismo','Deusa do Destino','Senhor das Mil Histórias','Entidade Desconhecida'])[n];
     ELSE
       UPDATE divinity.souls SET declined=array_append(declined,n) WHERE uid=u;
     END IF;
     ok:=true;
   ELSIF op='recall' AND s.patron=0 AND cardinality(s.declined)>0 THEN
     UPDATE divinity.souls SET declined='{}' WHERE uid=u; ok:=true;
   ELSIF op='mission' AND s.patron>0 AND NOT s.mastered AND s.total-s.pledged>=(ARRAY[5,10,7,12,20])[s.patron] THEN
     UPDATE divinity.souls SET mastered=true WHERE uid=u; ok:=true;
     sig:='oath'; label_in:='Relíquia · '||(ARRAY['Lança do Primeiro Sol','Cálice Negro','Fio da Alvorada','Pena dos Séculos','Nome Apagado'])[s.patron];grant_n:=4;
   ELSIF op='choose' THEN
     -- Include the story number in the decision, so retries cannot consume the next story.
     idx:=cardinality(s.choices)+1; target:=n-idx*10;
     IF target BETWEEN 1 AND 3 AND s.total>=(ARRAY[1,8,20,45,80])[idx] THEN
       UPDATE divinity.souls SET choices=array_append(choices,target),
         affinity=affinity+(ARRAY[1,-1,0])[target],
         taint=greatest(0,least(100,taint+(ARRAY[-10,20,0])[target])),
         forbidden=forbidden AND taint+(ARRAY[-10,20,0])[target]<100 WHERE uid=u;
       grant_n:=(ARRAY[1,2,3])[target]; sig:='decision:'||idx;
       label_in:='Decisão '||idx||' · '||(ARRAY['Luz','Sombra','Liberdade'])[target]; ok:=true;
     END IF;
   ELSIF op='ascend' AND n=s.stage+1 AND s.total>=(ARRAY[3,15,50,150,500])[n] THEN
     UPDATE divinity.souls SET stage=n WHERE uid=u; grant_n:=n+1;
     sig:='stage:'||n;label_in:='Ascensão · '||(ARRAY['Desperto','Ascendente','Imortal','Transcendente','Divindade'])[n];ok:=true;
   ELSIF op='summon' AND n BETWEEN 1 AND 5 AND NOT n=ANY(s.pets) AND s.shards>=n+1 AND s.stage>=n-1 THEN
     UPDATE divinity.souls SET pets=array_append(pets,n),companion=n,shards=shards-(n+1) WHERE uid=u;
     sig:='pet:'||n;label_in:='Invocação · '||(ARRAY['Lobo lunar','Fênix de âmbar','Cavaleiro das sombras','Dragão astral','Espírito celeste'])[n];ok:=true;
   ELSIF op='equip' AND (n=0 OR n=ANY(s.pets)) THEN
     UPDATE divinity.souls SET companion=n WHERE uid=u;ok:=true;
   ELSIF op='forbid' AND n IN (0,1) AND s.stage>=1 AND s.taint<100 AND s.cleanse IS NULL THEN
     UPDATE divinity.souls SET forbidden=(n=1) WHERE uid=u;ok:=true;
   ELSIF op='cleanse' AND s.taint>0 AND s.cleanse IS NULL THEN
     UPDATE divinity.souls SET cleanse=total+5,forbidden=false WHERE uid=u;ok:=true;
   ELSIF op='purify' AND s.total>=s.cleanse THEN
     UPDATE divinity.souls SET cleanse=NULL,taint=greatest(0,taint-50) WHERE uid=u;ok:=true;
   ELSIF op='authority' AND n BETWEEN 1 AND 5 AND s.stage>=3 AND s.mastered THEN
     INSERT INTO divinity.thrones VALUES(wk,n,u) ON CONFLICT DO NOTHING;
     IF NOT FOUND THEN RAISE EXCEPTION 'Autoridade já ocupada'; END IF;
     sig:='authority:'||wk; label_in:='Autoridade · '||(ARRAY['Tempo','Morte','Criação','Vazio','Eternidade'])[n];ok:=true;
   ELSIF op='portal' THEN
     gate:=divinity.portal(u,work);
     IF (gate->>'mine')::int>0 AND (gate->>'progress')::int>=(gate->>'goal')::int AND NOT (gate->>'claimed')::boolean THEN
       sig:='portal:'||wk||':'||work; grant_n:=(gate->>'reward')::int;
       label_in:='Portal '||(ARRAY['E','B','S','SS','?'])[(gate->>'tier')::int]||' · '||(SELECT title FROM public.manga WHERE id=work);
       ok:=true;
     END IF;
   ELSIF op='siege' AND (raid->>'hp')::int=0 AND (raid->>'mine')::int>0 AND NOT (raid->>'claimed')::boolean THEN
     sig:='siege:'||day_key;label_in:='Invasão vencida · '||(ARRAY['Olho do Exílio','Serafim Oco','Sol Negro'])[(raid->>'boss')::int];
     grant_n:=5;ok:=true;
   END IF;
   IF NOT ok THEN RAISE EXCEPTION 'Condição não cumprida ou recompensa já recebida'; END IF;
   IF sig IS NOT NULL THEN INSERT INTO divinity.book VALUES(u,sig,label_in,now()); END IF;
   IF grant_n>0 THEN UPDATE divinity.souls SET shards=shards+grant_n WHERE uid=u; END IF;
   IF op='portal' AND work IS NOT NULL THEN RETURN divinity.portal(u,work); END IF;
 END IF;
 SELECT * INTO s FROM divinity.souls WHERE uid=u;
 SELECT faction_slug INTO guild_id FROM public.user_factions WHERE user_id=u;
 SELECT jsonb_agg(jsonb_build_object('name',g.name,'winner',f.name,'score',coalesce(t.score,0),'mine',coalesce(me.score,0),'held',coalesce(t.guild=guild_id,false)) ORDER BY t.score DESC NULLS LAST,g.name)
 INTO leaders FROM public.genres g LEFT JOIN divinity.territories() t ON t.genre=g.id
 LEFT JOIN public.factions f ON f.slug=t.guild
 LEFT JOIN divinity.flags me ON me.week=wk AND me.genre=g.id AND me.guild=guild_id;
 SELECT jsonb_object_agg(t.throne,jsonb_build_object('name',p.username,'mine',t.uid=u)) INTO roster
 FROM divinity.thrones t JOIN public.profiles p ON p.id=t.uid WHERE t.week=wk;
 SELECT jsonb_agg(jsonb_build_object('label',label,'moment',moment) ORDER BY moment DESC,entry) INTO history
 FROM divinity.book WHERE uid=u;
 SELECT jsonb_build_object('first',(SELECT min(accepted_at) FROM public.reader_awakenings WHERE user_id=u),
 'bosses',(SELECT jsonb_agg(DISTINCT e.boss) FROM anomaly.contributions c JOIN anomaly.events e ON e.id=c.encounter
 WHERE c.uid=u AND e.hp=0 AND NOT e.cancelled),
 'arts',(SELECT jsonb_agg(c.label ORDER BY c.label) FROM system_v2.heroes h JOIN system_v2.catalog c ON h.learned ? c.code WHERE h.owner_id=u),
 'relics',(SELECT jsonb_agg(c.label ORDER BY c.label) FROM system_v2.heroes h JOIN system_v2.catalog c ON h.gear ? c.code WHERE h.owner_id=u))
 INTO old;
 WITH picks AS (
   SELECT DISTINCT ON (tier) m.id,m.title,m.slug,1+((get_byte(uuid_send(m.id),15)+(wk-date '2020-01-06')/7)%5) tier
   FROM public.manga m WHERE m.published AND m.deleted_at IS NULL AND coalesce(m.age_rating,'') NOT LIKE '%18%'
   AND EXISTS(SELECT FROM public.chapters c WHERE c.manga_id=m.id AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now())
   ORDER BY tier,m.views DESC NULLS LAST,m.id
 )
 SELECT jsonb_agg(to_jsonb(picks) ORDER BY tier) INTO doors FROM picks;
 RETURN (to_jsonb(s)-'uid')||jsonb_build_object('offers',divinity.gifts(s),'bonus',divinity.power(s),
 'territories',coalesce(leaders,'[]'),'guild',guild_id,'authority',coalesce(roster,'{}'),'history',coalesce(history,'[]'),
 'legacy',old,'portals',coalesce(doors,'[]'),'invasion',divinity.invasion(u),'reset',wk+7);
END $$;
REVOKE ALL ON FUNCTION public.divine_system(text,int,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.divine_system(text,int,uuid) TO authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA divinity FROM PUBLIC,anon,authenticated;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('e6571723356be60daaca2a18e78058e0d588b7fa526a5d168036397e6a9bc7cf',1799587200000);
NOTIFY pgrst, 'reload schema';
COMMIT;
