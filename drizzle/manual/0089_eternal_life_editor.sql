-- Eternal Life. Execute uma vez após 0088.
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
      ('0088_eternal_pulse', 'f37b49b84a5066118dfe88ebcd307139a1ff425ee3e436c224318c8448e29352', 1798254000000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1798257600000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0089. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>89 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0088. Nada aplicado.';
 END IF;
END $check$;
CREATE SCHEMA life;
REVOKE ALL ON SCHEMA life FROM PUBLIC,anon,authenticated;
CREATE TABLE life.art(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), creator uuid REFERENCES auth.users ON DELETE SET NULL,
 title text NOT NULL CHECK(length(title) BETWEEN 2 AND 38),
 hue int NOT NULL CHECK(hue BETWEEN 0 AND 359), accent int NOT NULL CHECK(accent BETWEEN 0 AND 359),
 motif text NOT NULL CHECK(motif IN ('moon','rose','ice','star','flame','wave')),
 speed int NOT NULL CHECK(speed BETWEEN 2 AND 12),
 signature text NOT NULL CHECK(length(signature)<=48),
 state text DEFAULT 'private' CHECK(state IN ('private','review','shop','rejected','market')),
 price int DEFAULT 0 CHECK(price BETWEEN 0 AND 5000), slot int, created timestamptz DEFAULT now()
);
INSERT INTO life.art(title,hue,accent,motif,speed,signature,state,price,slot) VALUES
('Rosa de Obsidiana',335,14,'rose',7,'Entre espinhos e estrelas','market',90,0),
('Inverno Boreal',193,262,'ice',9,'O frio também floresce','market',75,1),
('Lua de Cobre',31,349,'moon',5,'Guardião do poente','market',80,2),
('Maré Espectral',164,221,'wave',8,'A maré sempre volta','market',70,3),
('Estrela de Vésper',266,48,'star',4,'Acima das nuvens','market',100,4),
('Cinzas do Sol',12,49,'flame',3,'Renasço em cada página','market',95,5);
CREATE TABLE life.owned(uid uuid REFERENCES auth.users ON DELETE CASCADE, art uuid REFERENCES life.art ON DELETE CASCADE,
 receipt uuid UNIQUE REFERENCES public.loot_openings ON DELETE SET NULL,PRIMARY KEY(uid,art));
CREATE TABLE life.reader(uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE, equipped uuid REFERENCES life.art ON DELETE SET NULL, share boolean DEFAULT false);
CREATE TABLE life.stamps(uid uuid REFERENCES auth.users ON DELETE CASCADE, manga uuid REFERENCES public.manga ON DELETE CASCADE, serial bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 finished timestamptz NOT NULL, chapters int NOT NULL, PRIMARY KEY(uid,manga));
CREATE TABLE life.bonds(thread uuid PRIMARY KEY REFERENCES public.peer_links(thread) ON UPDATE RESTRICT ON DELETE CASCADE,
 proposer uuid NOT NULL, ring int NOT NULL CHECK(ring BETWEEN 0 AND 3), wedding boolean NOT NULL,
 serial bigint GENERATED ALWAYS AS IDENTITY UNIQUE, sealed timestamptz);
CREATE TABLE life.guests(thread uuid REFERENCES life.bonds ON DELETE CASCADE, uid uuid REFERENCES auth.users ON DELETE CASCADE, PRIMARY KEY(thread,uid));
CREATE TABLE life.album(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,thread uuid REFERENCES life.bonds ON DELETE CASCADE,uid uuid REFERENCES auth.users ON DELETE CASCADE,
 moment text NOT NULL CHECK(length(moment) BETWEEN 1 AND 160), created timestamptz DEFAULT now());
CREATE TABLE life.houses(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), surname text NOT NULL CHECK(surname ~ '^[[:alnum:]À-ÿ ]{3,24}$'), crest int NOT NULL CHECK(crest BETWEEN 0 AND 5),
 color int NOT NULL CHECK(color BETWEEN 0 AND 359), manor int NOT NULL CHECK(manor BETWEEN 0 AND 2), founded timestamptz DEFAULT now());
CREATE UNIQUE INDEX life_surname ON life.houses(lower(surname));
CREATE TABLE life.members(uid uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,house uuid NOT NULL REFERENCES life.houses ON DELETE CASCADE,
 mentor uuid REFERENCES auth.users ON DELETE SET NULL, joined timestamptz DEFAULT now(), heirloom int CHECK(heirloom BETWEEN 0 AND 5));
CREATE INDEX life_members_house ON life.members(house,joined);
CREATE TABLE life.invites(house uuid REFERENCES life.houses ON DELETE CASCADE,uid uuid REFERENCES auth.users ON DELETE CASCADE,
 mentor uuid REFERENCES life.members ON DELETE CASCADE, PRIMARY KEY(house,uid));
CREATE TABLE life.chronicle(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,house uuid REFERENCES life.houses ON DELETE CASCADE,entry text,created timestamptz DEFAULT now());
CREATE TABLE life.duels(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),host uuid REFERENCES life.houses ON DELETE CASCADE,guest uuid REFERENCES life.houses ON DELETE CASCADE,starts timestamptz, sent timestamptz DEFAULT now(),CHECK(host<>guest));
CREATE TABLE life.contenders(duel uuid REFERENCES life.duels ON DELETE CASCADE,uid uuid REFERENCES auth.users ON DELETE CASCADE,house uuid REFERENCES life.houses ON DELETE CASCADE,PRIMARY KEY(duel,uid));
--> statement-breakpoint
CREATE FUNCTION life.unlink() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF OLD.thread IS DISTINCT FROM NEW.thread OR (OLD.together_since IS NOT NULL AND NEW.together_since IS NULL) THEN
 DELETE FROM life.bonds WHERE thread=OLD.thread AND (OLD.thread IS DISTINCT FROM NEW.thread OR wedding);
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER life_unlink BEFORE UPDATE ON public.peer_links FOR EACH ROW EXECUTE FUNCTION life.unlink();
--> statement-breakpoint
CREATE TABLE public.life_audio(
 comment_id uuid PRIMARY KEY REFERENCES public.comments ON DELETE CASCADE,
 mime text NOT NULL CHECK(mime IN('audio/ogg','audio/webm','audio/mp4')),
 clip text NOT NULL CHECK(length(clip) BETWEEN 80 AND 350000 AND clip ~ '^[A-Za-z0-9+/]+=*$'),
 peaks int[] NOT NULL CHECK(cardinality(peaks)=24 AND 0<=ALL(peaks) AND 100>=ALL(peaks))
);
ALTER TABLE public.life_audio ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.life_audio FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT ON public.life_audio TO authenticated;
CREATE POLICY voice_visible ON public.life_audio FOR SELECT TO authenticated USING(
 EXISTS(SELECT FROM public.comments c WHERE c.id=comment_id AND (NOT c.hidden OR public.has_role(auth.uid(),'admin'))));
CREATE POLICY voice_author ON public.life_audio FOR INSERT TO authenticated WITH CHECK(
 EXISTS(SELECT FROM public.comments c WHERE c.id=comment_id AND c.user_id=auth.uid() AND NOT c.hidden AND c.created_at>now()-interval '1 minute'));
--> statement-breakpoint
-- Invoker preserves comments_guard, report handling and existing row policies.
CREATE FUNCTION public.life_voice(args jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE cid uuid;
BEGIN
 INSERT INTO public.comments(user_id,manga_id,chapter_id,parent_id,body,is_spoiler)
 VALUES(auth.uid(),(args->>'manga_id')::uuid,(args->>'chapter_id')::uuid,(args->>'parent_id')::uuid,args->>'body',(args->>'is_spoiler')::boolean) RETURNING id INTO cid;
 INSERT INTO public.life_audio VALUES(cid,args->>'mime',args->>'clip',ARRAY(SELECT jsonb_array_elements_text(args->'peaks')::int));
 RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.life_voice(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.life_voice(jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION life.badge(who uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT jsonb_build_object('id',who,'art',(SELECT to_jsonb(a)-'creator' FROM life.reader r JOIN life.art a ON r.equipped=a.id WHERE r.uid=who),
 'house',(SELECT to_jsonb(h)||jsonb_build_object('heirloom',m.heirloom) FROM life.members m JOIN life.houses h ON h.id=m.house WHERE m.uid=who),
 'bonds',coalesce((SELECT jsonb_agg(jsonb_build_object('name',f.username,'peer',f.id,'serial',b.serial,'ring',b.ring,'wedding',b.wedding,'left',l.a=who)) FROM public.peer_links l JOIN life.bonds b USING(thread)
 JOIN public.profiles f ON f.id=CASE WHEN who=l.a THEN l.b ELSE l.a END WHERE who IN(l.a,l.b) AND b.sealed IS NOT NULL AND (NOT b.wedding OR (l.show_a AND l.show_b))),'[]'))
$$;
CREATE FUNCTION life.book(who uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('serial',s.serial,'finished',s.finished,'chapters',s.chapters,'title',m.title,'slug',m.slug,'rating',e.rating) ORDER BY s.finished DESC),'[]')
 FROM life.stamps s JOIN public.manga m ON m.id=s.manga LEFT JOIN public.library_entries e ON e.user_id=s.uid AND e.manga_id=s.manga
 WHERE s.uid=who AND m.published AND m.deleted_at IS NULL AND (who=auth.uid() OR EXISTS(SELECT FROM life.reader r WHERE r.uid=who AND r.share))
$$;
CREATE FUNCTION life.score(d uuid,h uuid) RETURNS bigint LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT count(*) FROM life.duels x JOIN life.contenders c ON c.duel=x.id JOIN public.chapter_reads r ON r.user_id=c.uid AND r.read_at>=x.starts AND r.read_at<x.starts+interval '7 days'
 WHERE x.id=d AND c.house=h
$$;
--> statement-breakpoint
CREATE FUNCTION public.eternal_life(op text,args jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); k uuid:=(args->>'id')::uuid; t uuid:=(args->>'peer')::uuid; pair public.peer_links; bond life.bonds; design life.art;
 h uuid; leader uuid; other uuid; parent uuid; sid uuid; who text; family text; day date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
 cycle int:=floor((day-date '2025-01-03')/7.0)::int; visiting boolean:=extract(isodow FROM day) IN (5,6,7);
 admin boolean:=coalesce(public.has_role(u,'admin'),false); result jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 IF op='comments' THEN
 RETURN jsonb_build_object('authors',coalesce((SELECT jsonb_agg(life.badge(v)) FROM (SELECT DISTINCT value::uuid v FROM jsonb_array_elements_text(args->'authors') LIMIT 150) x),'[]'),
 'voices',coalesce((SELECT jsonb_agg(a.comment_id) FROM public.life_audio a JOIN public.comments c ON c.id=a.comment_id WHERE (NOT c.hidden OR admin) AND c.id IN(SELECT value::uuid FROM jsonb_array_elements_text(args->'comments') LIMIT 200)),'[]'));
 ELSIF op='profile' THEN RETURN life.badge(k)||jsonb_build_object('book',life.book(k));
 ELSIF op='passport' THEN
 INSERT INTO life.stamps(uid,manga,finished,chapters)
 SELECT u,m.id,max(r.read_at),count(*)::int FROM public.manga m JOIN public.chapters c ON c.manga_id=m.id
 LEFT JOIN public.chapter_reads r ON r.chapter_id=c.id AND r.user_id=u
 WHERE m.published AND m.deleted_at IS NULL AND m.status::text='completed' AND c.status='published' AND c.published_at<=now() AND c.deleted_at IS NULL
 AND EXISTS(SELECT FROM public.chapter_reads cr WHERE cr.manga_id=m.id AND cr.user_id=u)
 AND NOT EXISTS(SELECT FROM life.stamps s WHERE s.uid=u AND s.manga=m.id)
 GROUP BY m.id HAVING count(*)=count(r.chapter_id) ON CONFLICT DO NOTHING;
 RETURN jsonb_build_object('book',life.book(u),'shared',coalesce((SELECT share FROM life.reader WHERE uid=u),false));
 ELSIF op='share' THEN
 INSERT INTO life.reader(uid,share) VALUES(u,(args->>'share')::boolean) ON CONFLICT(uid) DO UPDATE SET share=excluded.share;
 RETURN 'true';
 ELSIF op='studio' THEN
 RETURN jsonb_build_object('admin',admin,'equipped',(SELECT equipped FROM life.reader WHERE uid=u),
 'items',coalesce((SELECT jsonb_agg(to_jsonb(a)||jsonb_build_object('mine',a.creator=u,'owned',a.creator=u OR o.uid IS NOT NULL) ORDER BY created DESC)
 FROM life.art a LEFT JOIN life.owned o ON a.id=o.art AND o.uid=u WHERE a.creator=u OR o.uid IS NOT NULL OR a.state='shop' OR (admin AND a.state='review') OR
 (a.state='market' AND mod(a.slot+cycle,6)<3)),'[]'),
 'visiting',visiting,'today',day,'tickets',(SELECT count(*) FROM public.loot_openings l WHERE user_id=u AND duplicate_converted AND NOT EXISTS(SELECT FROM life.owned o WHERE o.receipt=l.id)),
 'balance',coalesce((SELECT balance FROM public.coin_wallets WHERE user_id=u),0));
 ELSIF op IN ('save','equip','buy','trade','review','approve','reject','remove') THEN
 PERFORM pg_advisory_xact_lock(hashtextextended('life-art:'||u,0));
 IF op='save' THEN
 IF (SELECT count(*) FROM life.art WHERE creator=u)>=30 THEN RAISE EXCEPTION 'Limite de 30 criações. Exclua um rascunho.'; END IF;
 INSERT INTO life.art(creator,title,hue,accent,motif,speed,signature) VALUES(u,trim(args->>'title'),(args->>'hue')::int,(args->>'accent')::int,args->>'motif',(args->>'speed')::int,trim(args->>'signature'));
 ELSIF op='equip' THEN
 IF k IS NOT NULL AND NOT EXISTS(SELECT FROM life.art a WHERE a.id=k AND (a.creator=u OR EXISTS(SELECT FROM life.owned WHERE art=k AND uid=u))) THEN RAISE EXCEPTION 'Estilo indisponível.'; END IF;
 INSERT INTO life.reader(uid,equipped) VALUES(u,k) ON CONFLICT(uid) DO UPDATE SET equipped=k;
 ELSIF op='remove' THEN DELETE FROM life.art WHERE id=k AND creator=u AND state IN('private','rejected');
 ELSIF op='review' THEN UPDATE life.art SET state='review' WHERE id=k AND creator=u AND state IN('private','rejected');
 ELSIF op IN ('approve','reject') THEN
 IF NOT admin THEN RAISE EXCEPTION 'Acesso restrito.'; END IF;
 UPDATE life.art SET state=CASE WHEN op='approve' THEN 'shop' ELSE 'rejected' END,price=coalesce((args->>'price')::int,0) WHERE id=k AND state='review';
 ELSE
 SELECT * INTO design FROM life.art WHERE id=k FOR SHARE;
 IF NOT FOUND OR design.creator=u OR NOT (design.state='shop' OR (design.state='market' AND visiting AND mod(design.slot+cycle,6)<3)) THEN RAISE EXCEPTION 'Oferta indisponível.'; END IF;
 IF op='trade' THEN
 SELECT id INTO sid FROM public.loot_openings l WHERE user_id=u AND duplicate_converted AND NOT EXISTS(SELECT FROM life.owned WHERE receipt=l.id) ORDER BY created_at LIMIT 1 FOR UPDATE;
 IF sid IS NULL OR design.state<>'market' THEN RAISE EXCEPTION 'Troca indisponível.'; END IF;
 END IF;
 INSERT INTO life.owned VALUES(u,k,sid);
 IF op='buy' AND design.price>0 THEN
 PERFORM public.coins_apply(u,-design.price,'purchase',design.title,'life:'||u||':'||k,NULL,u);
 END IF;
 END IF;
 RETURN 'true';
 END IF;
 IF op='bonds' THEN
 RETURN jsonb_build_object('friends',coalesce((SELECT jsonb_agg(jsonb_build_object('id',l.thread,'peer',f.id,'name',f.username,'since',l.friends_since,'couple',l.together_since,'visible',l.show_a AND l.show_b,
 'bond',to_jsonb(b),'album',coalesce((SELECT jsonb_agg(x ORDER BY x.created DESC) FROM (SELECT m.moment,m.created,p.username,m.id FROM life.album m JOIN public.profiles p ON m.uid=p.id WHERE m.thread=l.thread ORDER BY m.id DESC LIMIT 50)x),'[]')) ORDER BY f.username)
 FROM public.peer_links l JOIN public.profiles f ON f.id=CASE WHEN u=l.a THEN l.b ELSE l.a END LEFT JOIN life.bonds b USING(thread)
 WHERE u IN(l.a,l.b) AND l.thread IS NOT NULL),'[]'),
 'guests',coalesce((SELECT jsonb_agg(jsonb_build_object('serial',b.serial,'ring',b.ring,'names',pa.username||' & '||pb.username,'sealed',b.sealed))
 FROM life.guests g JOIN life.bonds b USING(thread) JOIN public.peer_links l USING(thread) JOIN public.profiles pa ON pa.id=l.a JOIN public.profiles pb ON pb.id=l.b
 WHERE g.uid=u AND l.show_a AND l.show_b AND EXISTS(SELECT FROM public.peer_links x WHERE x.thread IS NOT NULL AND u IN(x.a,x.b) AND (l.a IN(x.a,x.b) OR l.b IN(x.a,x.b)))),'[]'));
 ELSIF op IN('offer','accept','undo','memory','forget','invite') THEN
 SELECT * INTO pair FROM public.peer_links WHERE thread=k AND u IN(a,b) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Amizade indisponível.'; END IF;
 other:=CASE WHEN pair.a=u THEN pair.b ELSE pair.a END;
 SELECT * INTO bond FROM life.bonds WHERE thread=k;
 IF op='offer' THEN
 IF (args->>'wedding')::boolean AND pair.together_since IS NULL THEN RAISE EXCEPTION 'Confirme o casal em Amigos.'; END IF;
 INSERT INTO life.bonds(thread,proposer,ring,wedding) VALUES(k,u,(args->>'ring')::int,(args->>'wedding')::boolean);
 INSERT INTO public.notifications(user_id,title,link) VALUES(other,'Novo convite de laço','/vida#lacos');
 ELSIF op='undo' THEN DELETE FROM life.bonds WHERE thread=k;
 ELSIF op='accept' AND bond.proposer=other AND bond.sealed IS NULL THEN
 UPDATE life.bonds SET sealed=now() WHERE thread=k;
 INSERT INTO public.notifications(user_id,title,link) VALUES(other,'Laço confirmado · veja a cerimônia','/vida#lacos');
 ELSIF bond.sealed IS NULL THEN RAISE EXCEPTION 'Confirme o laço primeiro.';
 ELSIF op='memory' THEN
 IF EXISTS(SELECT FROM life.album WHERE uid=u AND thread=k AND created>now()-interval '10 seconds') THEN RAISE EXCEPTION 'Aguarde alguns segundos.'; END IF;
 INSERT INTO life.album(thread,uid,moment) VALUES(k,u,trim(args->>'moment'));
 ELSIF op='forget' THEN DELETE FROM life.album WHERE thread=k AND id=(args->>'memory')::bigint;
 ELSIF op='invite' AND bond.wedding AND pair.show_a AND pair.show_b AND t<>other AND EXISTS(SELECT FROM public.peer_links WHERE a=least(u,t) AND b=greatest(u,t) AND thread IS NOT NULL) AND NOT EXISTS(SELECT FROM public.peer_links WHERE a=least(other,t) AND b=greatest(other,t) AND (block_a OR block_b)) THEN
 INSERT INTO life.guests VALUES(k,t);
 INSERT INTO public.notifications(user_id,title,link) VALUES(t,'Convite para uma cerimônia','/vida#lacos');
 ELSE RAISE EXCEPTION 'Convite indisponível. Confira a visibilidade do casal.'; END IF;
 RETURN 'true';
 END IF;
 IF op<>'family' THEN PERFORM pg_advisory_xact_lock(hashtextextended('life:families',0)); END IF;
 SELECT house INTO h FROM life.members WHERE uid=u;
 SELECT uid INTO leader FROM life.members WHERE house=h ORDER BY joined,uid LIMIT 1;
 SELECT username INTO who FROM public.profiles WHERE id=u;
 IF op='family' THEN
 RETURN jsonb_build_object('house',(SELECT to_jsonb(f) FROM life.houses f WHERE id=h),'leader',leader,
 'members',coalesce((SELECT jsonb_agg(to_jsonb(m)||jsonb_build_object('name',p.username) ORDER BY joined,uid) FROM life.members m JOIN public.profiles p ON p.id=m.uid WHERE house=h),'[]'),
 'invites',coalesce((SELECT jsonb_agg(f) FROM life.invites i JOIN life.houses f ON f.id=i.house WHERE i.uid=u),'[]'),
 'log',coalesce((SELECT jsonb_agg(x) FROM (SELECT entry,created FROM life.chronicle WHERE house=h ORDER BY id DESC LIMIT 50)x),'[]'),
 'duels',coalesce((SELECT jsonb_agg(x) FROM (SELECT d.id,d.host=h home,f.surname,d.starts,life.score(d.id,h) ours,life.score(d.id,f.id) theirs FROM life.duels d JOIN life.houses f ON f.id=CASE WHEN d.host=h THEN d.guest ELSE d.host END WHERE h IN(d.host,d.guest) ORDER BY d.sent DESC LIMIT 10)x),'[]'));
 ELSIF op='found' AND h IS NULL THEN
 INSERT INTO life.houses(surname,color,crest,manor) VALUES(trim(args->>'name'),(args->>'color')::int,(args->>'crest')::int,(args->>'manor')::int) RETURNING id INTO h;
 INSERT INTO life.members(uid,house) VALUES(u,h); DELETE FROM life.invites WHERE uid=u;
 family:=who||' fundou a dinastia';
 ELSIF op='join' AND h IS NULL THEN
 SELECT mentor INTO parent FROM life.invites WHERE uid=u AND house=k;
 IF parent IS NULL OR NOT EXISTS(SELECT FROM public.peer_links WHERE a=least(parent,u) AND b=greatest(parent,u) AND thread IS NOT NULL) THEN RAISE EXCEPTION 'Convite inválido.'; END IF;
 h:=k; INSERT INTO life.members(uid,house,mentor) VALUES(u,h,parent);DELETE FROM life.invites WHERE uid=u;
 family:=who||' entrou na família';
 ELSIF op='decline' THEN DELETE FROM life.invites WHERE uid=u AND house=k;
 ELSIF op='leave' AND h IS NOT NULL THEN
 UPDATE life.members SET mentor=NULL WHERE mentor=u AND house=h;
 DELETE FROM life.members WHERE uid=u;
 DELETE FROM life.houses WHERE id=h AND NOT EXISTS(SELECT FROM life.members WHERE house=h);
 IF FOUND THEN RETURN 'true'; END IF;
 family:=who||' saiu da família';
 ELSIF op='adopt' AND h IS NOT NULL AND NOT EXISTS(SELECT FROM life.members WHERE uid=t) AND EXISTS(SELECT FROM public.peer_links WHERE a=least(t,u) AND b=greatest(t,u) AND thread IS NOT NULL) THEN
 INSERT INTO life.invites VALUES(h,t,u);
 INSERT INTO public.notifications(user_id,title,link) VALUES(t,'Convite para uma dinastia','/vida#dinastias');
 ELSIF u=leader AND op='inherit' THEN
 UPDATE life.members SET heirloom=(SELECT crest FROM life.houses WHERE id=h) WHERE house=h AND uid=t AND uid<>u AND heirloom IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Herança indisponível.'; END IF;
 family:=who||' entregou a insígnia ancestral a '||(SELECT username FROM public.profiles WHERE id=t);
 ELSIF u=leader AND op='rival' THEN
 SELECT id INTO other FROM life.houses WHERE lower(surname)=lower(trim(args->>'name')) AND id<>h;
 IF other IS NULL OR EXISTS(SELECT FROM life.duels WHERE (h IN(host,guest) OR other IN(host,guest)) AND coalesce(starts,sent)>now()-interval '7 days') THEN RAISE EXCEPTION 'Confira o sobrenome ou aguarde a disputa atual.'; END IF;
 INSERT INTO life.duels(host,guest) VALUES(h,other);
 INSERT INTO public.notifications(user_id,title,link) SELECT uid,'Desafio de dinastias','/vida#dinastias' FROM life.members WHERE house=other ORDER BY joined,uid LIMIT 1;
 ELSIF u=leader AND op='cancel' THEN DELETE FROM life.duels WHERE id=k AND h IN(host,guest) AND starts IS NULL;
 ELSIF u=leader AND op='duel' THEN
 UPDATE life.duels SET starts=now() WHERE id=k AND guest=h AND starts IS NULL AND sent>now()-interval '7 days' RETURNING host INTO other;
 IF NOT FOUND THEN RAISE EXCEPTION 'Desafio expirado.'; END IF;
 INSERT INTO life.contenders SELECT k,uid,house FROM life.members WHERE house IN(h,other);
 family:='Início de uma disputa de leitura de sete dias';
 ELSE RAISE EXCEPTION 'Ação indisponível ou sem permissão.'; END IF;
 IF family IS NOT NULL THEN INSERT INTO life.chronicle(house,entry) VALUES(h,family); END IF;
 RETURN 'true';
END $$;
REVOKE ALL ON FUNCTION public.eternal_life(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_life(text,jsonb) TO authenticated;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('8043701a6a19f0c6d0d7ceea1ba125de2750d18f72a725995db8f0fe4cff53fa',1798257600000);
COMMIT;
