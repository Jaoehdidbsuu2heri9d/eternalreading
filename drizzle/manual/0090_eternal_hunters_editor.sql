-- Eternal Hunters. Execute uma vez após 0089.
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
      ('0089_eternal_life', '8043701a6a19f0c6d0d7ceea1ba125de2750d18f72a725995db8f0fe4cff53fa', 1798257600000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1798261200000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0090. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>90 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0089. Nada aplicado.';
 END IF;
END $check$;
-- Hunters uses only validated reads, RPG skills and existing weekly guild totals.
CREATE SCHEMA hunters;
REVOKE ALL ON SCHEMA hunters FROM PUBLIC,anon,authenticated;
CREATE TABLE hunters.loadouts(
 uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
 weapon text NOT NULL DEFAULT '', second_class text NOT NULL DEFAULT '',
 awakened_at timestamptz, stars integer NOT NULL DEFAULT 0 CHECK(stars BETWEEN 0 AND 5)
);
CREATE TABLE hunters.legacy(
 uid uuid REFERENCES auth.users ON DELETE CASCADE, star int, chapters bigint NOT NULL,
 earned_at timestamptz DEFAULT now(), PRIMARY KEY(uid,star)
);
CREATE TABLE hunters.seasons(week date PRIMARY KEY);
CREATE TABLE hunters.crowns(
 week date REFERENCES hunters.seasons, title text, holder uuid REFERENCES auth.users ON DELETE SET NULL,
 score bigint NOT NULL, PRIMARY KEY(week,title)
);
CREATE INDEX hunter_holder ON hunters.crowns(holder,week);
REVOKE ALL ON ALL TABLES IN SCHEMA hunters FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE VIEW hunters.wars AS
WITH totals AS (
 SELECT g.week,g.slug,sum(g.score) points FROM public.guild_weeks g JOIN public.factions f ON f.slug=g.slug AND f.active GROUP BY g.week,g.slug HAVING sum(g.score)>0
)
SELECT t.week,t.slug,t.points,row_number() OVER(PARTITION BY t.week ORDER BY t.points DESC,t.slug) pos,
 t.points + coalesce(a.hit,0) damage
FROM totals t LEFT JOIN (SELECT week,attacker,sum(damage) hit FROM public.rpg_raids GROUP BY week,attacker) a
ON a.week=t.week AND a.attacker=t.slug;
--> statement-breakpoint
-- Freeze one winner per throne at the first visit after Monday midnight in São Paulo.
CREATE FUNCTION hunters.settle(w date) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF EXISTS(SELECT FROM hunters.seasons WHERE week=w) THEN RETURN; END IF;
 INSERT INTO hunters.seasons VALUES(w) ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN; END IF;
 INSERT INTO hunters.crowns
 WITH reads AS (
   SELECT user_id,count(*) n,count(DISTINCT manga_id) variety,count(DISTINCT read_on) days,
    count(*) FILTER(WHERE (read_at AT TIME ZONE 'America/Sao_Paulo')::time < time '06:00') night
   FROM public.chapter_reads WHERE read_on>=w-7 AND read_on<w GROUP BY user_id
 ), candidates AS (
   SELECT r.user_id uid,c.title,c.score FROM reads r CROSS JOIN LATERAL
    (VALUES ('king',r.n),('shadow',r.night),('emperor',r.variety),('immortal',r.days)) c(title,score)
   UNION ALL SELECT player,'war',damage FROM public.rpg_raids WHERE week=w-7
   UNION ALL SELECT g.person,'guild',g.score FROM public.guild_weeks g JOIN hunters.wars v
    ON v.week=g.week AND v.slug=g.slug WHERE g.week=w-7 AND v.pos=1
 )
 SELECT DISTINCT ON(title) w,title,uid,score FROM candidates WHERE score>0 ORDER BY title,score DESC,uid;
END $$;
--> statement-breakpoint
CREATE VIEW hunters.stats AS
SELECT p.player, p.role_name, r.n, coalesce(l.stars,0) stars,coalesce(l.weapon,'') weapon,
 coalesce(l.second_class,'') second_class,coalesce(a.mastery,0) mastery,
 (r.n*10 + cardinality(p.skills)*75 + coalesce(a.mastery,0)*150 + coalesce(l.stars,0)*500 +
 CASE WHEN l.awakened_at IS NULL THEN 0 ELSE 350 END +
 CASE l.second_class WHEN 'sentinel' THEN least(200,cardinality(p.skills)*20)
 WHEN 'reaper' THEN least(200,r.n/2) WHEN 'oracle' THEN 200 ELSE 0 END +
 CASE WHEN r.n>=150 THEN 200 WHEN r.n>=50 THEN 80 ELSE 0 END) power
FROM public.rpg_players p
CROSS JOIN LATERAL (SELECT count(*) n FROM public.chapter_reads c WHERE c.user_id=p.player) r
LEFT JOIN hunters.loadouts l ON l.uid=p.player
LEFT JOIN public.reader_awakenings a ON a.user_id=p.player AND a.active;
--> statement-breakpoint
CREATE FUNCTION public.hunter_marks(p_users uuid[]) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE w date:=date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 IF auth.uid() IS NULL OR cardinality(p_users)>200 THEN RAISE EXCEPTION 'Acesso inválido'; END IF;
 PERFORM hunters.settle(w);
 RETURN (SELECT coalesce(jsonb_object_agg(x.id,jsonb_build_object('weapon',s.weapon,'stage',
 CASE WHEN s.weapon<>'' THEN
  (SELECT CASE WHEN count(*)>=250 THEN 3 WHEN count(*)>=75 THEN 2 ELSE 1 END
    FROM (SELECT 1 FROM public.chapter_reads c WHERE c.user_id=x.id LIMIT 250) r) ELSE 1 END,'stars',s.stars,'second',s.second_class,
 'titles',coalesce(t.names,'{}'::text[]),'champion',g.won)), '{}'::jsonb)
 FROM (SELECT DISTINCT unnest(p_users) id) x
 LEFT JOIN hunters.loadouts s ON s.uid=x.id
 LEFT JOIN LATERAL (SELECT array_agg(title ORDER BY title) names FROM hunters.crowns WHERE holder=x.id AND week=w) t ON true
 LEFT JOIN (SELECT m.person,true won FROM public.guild_weeks m
 WHERE m.week=w-7 AND m.score>0 AND m.slug=(SELECT v.slug FROM hunters.wars v WHERE v.week=w-7 AND v.pos=1)) g ON g.person=x.id
 WHERE s.weapon<>'' OR s.stars>0 OR s.second_class<>'' OR t.names IS NOT NULL OR g.won);
END $$;
--> statement-breakpoint
CREATE FUNCTION public.hunters_hub(p_action text DEFAULT 'view',p_code text DEFAULT '') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); w date:=date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date;
 h hunters.stats%ROWTYPE; clan text; arsenal text[]:='{}'; last_count bigint;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre para continuar'; END IF;
 PERFORM hunters.settle(w);
 IF p_action='ranking' THEN
   RETURN (SELECT coalesce(jsonb_agg(x),'[]') FROM (SELECT p.username,s.power FROM hunters.stats s
    JOIN public.profiles p ON p.id=s.player WHERE s.power>0 ORDER BY s.power DESC,s.player LIMIT 20) x);
 END IF;
 IF p_action='war' THEN
   RETURN jsonb_build_object('wars',(SELECT coalesce(jsonb_agg(x),'[]') FROM (
    SELECT v.week,f.name,v.points,v.damage,v.pos,v.slug=(SELECT faction_slug FROM public.user_factions WHERE user_id=u) AS mine FROM hunters.wars v JOIN public.factions f ON f.slug=v.slug
    WHERE v.week BETWEEN w-56 AND w AND (v.pos<=3 OR v.slug=(SELECT faction_slug FROM public.user_factions WHERE user_id=u))
    ORDER BY v.week DESC,v.pos) x),'crowns',(SELECT coalesce(jsonb_agg(x),'[]') FROM (
    SELECT c.week,c.title,p.username,c.score FROM hunters.crowns c JOIN public.profiles p ON p.id=c.holder
    WHERE c.week BETWEEN w-28 AND w ORDER BY c.week DESC,c.title) x));
 END IF;
 IF p_action NOT IN ('view','weapon','awaken','rebirth') THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 IF p_action<>'view' THEN
   PERFORM 1 FROM public.rpg_players WHERE player=u FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Escolha sua classe no RPG'; END IF;
   INSERT INTO hunters.loadouts(uid) VALUES(u) ON CONFLICT DO NOTHING;
 END IF;
 SELECT * INTO h FROM hunters.stats WHERE player=u;
 IF NOT FOUND THEN RETURN jsonb_build_object('week',w,'role',NULL); END IF;
 SELECT coalesce(max(chapters),0) INTO last_count FROM hunters.legacy WHERE uid=u;
 SELECT faction_slug INTO clan FROM public.user_factions WHERE user_id=u;
 arsenal:=ARRAY['blade'];
 IF h.n>=20 THEN arsenal:=array_append(arsenal,'daggers'); END IF;
 IF h.n>=50 THEN arsenal:=array_append(arsenal,'book'); END IF;
 IF h.n>=100 THEN arsenal:=array_append(arsenal,'katana'); END IF;
 IF h.n>=200 THEN arsenal:=array_append(arsenal,'scythe'); END IF;
 IF EXISTS(SELECT FROM public.guild_weeks m WHERE m.person=u AND m.score>0 AND m.week<w
   AND (SELECT sum(g.score) FROM public.guild_weeks g WHERE g.week=m.week AND g.slug=m.slug)
      + coalesce((SELECT sum(r.damage) FROM public.rpg_raids r WHERE r.week=m.week AND r.attacker=m.slug),0)>=500) THEN arsenal:=array_append(arsenal,'lance'); END IF;
 IF p_action='weapon' THEN
   IF p_code IS NULL OR (p_code<>'' AND NOT p_code=ANY(arsenal)) THEN RAISE EXCEPTION 'Arma bloqueada'; END IF;
   UPDATE hunters.loadouts SET weapon=p_code WHERE uid=u;
 ELSIF p_action='awaken' THEN
   IF h.n<100 OR h.second_class<>'' OR p_code IS NULL OR (p_code NOT IN ('sentinel','reaper','oracle') OR (p_code='oracle' AND h.mastery<2)) THEN RAISE EXCEPTION 'Despertar indisponível'; END IF;
   UPDATE hunters.loadouts SET second_class=p_code,awakened_at=now() WHERE uid=u;
   RETURN public.hunters_hub();
 ELSIF p_action='rebirth' THEN
   IF h.stars>=5 OR h.n-last_count<250 OR p_code IS DISTINCT FROM (h.stars+1)::text THEN RAISE EXCEPTION 'Prestígio indisponível'; END IF;
   UPDATE hunters.loadouts SET stars=stars+1 WHERE uid=u;
   INSERT INTO hunters.legacy(uid,star,chapters) VALUES(u,h.stars+1,h.n);
   RETURN public.hunters_hub();
 END IF;
 RETURN jsonb_build_object('week',w,'role',h.role_name,'power',h.power,'mastery',h.mastery,'second',h.second_class,'stars',h.stars,
 'weapon',CASE WHEN p_action='weapon' THEN p_code ELSE h.weapon END,'weapons',arsenal,'reads',h.n,'cycle',greatest(0,h.n-last_count),
 'clan',clan,'history',(SELECT coalesce(jsonb_agg(jsonb_build_object('star',star,'reads',chapters,'date',earned_at) ORDER BY star DESC),'[]') FROM hunters.legacy WHERE uid=u));
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION hunters.settle(date), public.hunter_marks(uuid[]),public.hunters_hub(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hunter_marks(uuid[]),public.hunters_hub(text,text) TO authenticated;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('2262be375edc33d715c8a047c29ac980830d34497f0946b449c043e33b683310',1798261200000);
COMMIT;
