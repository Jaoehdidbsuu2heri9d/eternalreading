-- O fim da primeira era. Execute uma vez após 0097.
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
      ('0097_grande_ruptura', '16b7de5479f89e7c7aa25b6f04337f8b8f405bfcd984655c5c3cae8e791c2f63', 1798896000000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1798982400000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0098. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>98 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0097. Nada aplicado.';
 END IF;
END $check$;
-- O fim da primeira era · 30 and 31 December in São Paulo.
CREATE SCHEMA era;
REVOKE ALL ON SCHEMA era FROM PUBLIC,anon,authenticated;
ALTER TABLE anomaly.events ADD COLUMN finale boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX era_one_final ON anomaly.events(finale) WHERE finale;
ALTER FUNCTION anomaly.open_event(boolean,text) RENAME TO ordinary_event;
CREATE FUNCTION anomaly.open_event(manual boolean,chosen text DEFAULT NULL) RETURNS anomaly.events
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE opening constant timestamptz:='2026-12-31 00:00 America/Sao_Paulo';
 e anomaly.events; life int;
BEGIN
 IF now()>=opening OR now()<opening-interval '48 hours' THEN RETURN anomaly.ordinary_event(manual,chosen); END IF;
 SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
 -- Reserve the final day. Never overwrite an existing encounter or its participants.
 IF now()<opening-interval '24 hours' THEN
  IF manual THEN RAISE EXCEPTION 'Janela reservada para o Devorador de Eras'; END IF;
  RETURN e;
 END IF;
 IF manual THEN RAISE EXCEPTION 'Final da beta em andamento'; END IF;
 IF e.finale OR (e.ends_at>now() AND e.hp>0) THEN RETURN e; END IF;
 PERFORM pg_advisory_xact_lock(95001,95);
 SELECT * INTO e FROM anomaly.events ORDER BY id DESC LIMIT 1;
 IF e.finale OR (e.ends_at>now() AND e.hp>0) THEN RETURN e; END IF;
 SELECT greatest(500,round(count(*)*3.2))::int INTO life FROM public.chapter_reads
 WHERE read_on BETWEEN date '2026-12-23' AND date '2026-12-29';
 INSERT INTO anomaly.events(boss,started_at,ends_at,next_at,maximum,hp,prize,tier,finale)
 VALUES('O Devorador de Eras',opening-interval '24 hours',opening,
 CASE WHEN (SELECT mode FROM anomaly.schedule)='weekly' THEN opening+interval '6 days' ELSE opening+interval '1 hour' END,life,life,20,4,true) RETURNING * INTO e;
 RETURN e;
END $$;
REVOKE ALL ON FUNCTION anomaly.open_event(boolean,text) FROM PUBLIC,anon,authenticated;
-- Existing plans stay queued. Do not accept new appointments in the reserved window.
CREATE FUNCTION era.reserve_finale() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.appointment >= '2026-12-29 00:00 America/Sao_Paulo'::timestamptz
 AND NEW.appointment < '2026-12-31 00:00 America/Sao_Paulo'::timestamptz
 THEN RAISE EXCEPTION 'Janela reservada para o Devorador de Eras. Agende para 31/12 ou depois.'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER era_reserve BEFORE UPDATE OF appointment ON anomaly.schedule
 FOR EACH ROW WHEN (NEW.appointment IS DISTINCT FROM OLD.appointment) EXECUTE FUNCTION era.reserve_finale();
-- Preserve the existing reading transaction and its idempotency checks.
CREATE OR REPLACE FUNCTION anomaly.strike(u uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e anomaly.events; previous int; dealt int; remaining int; hit jsonb; phase int;
BEGIN
  e:=anomaly.current_event();
  IF e.id IS NULL OR e.hp=0 OR e.ends_at<=now() THEN RETURN NULL; END IF;
  SELECT hits INTO previous FROM anomaly.contributions WHERE uid=u AND encounter=e.id;
  hit:=anomaly.roll_hit(u,coalesce(previous,0));
  SELECT hp INTO remaining FROM anomaly.events WHERE id=e.id AND hp>0 AND ends_at>now() FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  phase:=CASE WHEN e.finale THEN 5-ceil(5.0*remaining/e.maximum)::int+1 WHEN remaining<=e.maximum/4 THEN 3 WHEN remaining<=e.maximum/2 THEN 2 ELSE 1 END;
  dealt:=least(remaining,greatest(1,(hit->>'raw')::int + CASE phase WHEN 5 THEN 12 WHEN 4 THEN -6 WHEN 2 THEN -e.tier WHEN 3 THEN e.tier*2 ELSE 0 END));
  INSERT INTO anomaly.contributions AS a(uid,encounter,hits,damage,guild)
    VALUES(u,e.id,1,dealt,(SELECT faction_slug FROM public.user_factions WHERE user_id=u))
    ON CONFLICT(uid,encounter) DO UPDATE SET hits=a.hits+1,damage=a.damage+excluded.damage
    RETURNING hits INTO previous;
  UPDATE anomaly.events SET hp=hp-dealt,fighters=fighters+(previous=1)::int WHERE id=e.id;
  RETURN (hit-'raw')||jsonb_build_object('id',e.id,'boss',e.boss,'phase',phase,'damage',dealt,'hp',remaining-dealt,'maximum',e.maximum);
END $$;

CREATE TABLE era.roles(uid uuid REFERENCES auth.users ON DELETE CASCADE, role_name text, hits int NOT NULL, PRIMARY KEY(uid,role_name));
CREATE TABLE era.records(uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE, joined timestamptz, chapters int, first_work text, streak int, victories int, position bigint, role_name text, measured boolean);
CREATE TABLE era.stamp(done boolean PRIMARY KEY CHECK(done));
CREATE TABLE era.rewards(uid uuid REFERENCES auth.users ON DELETE CASCADE, code text, PRIMARY KEY(uid,code));
CREATE TABLE era.settings(uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE, share boolean NOT NULL DEFAULT false);
CREATE TABLE era.shelves(uid uuid REFERENCES auth.users ON DELETE CASCADE,work uuid REFERENCES public.manga ON DELETE CASCADE, kind text CHECK(kind IN ('Favoritas','Maratona','Descobertas','Clube')),created timestamptz DEFAULT now(), PRIMARY KEY(uid,kind,work));
CREATE TABLE era.reactions(uid uuid REFERENCES auth.users ON DELETE CASCADE,comment_id uuid REFERENCES public.comments ON DELETE CASCADE,emote text NOT NULL CHECK(emote IN ('fogo','coroa','choro','choque')),PRIMARY KEY(uid,comment_id));
CREATE TABLE era.media(comment_id uuid PRIMARY KEY REFERENCES public.comments ON DELETE CASCADE, created timestamptz DEFAULT now(),approved boolean, mime text NOT NULL, payload bytea);
CREATE TABLE era.health(uid uuid REFERENCES auth.users ON DELETE CASCADE,kind text, platform text, browser text, screen text, seen timestamptz DEFAULT now(), PRIMARY KEY(uid,kind));
CREATE INDEX era_health_time ON era.health(seen);
CREATE INDEX era_shelf_feed ON era.shelves(created DESC);
CREATE INDEX era_works ON era.shelves(work,kind);
CREATE INDEX era_emotes ON era.reactions(comment_id);
CREATE INDEX era_queue ON era.media(created) WHERE approved IS NULL;
CREATE INDEX IF NOT EXISTS era_favorites_time ON public.favorites(created_at,manga_id);
CREATE INDEX IF NOT EXISTS era_comments_time ON public.comments(created_at,manga_id) WHERE NOT hidden;
CREATE INDEX era_positions ON era.records(position,joined,uid);
CREATE FUNCTION era.read_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO era.roles SELECT NEW.user_id,role_name,1 FROM public.rpg_players WHERE player=NEW.user_id AND role_name IS NOT NULL
 ON CONFLICT(uid,role_name) DO UPDATE SET hits=era.roles.hits+1;
 RETURN NEW;
END $$;
CREATE TRIGGER era_role AFTER INSERT ON public.chapter_reads FOR EACH ROW
 WHEN (NEW.read_at < '2026-12-31 00:00 America/Sao_Paulo'::timestamptz) EXECUTE FUNCTION era.read_role();
-- Seal once, including members without valid chapters. No chapter or wallet writes.
CREATE FUNCTION era.seal() RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE opening constant timestamptz:='2026-12-31 00:00 America/Sao_Paulo';
BEGIN
 IF now()<opening OR EXISTS(SELECT FROM era.stamp) THEN RETURN; END IF;
 INSERT INTO era.stamp VALUES(true) ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN; END IF;
 INSERT INTO era.records
 WITH reads AS MATERIALIZED (SELECT user_id,read_at,read_on,manga_id FROM public.chapter_reads WHERE read_at<opening),
 totals AS (SELECT user_id,count(*) n FROM reads GROUP BY user_id),
 firsts AS (SELECT DISTINCT ON(user_id) user_id,manga_id FROM reads ORDER BY user_id,read_at,manga_id),
 days AS (SELECT user_id,read_on-row_number() OVER(PARTITION BY user_id ORDER BY read_on)::int grp FROM (SELECT DISTINCT user_id,read_on FROM reads) r),
 streaks AS (SELECT user_id,max(n) n FROM (SELECT user_id,grp,count(*) n FROM days GROUP BY 1,2) s GROUP BY user_id),
 wins AS (SELECT c.uid,count(*) n FROM anomaly.contributions c JOIN anomaly.events e ON e.id=c.encounter WHERE e.ends_at<=opening AND e.hp=0 AND NOT e.cancelled GROUP BY c.uid),
 roles AS (SELECT DISTINCT ON(uid) uid,role_name FROM era.roles ORDER BY uid,hits DESC,role_name)
 SELECT u.id,u.created_at,coalesce(t.n,0),m.title,coalesce(s.n,0),coalesce(w.n,0),
 CASE WHEN t.n>0 THEN row_number() OVER(ORDER BY coalesce(t.n,0) DESC,pr.xp DESC,u.id) END,
 coalesce(r.role_name,p.role_name),r.role_name IS NOT NULL
 FROM auth.users u JOIN public.profiles pr ON pr.id=u.id LEFT JOIN totals t ON t.user_id=u.id
 LEFT JOIN firsts f ON f.user_id=u.id LEFT JOIN public.manga m ON m.id=f.manga_id
 LEFT JOIN streaks s ON s.user_id=u.id LEFT JOIN wins w ON w.uid=u.id
 LEFT JOIN public.rpg_players p ON p.player=u.id LEFT JOIN roles r ON r.uid=u.id
 WHERE u.created_at<opening;
END $$;
-- Track the last recorded class even if the reader changes it before opening the archive.
CREATE FUNCTION era.freeze_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF now()>='2026-12-31 00:00 America/Sao_Paulo'::timestamptz AND NOT EXISTS(SELECT FROM era.stamp)
 THEN PERFORM era.seal(); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER era_last_role BEFORE INSERT OR UPDATE OF role_name ON public.rpg_players
 FOR EACH STATEMENT EXECUTE FUNCTION era.freeze_role();
INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort,required_slots)
 VALUES('era-ascent','Ascensão estelar','Cinco estrelas de prestígio após o nível 100.','original','#ffd18a','#957eff',true,2,ARRAY['frame','title','badge']);
INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,exclusive_tag,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
 SELECT 'era-star-'||s||'-'||slot,'era-ascent',
 (CASE slot WHEN 'frame' THEN 'Órbita' WHEN 'badge' THEN 'Brasão' ELSE 'Título' END)||' · '||label,
 'Ascensão · '||s||' ★ de prestígio',slot,'mythic',tone,'pulse',CASE WHEN slot='frame' THEN 'fantasia' END,
 NULL,'{}',1300+3*s+pos,NULL,1,'free',true,false,'exclusive','keep',true
 FROM (VALUES(1,'Andarilho Celeste','#77f0ce'),(2,'Vigia Lunar','#70caff'),(3,'Herdeiro Astral','#c499ff'),(4,'Arconte Solar','#ff9175'),(5,'Soberano do Infinito','#ffda73')) stars(s,label,tone)
 CROSS JOIN (VALUES('frame',1),('badge',2),('title',3)) slots(slot,pos);
-- Only authenticated summaries cross the API. There is no client write access to these tables.
CREATE FUNCTION era.legacy(u uuid, action text, code_in text, term text) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE opening constant timestamptz:='2026-12-31 00:00 America/Sao_Paulo';
 age_days int:= (now() AT TIME ZONE 'America/Sao_Paulo')::date-date '2026-12-31';
 boss anomaly.events; attacks int; bonus int; chapters int; days int; books int;
 lev int; stars int; chest int; archive jsonb; pioneers jsonb; wall jsonb; winner boolean; unlocked int;
BEGIN
 PERFORM era.seal();
 IF age_days=-1 THEN PERFORM anomaly.open_event(false); END IF;
 SELECT * INTO boss FROM anomaly.events WHERE finale;
 SELECT hits INTO attacks FROM anomaly.contributions WHERE uid=u AND encounter=boss.id;
 attacks:=coalesce(attacks,0);
 winner:=coalesce(boss.hp=0 AND NOT boss.cancelled,false);
 SELECT level INTO lev FROM public.profiles WHERE id=u;
 SELECT count(*),count(DISTINCT read_on),count(DISTINCT manga_id)
 INTO chapters,days,books FROM public.chapter_reads WHERE user_id=u AND read_on BETWEEN date '2026-12-31' AND date '2027-01-06';
 SELECT count(*) INTO unlocked FROM public.chapter_reads WHERE user_id=u;
 stars:=CASE WHEN lev>=100 THEN least(5,1+unlocked/500) ELSE 0 END;
 IF action='prestige' THEN
  IF stars=0 THEN RAISE EXCEPTION 'Nível 100 necessário'; END IF;
  INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
    SELECT u,c.id,false,'era_ascent' FROM public.cosmetics c
    WHERE c.collection_slug='era-ascent' AND c.active AND c.availability='exclusive' AND NOT c.in_shop
      AND c.slug IN (SELECT 'era-star-'||n||'-'||c.kind FROM generate_series(1,stars) n)
    ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
 ELSIF action='claim' THEN
  IF age_days NOT BETWEEN 0 AND 6 THEN RAISE EXCEPTION 'Fora da semana de lançamento'; END IF;
  bonus:=CASE
   WHEN code_in='victory' AND winner THEN 5
   WHEN code_in='final' AND attacks>0 THEN CASE WHEN attacks>=15 THEN 12 WHEN attacks>=5 THEN 7 ELSE 3 END
   WHEN code_in='welcome' AND EXISTS(SELECT FROM auth.users WHERE id=u AND created_at>=opening) THEN 5
   WHEN code_in='first' AND chapters>=1 THEN 2
   WHEN code_in='explore' AND books>=3 THEN 4
   WHEN code_in='return' AND days>=3 THEN 6
   WHEN code_in='marathon' AND chapters>=20 THEN 8 END;
  IF bonus IS NULL THEN RAISE EXCEPTION 'Objetivo pendente'; END IF;
  INSERT INTO era.rewards VALUES(u,code_in) ON CONFLICT DO NOTHING;
  IF FOUND THEN
   IF public.coins_apply(u,bonus,'event','Primeira era · '||code_in,'era:'||code_in||':'||u,NULL,NULL) IS NULL THEN RAISE EXCEPTION 'Crédito indisponível'; END IF;
   chest:=bonus;
  END IF;
 END IF;
 SELECT to_jsonb(r)-'uid'||jsonb_build_object('username',p.username,'serial',uc.edition_no)
 INTO archive FROM era.records r JOIN public.profiles p ON p.id=r.uid
 LEFT JOIN public.user_cosmetics uc ON uc.user_id=r.uid AND uc.cosmetic_id=(SELECT id FROM public.cosmetics WHERE slug='first-dawn-frame')
 WHERE r.uid=u;
 SELECT jsonb_agg(t) INTO wall FROM (
   SELECT p.username,r.position,r.chapters FROM era.records r JOIN public.profiles p ON p.id=r.uid
   WHERE term='' OR lower(p.username)=lower(term) ORDER BY r.position,r.joined,r.uid LIMIT 50
 ) t;
 SELECT jsonb_agg(t) INTO pioneers FROM (
  SELECT p.username,min(r.read_at) moment FROM public.chapter_reads r JOIN public.profiles p ON p.id=r.user_id
  WHERE r.read_at>=opening AND r.read_at<opening+interval '7 days' GROUP BY p.id,p.username ORDER BY moment,p.id LIMIT 20
 ) t;
 RETURN jsonb_build_object('day',age_days+1,'archive',archive,'wall',coalesce(wall,'[]'),'pioneers',coalesce(pioneers,'[]'),
 'level',lev,'total',unlocked,'stars',stars,'owned',(SELECT count(*) FROM public.user_cosmetics a JOIN public.cosmetics c ON c.id=a.cosmetic_id WHERE a.user_id=u AND c.collection_slug='era-ascent' AND c.kind='frame'),
 'reads',chapters,'books',books,'days',days,'amount',coalesce(chest,0),'claimed',ARRAY(SELECT code FROM era.rewards WHERE uid=u),
 'newcomer',EXISTS(SELECT FROM auth.users WHERE id=u AND created_at>=opening),
 'boss',CASE WHEN boss.id IS NOT NULL THEN jsonb_build_object('id',boss.id,'won',winner,'hits',attacks,'fighters',boss.fighters,'hp',boss.hp,'max',boss.maximum,'cancelled',boss.cancelled) END);
END $$;
CREATE TABLE era.charts(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),generated timestamptz,works jsonb);
CREATE FUNCTION era.trends(u uuid,kind text) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE data jsonb; result jsonb; stamp timestamptz;
BEGIN
 IF kind NOT IN ('today','live','gems','finish','talk','love','taste','growth') THEN RAISE EXCEPTION 'Filtro inválido'; END IF;
 SELECT generated,works INTO stamp,data FROM era.charts;
 IF (stamp IS NULL OR stamp<now()-interval '90 seconds') AND (data IS NULL OR pg_try_advisory_xact_lock(98001,1)) THEN
  IF data IS NULL THEN PERFORM pg_advisory_xact_lock(98001,1); END IF;
  SELECT generated,works INTO stamp,data FROM era.charts;
  IF stamp IS NULL OR stamp<now()-interval '90 seconds' THEN
   WITH reads AS (
    SELECT manga_id,count(*) FILTER(WHERE read_at>now()-interval '24 hours') today,
     count(*) FILTER(WHERE read_at<=now()-interval '24 hours') prior
    FROM public.chapter_reads WHERE read_at>now()-interval '48 hours' GROUP BY 1
   ), fav AS (SELECT manga_id,count(*) n FROM public.favorites WHERE created_at>now()-interval '7 days' GROUP BY 1),
   talk AS (SELECT c.manga_id,c.chapter_id,h.number,count(*) n FROM public.comments c JOIN public.chapters h ON h.id=c.chapter_id
    WHERE NOT c.hidden AND c.created_at>now()-interval '7 days' AND h.status='published' AND h.published_at<=now() AND h.deleted_at IS NULL GROUP BY 1,2,3),
   top AS (SELECT DISTINCT ON(manga_id) manga_id,number,n FROM talk ORDER BY manga_id,n DESC,number DESC),
   final AS (SELECT DISTINCT ON(c.manga_id) c.manga_id,c.id FROM public.chapters c JOIN public.manga m ON m.id=c.manga_id
    WHERE m.status='completed' AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now() ORDER BY c.manga_id,c.number DESC,c.id),
   complete AS (SELECT f.manga_id,count(DISTINCT r.user_id) n FROM final f JOIN public.chapter_reads r ON r.chapter_id=f.id WHERE r.read_at>now()-interval '7 days' GROUP BY 1)
   SELECT coalesce(jsonb_agg(jsonb_build_object('id',m.id,'today',coalesce(r.today,0),'prior',coalesce(r.prior,0),
    'love',coalesce(f.n,0),'talk',coalesce(t.n,0),'number',t.number,'finish',coalesce(c.n,0))),'[]')
   INTO data FROM public.manga m LEFT JOIN reads r ON r.manga_id=m.id LEFT JOIN fav f ON f.manga_id=m.id
   LEFT JOIN top t ON t.manga_id=m.id LEFT JOIN complete c ON c.manga_id=m.id
   WHERE m.published AND m.deleted_at IS NULL AND coalesce(r.today,f.n,t.n,c.n) IS NOT NULL;
   stamp:=now();
   INSERT INTO era.charts VALUES(true,stamp,data) ON CONFLICT(singleton) DO UPDATE SET works=excluded.works,generated=excluded.generated;
  END IF;
 END IF;
 WITH genres AS (SELECT g.genre_id,count(*) n FROM public.chapter_reads r JOIN public.manga_genres g ON g.manga_id=r.manga_id
  WHERE kind='taste' AND r.user_id=u GROUP BY 1 ORDER BY 2 DESC LIMIT 5),
 metrics AS (SELECT * FROM jsonb_to_recordset(data) AS d(id uuid,today int,prior int,love int,talk int,number numeric,finish int)),
 scores AS (
 SELECT m.title,m.slug,m.cover_url,m.age_rating,m.id,d.number,d.prior,d.today,
 CASE kind WHEN 'today' THEN d.today WHEN 'live' THEN l.n WHEN 'love' THEN d.love WHEN 'talk' THEN d.talk
 WHEN 'finish' THEN d.finish WHEN 'growth' THEN d.today-d.prior
 WHEN 'gems' THEN CASE WHEN m.views<10000 AND d.today<50 THEN d.love END
 WHEN 'taste' THEN (SELECT count(*) FROM genres g JOIN public.manga_genres mg ON mg.genre_id=g.genre_id WHERE mg.manga_id=m.id)
 END score FROM public.manga m LEFT JOIN metrics d ON d.id=m.id
 LEFT JOIN (SELECT c.manga_id,count(*) n FROM public.reader_signals s JOIN public.chapters c ON c.id=s.chapter
  WHERE trends.kind='live' AND s.kind='active' AND s.seen>now()-interval '90 seconds' GROUP BY 1) l ON l.manga_id=m.id
 WHERE m.published AND m.deleted_at IS NULL AND (kind<>'taste' OR NOT EXISTS(SELECT FROM public.chapter_reads r WHERE r.user_id=u AND r.manga_id=m.id)))
 SELECT coalesce(jsonb_agg(t),'[]') INTO result FROM (SELECT * FROM scores WHERE score>0 ORDER BY score DESC,today DESC NULLS LAST,id LIMIT 20) t;
 RETURN jsonb_build_object('items',result,'generated',stamp);
END $$;
CREATE FUNCTION era.social(u uuid,op text,args jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE w uuid:=(args->>'work')::uuid; buddy uuid:=(args->>'peer')::uuid;
 term text:=left(trim(coalesce(args->>'term','')),70); shelf text:=args->>'shelf';
 recent jsonb; shelf_rows jsonb; matches jsonb; clubs jsonb; percent int; compatible boolean;
BEGIN
 IF op='sharing' THEN
  INSERT INTO era.settings VALUES(u,coalesce(args->'enabled'='true',false)) ON CONFLICT(uid) DO UPDATE SET share=excluded.share;
 ELSIF op='shelf' THEN
  IF w IS NULL OR shelf IS NULL OR shelf NOT IN ('Favoritas','Maratona','Descobertas','Clube') THEN RAISE EXCEPTION 'Seleção inválida'; END IF;
  PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
  IF args->'enabled'='true' THEN
   IF NOT EXISTS(SELECT FROM public.manga WHERE id=w AND published AND deleted_at IS NULL) THEN RAISE EXCEPTION 'Obra indisponível'; END IF;
   IF (SELECT count(*) FROM era.shelves WHERE uid=u AND kind=shelf)>=30 THEN RAISE EXCEPTION 'Limite de 30 obras por lista'; END IF;
   INSERT INTO era.shelves(uid,work,kind) VALUES(u,w,shelf) ON CONFLICT DO NOTHING;
  ELSE DELETE FROM era.shelves WHERE uid=u AND kind=shelf AND work=w; END IF;
 END IF;
 IF buddy IS NOT NULL THEN
  IF NOT EXISTS(SELECT FROM public.peer_links WHERE a=least(u,buddy) AND b=greatest(u,buddy) AND thread IS NOT NULL AND NOT block_a AND NOT block_b) THEN RAISE EXCEPTION 'Amizade necessária'; END IF;
  SELECT count(*)=2 INTO compatible FROM era.settings WHERE uid IN (u,buddy) AND share;
  IF compatible THEN
   WITH tastes AS (SELECT g.genre_id,count(DISTINCT r.user_id) n FROM public.chapter_reads r JOIN public.manga_genres g ON g.manga_id=r.manga_id
    WHERE r.user_id IN (u,buddy) GROUP BY 1)
   SELECT round(100.0*count(*) FILTER(WHERE n=2)/nullif(count(*),0)) INTO percent FROM tastes;
  END IF;
 END IF;
 WITH friends AS (SELECT CASE WHEN a=u THEN b ELSE a END who FROM public.peer_links
   WHERE u IN(a,b) AND thread IS NOT NULL AND NOT block_a AND NOT block_b),
 posts AS (
  SELECT f.who,r.manga_id,r.read_at stamp,'Leu' label FROM friends f JOIN era.settings s ON s.uid=f.who AND s.share
  CROSS JOIN LATERAL (SELECT manga_id,read_at FROM public.chapter_reads WHERE user_id=f.who ORDER BY read_at DESC LIMIT 3) r
  UNION ALL SELECT f.who,z.work,z.created,'Adicionou em '||z.kind FROM friends f JOIN era.shelves z ON z.uid=f.who WHERE z.kind<>'Clube'
  UNION ALL SELECT f.who,c.manga_id,s.seen,'Lendo agora' FROM friends f JOIN era.settings a ON a.uid=f.who AND a.share JOIN public.reader_signals s ON s.person=f.who AND s.kind='active'
   JOIN public.chapters c ON c.id=s.chapter WHERE s.seen>now()-interval '90 seconds')
 SELECT coalesce(jsonb_agg(t),'[]') INTO recent FROM (
 SELECT p.username,m.title,m.slug,m.age_rating,r.stamp,r.label FROM posts r JOIN public.profiles p ON p.id=r.who JOIN public.manga m ON m.id=r.manga_id
 WHERE m.published AND m.deleted_at IS NULL ORDER BY r.stamp DESC LIMIT 30) t;
 SELECT coalesce(jsonb_agg(t),'[]') INTO shelf_rows FROM (
 SELECT x.uid=u mine,p.username,m.title,m.slug,m.age_rating,m.id,x.kind FROM era.shelves x JOIN public.profiles p ON p.id=x.uid JOIN public.manga m ON m.id=x.work
 WHERE m.published AND m.deleted_at IS NULL AND (x.uid=u OR (x.kind<>'Clube' AND (term='' OR lower(p.username)=lower(term))
 AND NOT EXISTS(SELECT FROM public.peer_links WHERE a=least(u,x.uid) AND b=greatest(u,x.uid) AND (block_a OR block_b))))
 ORDER BY (x.uid=u) DESC,x.created DESC LIMIT 160) t;
 SELECT coalesce(jsonb_agg(t),'[]') INTO matches FROM (
 SELECT m.id,m.title,m.slug,m.age_rating FROM public.manga m WHERE length(term)>1 AND m.published AND m.deleted_at IS NULL
 AND (position(lower(term) in lower(m.title))>0 OR m.slug=term) ORDER BY title LIMIT 16) t;
 SELECT coalesce(jsonb_agg(t),'[]') INTO clubs FROM (
 SELECT x.work id,m.title,m.slug,m.age_rating,count(*) members,bool_or(x.uid=u) joined,
 (SELECT count(*) FROM era.shelves j JOIN public.chapter_reads r ON j.uid=r.user_id AND j.work=r.manga_id
   WHERE j.kind='Clube' AND j.work=x.work AND r.read_at>=greatest(j.created,now()-interval '7 days')) reads
 FROM era.shelves x JOIN public.manga m ON m.id=x.work WHERE x.kind='Clube' AND m.published AND m.deleted_at IS NULL
 GROUP BY x.work,m.id,m.title,m.slug,m.age_rating ORDER BY joined DESC,members DESC,m.title LIMIT 40) t;
 RETURN jsonb_build_object('share',EXISTS(SELECT FROM era.settings WHERE uid=u AND share),'feed',recent,'lists',shelf_rows,'matches',matches,'clubs',clubs,
 'compatible',compatible,'percent',percent);
END $$;
CREATE FUNCTION public.era_hub(op text,args jsonb DEFAULT '{}') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); cid uuid:=(args->>'id')::uuid; result jsonb; payload bytea;
 media_type text:=args->>'mime'; signal text:=args->>'kind'; admin boolean;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na Eternal'; END IF;
 IF op IN ('legacy','claim','prestige') THEN RETURN era.legacy(u,op,args->>'code',left(trim(coalesce(args->>'term','')),64)); END IF;
 IF op='trends' THEN RETURN era.trends(u,coalesce(args->>'type','today')); END IF;
 IF op IN ('social','sharing','shelf') THEN RETURN era.social(u,op,args); END IF;
 IF op='signal' THEN
  IF signal IN ('gpu','stall','discard','script','blank','promise','image','sync')
    AND args->>'platform' IN ('Android','iOS','PC') AND args->>'browser' IN ('Chrome','Safari','Firefox','Edge','WebView','Outro')
    AND args->>'screen' IN ('Início','Ranking','Leitor','Perfil','RPG','Outras') THEN
   INSERT INTO era.health VALUES(u,signal,args->>'platform',args->>'browser',args->>'screen',now()) ON CONFLICT(uid,kind)
   DO UPDATE SET seen=now(),platform=excluded.platform,browser=excluded.browser,screen=excluded.screen WHERE era.health.seen<now()-interval '30 seconds';
  END IF;
  RETURN '{}'::jsonb;
 END IF;
 IF op='react' THEN
  IF NOT EXISTS(SELECT FROM public.comments WHERE id=cid AND NOT hidden) OR EXISTS(SELECT FROM public.comment_bans WHERE user_id=u) THEN RAISE EXCEPTION 'Reação indisponível'; END IF;
  IF args->>'emote' IS NULL THEN DELETE FROM era.reactions WHERE comment_id=cid AND uid=u;
  ELSE INSERT INTO era.reactions VALUES(u,cid,args->>'emote') ON CONFLICT(uid,comment_id) DO UPDATE SET emote=excluded.emote; END IF;
  RETURN '{}'::jsonb;
 ELSIF op='reactions' THEN
  SELECT coalesce(jsonb_object_agg(q.id,q.detail),'{}') INTO result FROM (
    SELECT c.id,jsonb_build_object('mine',max(r.emote) FILTER(WHERE r.uid=u),'media',a.approved,
    'counts',jsonb_build_object('fogo',count(*) FILTER(WHERE r.emote='fogo'),'coroa',count(*) FILTER(WHERE r.emote='coroa'),
    'choro',count(*) FILTER(WHERE r.emote='choro'),'choque',count(*) FILTER(WHERE r.emote='choque'))) detail
    FROM public.comments c LEFT JOIN era.reactions r ON r.comment_id=c.id LEFT JOIN era.media a ON a.comment_id=c.id
    WHERE NOT c.hidden AND c.id IN (SELECT x::uuid FROM jsonb_array_elements_text(args->'ids') x LIMIT 200)
    GROUP BY c.id,a.approved) q;
  RETURN result;
 ELSIF op='attach' THEN
  IF NOT EXISTS(SELECT FROM public.comments WHERE id=cid AND user_id=u AND parent_id IS NOT NULL AND NOT hidden AND created_at>=now()-interval '2 minutes')
   OR EXISTS(SELECT FROM public.comment_bans WHERE user_id=u) OR coalesce(length(args->>'file'),0) NOT BETWEEN 16 AND 699052 THEN RAISE EXCEPTION 'Anexo inválido'; END IF;
  payload:=decode(args->>'file','base64');
  IF octet_length(payload)>524288 OR NOT coalesce((media_type='image/gif' AND left(encode(substring(payload,1,6),'hex'),12) IN ('474946383761','474946383961'))
   OR (media_type='image/png' AND substring(payload,1,8)=decode('89504e470d0a1a0a','hex'))
   OR (media_type='image/jpeg' AND substring(payload,1,3)=decode('ffd8ff','hex')),false) THEN RAISE EXCEPTION 'Formato inválido'; END IF;
  PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
  IF (SELECT count(*) FROM era.media m JOIN public.comments c ON c.id=m.comment_id WHERE c.user_id=u AND m.created>now()-interval '1 day')>=5
  THEN RAISE EXCEPTION 'Limite diário de anexos'; END IF;
  INSERT INTO era.media(comment_id,mime,payload) VALUES(cid,media_type,payload);
  RETURN '{}'::jsonb;
 END IF;
 admin:=coalesce(public.has_role(u,'admin'),false);
 IF op='image' THEN
  SELECT to_jsonb('data:'||m.mime||';base64,'||replace(encode(m.payload,'base64'),E'\n','')) INTO result
   FROM era.media m JOIN public.comments c ON c.id=m.comment_id
   WHERE m.comment_id=cid AND (admin OR (m.approved AND NOT c.hidden));
  IF result IS NULL THEN RAISE EXCEPTION 'Imagem indisponível'; END IF;
  RETURN result;
 END IF;
 IF NOT admin THEN RAISE EXCEPTION 'Acesso restrito' USING ERRCODE='42501'; END IF;
 IF op='health' THEN
  SELECT coalesce(jsonb_agg(t),'[]') INTO result FROM (SELECT kind,platform,browser,screen,count(*) affected FROM era.health
   WHERE seen>now()-interval '24 hours' GROUP BY 1,2,3,4 ORDER BY affected DESC LIMIT 30) t;
  RETURN result;
 END IF;
 IF op='review' THEN
  IF cid IS NOT NULL THEN
    UPDATE era.media SET approved=coalesce(args->'approve'='true',false),payload=CASE WHEN args->'approve'='true' THEN era.media.payload END
     WHERE comment_id=cid AND (approved IS NULL OR approved=true AND args->'approve'='false');
    IF FOUND THEN INSERT INTO public.admin_logs(actor_id,action,details) VALUES(u,'era_review',jsonb_build_object('id',cid,'approved',args->'approve')); END IF;
  END IF;
  SELECT coalesce(jsonb_agg(t),'[]') INTO result FROM (SELECT comment_id id,m.created,p.username,c.body,m.approved FROM era.media m
   JOIN public.comments c ON m.comment_id=c.id JOIN public.profiles p ON p.id=c.user_id WHERE m.approved IS NULL OR m.approved
   ORDER BY m.approved NULLS FIRST,m.created DESC LIMIT 40) t;
  RETURN result;
 END IF;
 RAISE EXCEPTION 'Ação inválida';
END $$;
REVOKE ALL ON FUNCTION public.era_hub(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.era_hub(text,jsonb) TO authenticated;
-- The existing comment policies, validation, limits and notifications still run as the reader.
CREATE FUNCTION public.era_reply(args jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE cid uuid;
BEGIN
 INSERT INTO public.comments(user_id,manga_id,chapter_id,parent_id,body,is_spoiler)
 VALUES(auth.uid(),(args->>'manga_id')::uuid,(args->>'chapter_id')::uuid,(args->>'parent_id')::uuid,args->>'body',coalesce(args->'is_spoiler'='true',false)) RETURNING id INTO cid;
 PERFORM public.era_hub('attach',jsonb_build_object('id',cid,'file',args->>'file','mime',args->>'mime'));
 RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.era_reply(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.era_reply(jsonb) TO authenticated;
DO $$ DECLARE t text; BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='era' LOOP
  EXECUTE format('ALTER TABLE era.%I ENABLE ROW LEVEL SECURITY',t);
 END LOOP;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA era FROM PUBLIC,anon,authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA era FROM PUBLIC,anon,authenticated;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('df8af8670b1d0ac06675af233a77838eb72555e8ee1df49f6db0cf0aa2c08566',1798982400000);
NOTIFY pgrst, 'reload schema';
COMMIT;
