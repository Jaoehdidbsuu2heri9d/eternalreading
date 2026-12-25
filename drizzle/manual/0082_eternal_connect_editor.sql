-- Eternal Connect. Execute uma vez após 0081.
BEGIN;
SET LOCAL lock_timeout='5s';
LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
DO $check$
BEGIN
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>82 OR EXISTS(
 SELECT hash,created_at FROM (VALUES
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
      ('0081_fundadores', '8e7b811b0b770dcce1e28de1f934d32b31cce9e427ec22ea74ca93f5cf3d3ad7', 1798225200000::bigint)
 ) q(tag,hash,created_at) EXCEPT SELECT hash,created_at FROM drizzle.__drizzle_migrations)
 THEN RAISE EXCEPTION 'Confira o histórico de 0000 a 0081. Nada aplicado.';END IF;
END $check$;
-- Only reader invitations carry a sponsor. Administrative codes stay independent.
ALTER TABLE public.invite_codes ADD COLUMN connect_owner uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX connect_uses_by_code ON public.invite_code_uses(invite_code_id);
CREATE INDEX connect_read_time ON public.chapter_reads(user_id,read_at);

INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort,required_slots)
VALUES ('connect-orbit','Órbita Celeste','Relíquias exclusivas de quem apresenta a Eternal a novos leitores.',
 'original','#78f2ef','#6844dd',true,3,ARRAY['title','frame','banner','effect']);
INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT 'connect-orbit-'||slot,'connect-orbit',label,'Eternal Connect · '||goal||' indicações ativas',
 slot,tier,paint,motion,CASE WHEN slot='frame' THEN 'fantasia' END,NULL,
 CASE WHEN slot='effect' THEN '{"style":"starfall","speed":1,"intensity":0.8,"size":1}'::jsonb ELSE '{}'::jsonb END,
 1030+goal,1,'free',true,false,'exclusive','keep',true
FROM (VALUES
 (1,'title','Guia das Estrelas','rare','#89ffed','shimmer'),
 (3,'frame','Órbita Gêmea','epic','#74f9ee','spin'),
 (5,'banner','Ponte de Andrômeda','legendary','linear-gradient(135deg,#070c24,#553dba,#168792)','drift'),
 (10,'effect','Chuva de Perseidas','mythic','linear-gradient(135deg,#79ffec,#a378ff)','drift')
) AS prizes(goal,slot,label,tier,paint,motion);

-- Do not persist copies of login addresses. Normalize common aliases only inside the ranking.
CREATE FUNCTION public.connect_identity(address text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
 SELECT CASE WHEN host IN ('gmail.com','googlemail.com') THEN replace(localpart,'.','')||'@gmail.com'
             ELSE localpart||'@'||host END
 FROM (SELECT split_part(split_part(lower(address),'@',1),'+',1) localpart,
              split_part(lower(address),'@',2) host) s
$$;
REVOKE ALL ON FUNCTION public.connect_identity(text) FROM PUBLIC,anon,authenticated;

-- The existing redemption is unique per account. Read only completed chapters after redemption.
-- Limit both index scans per guest, without adding a trigger to the reading path.
CREATE FUNCTION public.connect_scores() RETURNS TABLE(owner_id uuid,active_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH qualified AS (
   SELECT DISTINCT ON (public.connect_identity(g.email)) c.connect_owner
   FROM public.invite_codes c
   JOIN public.invite_code_uses i ON i.invite_code_id=c.id
   JOIN auth.users g ON g.id=i.user_id
   JOIN auth.users s ON s.id=c.connect_owner
   JOIN public.profiles p ON p.id=g.id
   WHERE c.connect_owner IS NOT NULL AND c.active AND s.id<>g.id
    AND g.created_at>=c.created_at AND i.used_at BETWEEN g.created_at AND g.created_at+interval '48 hours'
    AND g.created_at<=now()-interval '48 hours'
    AND g.email_confirmed_at IS NOT NULL AND s.email_confirmed_at IS NOT NULL
    AND (g.banned_until IS NULL OR g.banned_until<=now()) AND (s.banned_until IS NULL OR s.banned_until<=now())
    AND public.connect_identity(g.email)<>public.connect_identity(s.email)
    AND EXISTS (SELECT FROM public.chapter_reads r WHERE r.user_id=g.id AND r.read_at>=i.used_at LIMIT 1 OFFSET 4)
    AND EXISTS (SELECT DISTINCT r.read_on FROM public.chapter_reads r WHERE r.user_id=g.id
         AND r.read_at>=i.used_at ORDER BY r.read_on LIMIT 1 OFFSET 2)
   ORDER BY public.connect_identity(g.email),i.used_at,g.id
 )
 SELECT connect_owner,count(*) FROM qualified GROUP BY connect_owner
$$;
REVOKE ALL ON FUNCTION public.connect_scores() FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.eternal_connect(milestone integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 u uuid:=auth.uid(); invitation public.invite_codes; total bigint; board jsonb; rewards jsonb;
 prize record; receipt text:='connect-v1:'||u::text||':';
BEGIN
 IF u IS NULL OR NOT EXISTS(SELECT FROM public.profiles WHERE id=u) THEN RAISE EXCEPTION 'Perfil obrigatório.';END IF;
 IF NOT EXISTS(SELECT FROM auth.users WHERE id=u AND email_confirmed_at IS NOT NULL
    AND email IS NOT NULL AND (banned_until IS NULL OR banned_until<=now())) THEN
   RAISE EXCEPTION 'Confirme seu e-mail para participar.';
 END IF;
 IF milestone IS NULL OR milestone NOT IN (0,1,3,5,10) THEN RAISE EXCEPTION 'Meta inválida.';END IF;
 SELECT * INTO invitation FROM public.invite_codes WHERE connect_owner=u;
 IF NOT FOUND THEN
   INSERT INTO public.invite_codes(code,max_uses,created_by,connect_owner)
    VALUES ('EC-'||upper(left(replace(gen_random_uuid()::text,'-',''),12)),1000,u,u)
    ON CONFLICT (connect_owner) DO NOTHING;
   SELECT * INTO STRICT invitation FROM public.invite_codes WHERE connect_owner=u;
 END IF;
 WITH scores AS MATERIALIZED (SELECT * FROM public.connect_scores()),
 leaders AS (SELECT p.username,s.active_count FROM scores s JOIN public.profiles p ON p.id=s.owner_id
             ORDER BY s.active_count DESC,p.username LIMIT 20)
 SELECT coalesce((SELECT active_count FROM scores WHERE owner_id=u),0),
        coalesce((SELECT jsonb_agg(l ORDER BY l.active_count DESC,l.username) FROM leaders l),'[]'::jsonb)
 INTO total,board;

 FOR prize IN SELECT * FROM (VALUES (1,5,'title'),(3,15,'frame'),(5,25,'banner'),(10,50,'effect')) p(goal,amount,slot)
 LOOP
   IF milestone=prize.goal THEN
     PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
     IF total<milestone THEN RAISE EXCEPTION 'Meta ainda não atingida.';END IF;
     IF EXISTS(SELECT FROM public.coin_transactions WHERE ref=receipt||milestone) THEN RAISE EXCEPTION 'Meta já resgatada.';END IF;
     INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
      SELECT u,id,false,'eternal_connect' FROM public.cosmetics
       WHERE slug='connect-orbit-'||prize.slot AND collection_slug='connect-orbit' AND kind=prize.slot
         AND active AND availability='exclusive' AND NOT in_shop AND coin_price IS NULL
      ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
     IF NOT FOUND AND NOT EXISTS(SELECT FROM public.user_cosmetics a JOIN public.cosmetics c ON c.id=a.cosmetic_id
        WHERE a.user_id=u AND c.slug='connect-orbit-'||prize.slot) THEN RAISE EXCEPTION 'Item indisponível.';END IF;
     PERFORM public.coins_apply(u,prize.amount,'event','Eternal Connect · '||milestone,receipt||milestone,NULL,NULL);
   END IF;
   rewards:=coalesce(rewards,'[]'::jsonb)||jsonb_build_object('goal',prize.goal,'coins',prize.amount,
      'name',(SELECT name FROM public.cosmetics WHERE slug='connect-orbit-'||prize.slot),
      'claimed',EXISTS(SELECT FROM public.coin_transactions WHERE ref=receipt||prize.goal));
 END LOOP;
 RETURN jsonb_build_object('code',invitation.code,'enabled',invitation.active AND invitation.uses<invitation.max_uses
    AND (invitation.expires_at IS NULL OR invitation.expires_at>now()),'invited',invitation.uses,
    'active',total,'leaders',board,'rewards',rewards);
END $$;
REVOKE ALL ON FUNCTION public.eternal_connect(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_connect(integer) TO authenticated;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('f4374b532c7b72aa7820a2a1084b7e52215bbc89c1d95e43ee6a4e5e27b278fe',1798232400000);
COMMIT;
SELECT '0082_eternal_connect' AS migracao;
