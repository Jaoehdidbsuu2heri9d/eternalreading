-- Eternal Pulse. Execute uma vez após 0087.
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
      ('0087_rpg_skills', '93ad0b2b92229f023ffd9ebc75f3eb800fe451f078785e8f98b5bf2726f5836e', 1798250400000::bigint)
 ) q(tag,hash,created_at)
 WHERE NOT EXISTS (SELECT FROM drizzle.__drizzle_migrations m WHERE m.hash=q.hash AND m.created_at=q.created_at)
 ORDER BY q.tag LIMIT 1;
 IF missing IS NOT NULL THEN
   RAISE EXCEPTION 'Migração ausente ou divergente em %. Nada aplicado.',missing;
 END IF;
 IF EXISTS (SELECT FROM drizzle.__drizzle_migrations WHERE created_at=1798254000000) THEN
   RAISE EXCEPTION 'Já existe um registro na data de 0088. Nada aplicado.';
 END IF;
 IF (SELECT count(*) FROM drizzle.__drizzle_migrations)<>88 THEN
   RAISE EXCEPTION 'Há registros extras ou duplicados até 0087. Nada aplicado.';
 END IF;
END $check$;
-- Private campaign data. Only aggregate counts and eligible posts leave the RPC.
CREATE SCHEMA pulse_private;
REVOKE ALL ON SCHEMA pulse_private FROM PUBLIC,anon,authenticated;
CREATE TABLE pulse_private.posts(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), author uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('news','update','event','gift','maintenance','poll','live','secret','collection','status','code','preview','fix')),
 title text NOT NULL CHECK(length(title) BETWEEN 2 AND 100),
 body text NOT NULL CHECK(length(body) BETWEEN 1 AND 3000),
 image text CHECK(image ~ '^https://[^[:space:]]+$' AND length(image)<=1000),
 link text CHECK(link ~ '^/[A-Za-z0-9_-]' AND link !~ '[[:cntrl:]]' AND position(chr(92) in link)=0 AND length(link)<=500),
 label text CHECK(length(label)<=40),
 starts timestamptz NOT NULL DEFAULT now(), ends timestamptz NOT NULL, CHECK(ends>starts), event_at timestamptz CHECK(event_at>=starts AND event_at<ends),
 stopped boolean NOT NULL DEFAULT false, popup boolean NOT NULL DEFAULT false,
 min_level int NOT NULL DEFAULT 0 CHECK(min_level BETWEEN 0 AND 100000),
 vip boolean NOT NULL DEFAULT false, recipient uuid REFERENCES auth.users(id) ON DELETE CASCADE,
 coins int NOT NULL DEFAULT 0 CHECK(coins BETWEEN 0 AND 100000),
 cosmetic uuid REFERENCES public.cosmetics(id), crate uuid REFERENCES public.loot_crate_types(id),
 quantity int NOT NULL DEFAULT 0 CHECK(quantity BETWEEN 0 AND 10),
 CHECK((crate IS NULL)=(quantity=0)), goal int NOT NULL DEFAULT 0 CHECK(goal BETWEEN 0 AND 1000),
 options text[], CHECK(kind<>'poll' OR coalesce(cardinality(options),0) BETWEEN 2 AND 6),
 code text UNIQUE, CHECK((kind='code')=(code IS NOT NULL) AND (code IS NULL OR code ~ '^[A-Z0-9_-]{6,40}$')),
 CHECK(kind NOT IN ('gift','code','secret') OR coins>0 OR cosmetic IS NOT NULL OR crate IS NOT NULL),
 CHECK(kind<>'secret' OR goal>0)
);
CREATE INDEX pulse_active ON pulse_private.posts(ends,starts) WHERE NOT stopped;
CREATE TABLE pulse_private.receipts(
 uid uuid REFERENCES auth.users(id) ON DELETE CASCADE, post uuid REFERENCES pulse_private.posts(id) ON DELETE CASCADE,
 delivered boolean DEFAULT false, seen boolean DEFAULT false, clicked boolean DEFAULT false,
 claimed timestamptz, reaction text CHECK(reaction IN ('heart','fire','star')), vote int,
 PRIMARY KEY(uid,post)
);
CREATE INDEX pulse_counts ON pulse_private.receipts(post);
CREATE TABLE pulse_private.settings(
 uid uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 muted text[] NOT NULL DEFAULT '{}', quiet_from integer CHECK(quiet_from BETWEEN 0 AND 23),
 quiet_to integer CHECK(quiet_to BETWEEN 0 AND 23), sound boolean NOT NULL DEFAULT false,
 attempts int DEFAULT 0, attempted timestamptz
);
CREATE TABLE pulse_private.devices(
 endpoint text PRIMARY KEY,uid uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 keys jsonb NOT NULL, registered timestamptz DEFAULT now(), checked timestamptz
);
CREATE INDEX pulse_device_owner ON pulse_private.devices(uid);
CREATE TABLE pulse_private.outbox(
 id uuid DEFAULT gen_random_uuid() PRIMARY KEY, endpoint text REFERENCES pulse_private.devices ON DELETE CASCADE,
 notice uuid REFERENCES public.notifications ON DELETE CASCADE, tries int DEFAULT 0, due timestamptz DEFAULT now(),
 UNIQUE(endpoint,notice)
);
CREATE INDEX pulse_due ON pulse_private.outbox(due);
ALTER TABLE public.notifications ADD COLUMN archived boolean NOT NULL DEFAULT false,
 ADD COLUMN category text NOT NULL DEFAULT 'system', ADD COLUMN campaign uuid;
REVOKE UPDATE ON public.notifications FROM authenticated;
GRANT UPDATE(read,archived) ON public.notifications TO authenticated;
CREATE INDEX pulse_unread ON public.notifications(user_id,created_at DESC) WHERE NOT read AND NOT archived;
-- Public revision contains no campaign or recipient information.
CREATE TABLE public.pulse_revision(id int PRIMARY KEY CHECK(id=1), changed timestamptz NOT NULL);
ALTER TABLE public.pulse_revision ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pulse_revision FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.pulse_revision TO authenticated;
CREATE POLICY pulse_revision_read ON public.pulse_revision FOR SELECT TO authenticated USING(true);
INSERT INTO public.pulse_revision VALUES(1,now());
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_publication WHERE pubname='supabase_realtime' AND NOT puballtables)
 THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.pulse_revision; END IF;
 IF EXISTS(SELECT FROM pg_publication WHERE pubname='supabase_realtime' AND NOT puballtables)
 AND NOT EXISTS(SELECT FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='notifications')
 THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications; END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION pulse_private.allowed(p pulse_private.posts,u uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT NOT p.stopped AND p.starts<=now() AND p.ends>now() AND (p.recipient IS NULL OR p.recipient=u)
 AND EXISTS(SELECT FROM public.profiles f WHERE f.id=u AND f.level>=p.min_level AND (NOT p.vip OR f.plan::text IN ('eternal','eternal_sunshine')))
$$;
CREATE FUNCTION pulse_private.quiet(u uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT EXISTS(SELECT FROM pulse_private.settings s WHERE s.uid=u AND
 mod(extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo')::int-s.quiet_from+24,24)<mod(s.quiet_to-s.quiet_from+24,24))
$$;
CREATE FUNCTION pulse_private.classify() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.campaign IS NULL THEN
 NEW.category:=CASE WHEN NEW.link LIKE '/obra/%' AND NEW.title ILIKE 'Novo%capítulo%' THEN 'reading'
 WHEN NEW.link='/amigos' THEN 'social' WHEN NEW.link='/faccoes' THEN 'guild'
 WHEN NEW.link LIKE '/loja%' THEN 'collection'
 WHEN NEW.title ~* '(baú|prêmio|recompensa|presente)' THEN 'gift' ELSE 'system' END;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER pulse_classify BEFORE INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION pulse_private.classify();
CREATE FUNCTION pulse_private.enqueue() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO pulse_private.outbox(endpoint,notice)
 SELECT d.endpoint,NEW.id FROM pulse_private.devices d WHERE d.uid=NEW.user_id
 AND NOT EXISTS(SELECT FROM pulse_private.settings s WHERE s.uid=d.uid AND NEW.category=ANY(s.muted))
 ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
CREATE TRIGGER pulse_enqueue AFTER INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION pulse_private.enqueue();
CREATE FUNCTION pulse_private.guild_notice() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.kind='invite' AND (TG_OP='INSERT' OR OLD.kind IS DISTINCT FROM NEW.kind) THEN
 INSERT INTO public.notifications(user_id,title,link) VALUES(NEW.person,'Convite para uma guilda','/faccoes');
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER pulse_guild AFTER INSERT OR UPDATE OF kind ON public.guild_access FOR EACH ROW EXECUTE FUNCTION pulse_private.guild_notice();
CREATE FUNCTION pulse_private.sync(u uuid) RETURNS void LANGUAGE sql SET search_path='' AS $$
 WITH sent AS (
 INSERT INTO pulse_private.receipts(uid,post,delivered)
 SELECT u,p.id,true FROM pulse_private.posts p WHERE NOT p.stopped AND p.ends>now() AND p.starts<=now()
 AND p.code IS NULL AND pulse_private.allowed(p,u)
 AND NOT EXISTS(SELECT FROM pulse_private.receipts r WHERE r.uid=u AND r.post=p.id AND r.delivered)
 ON CONFLICT(uid,post) DO UPDATE SET delivered=true WHERE NOT receipts.delivered RETURNING post)
 INSERT INTO public.notifications(user_id,title,body,link,campaign,category)
 SELECT u,p.title,left(p.body,160),'/pulse',p.id,CASE WHEN p.kind IN ('maintenance','status','live','event','collection') THEN p.kind
 WHEN p.coins>0 OR p.crate IS NOT NULL OR p.cosmetic IS NOT NULL THEN 'gift' ELSE 'news' END
 FROM sent JOIN pulse_private.posts p ON p.id=sent.post
$$;
--> statement-breakpoint
CREATE FUNCTION pulse_private.claim(u uuid,p pulse_private.posts) RETURNS boolean LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT pulse_private.allowed(p,u) OR p.event_at>now() OR (p.coins=0 AND p.crate IS NULL AND p.cosmetic IS NULL) THEN RETURN false; END IF;
 IF p.goal>0 AND (SELECT count(*) FROM public.chapter_reads WHERE user_id=u AND read_at>=coalesce(p.event_at,p.starts))<p.goal THEN RETURN false; END IF;
 INSERT INTO pulse_private.receipts(uid,post,claimed,seen) VALUES(u,p.id,now(),true)
 ON CONFLICT(uid,post) DO UPDATE SET claimed=now(),seen=true WHERE receipts.claimed IS NULL;
 IF NOT FOUND THEN RETURN false; END IF;
 IF p.coins>0 THEN PERFORM public.coins_apply(u,p.coins,'event','Eternal Pulse','pulse:'||p.id||':'||u,NULL,NULL); END IF;
 IF p.crate IS NOT NULL THEN
 IF NOT EXISTS(SELECT FROM public.loot_crate_types WHERE id=p.crate AND active) THEN RAISE EXCEPTION 'Baú indisponível.'; END IF;
 INSERT INTO public.user_loot_crates(user_id,crate_type_id,source) SELECT u,p.crate,'admin' FROM generate_series(1,p.quantity);
 END IF;
 IF p.cosmetic IS NOT NULL THEN
 IF NOT EXISTS(SELECT FROM public.cosmetics WHERE id=p.cosmetic AND active AND edition_size IS NULL) THEN RAISE EXCEPTION 'Cosmético indisponível.'; END IF;
 INSERT INTO public.user_cosmetics(user_id,cosmetic_id,source) VALUES(u,p.cosmetic,'pulse') ON CONFLICT DO NOTHING;
 END IF;
 UPDATE public.notifications SET read=true WHERE user_id=u AND campaign=p.id;
 RETURN true;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.eternal_pulse(op text,args jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); pid uuid:=(args->>'id')::uuid; p pulse_private.posts; target uuid;
 result jsonb; tally int:=0; today date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
 device text:=args->>'endpoint'; options_list text[]; s pulse_private.settings;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 IF op IN ('admin','create','stop') THEN
 IF public.has_role(u,'admin') IS NOT TRUE THEN RAISE EXCEPTION 'Acesso restrito.'; END IF;
 IF op='create' THEN
 IF nullif(trim(args->>'recipient'),'') IS NOT NULL THEN
 SELECT id INTO target FROM public.profiles WHERE username=trim(args->>'recipient');
 IF target IS NULL THEN RAISE EXCEPTION 'Usuário não encontrado.'; END IF; END IF;
 IF nullif(args->>'cosmetic','') IS NOT NULL AND NOT EXISTS(SELECT FROM public.cosmetics WHERE id=(args->>'cosmetic')::uuid AND active AND edition_size IS NULL) THEN RAISE EXCEPTION 'Item inválido.'; END IF;
 IF nullif(args->>'crate','') IS NOT NULL AND NOT EXISTS(SELECT FROM public.loot_crate_types WHERE id=(args->>'crate')::uuid AND active) THEN RAISE EXCEPTION 'Baú inválido.'; END IF;
 SELECT array_agg(trim(v)) INTO options_list FROM jsonb_array_elements_text(args->'options') v WHERE length(trim(v)) BETWEEN 1 AND 80;
 INSERT INTO pulse_private.posts(author,title,body,kind,image,link,label,starts,ends,event_at,popup,min_level,vip,recipient,coins,cosmetic,crate,quantity,goal,options,code)
 VALUES(u,trim(args->>'title'),trim(args->>'body'),args->>'kind',nullif(args->>'image',''),nullif(args->>'link',''),nullif(args->>'label',''),
 greatest(now(),(args->>'starts')::timestamptz),(args->>'ends')::timestamptz,(args->>'event_at')::timestamptz,coalesce((args->>'popup')::boolean,false),
 coalesce((args->>'level')::int,0),coalesce((args->>'vip')::boolean,false),target,coalesce((args->>'coins')::int,0),
 nullif(args->>'cosmetic','')::uuid,nullif(args->>'crate','')::uuid,coalesce((args->>'quantity')::int,0),coalesce((args->>'goal')::int,0),
 options_list,upper(nullif(trim(args->>'code'),''))) RETURNING id INTO pid;
 IF EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=pid AND a.starts<=now() AND a.recipient IS NULL AND a.code IS NULL)
 THEN UPDATE public.pulse_revision SET changed=clock_timestamp(); END IF;
 RETURN to_jsonb(pid);
 ELSIF op='stop' THEN
 UPDATE pulse_private.posts SET stopped=true WHERE id=pid;
 UPDATE public.pulse_revision SET changed=clock_timestamp();
 RETURN 'true';
 END IF;
 RETURN jsonb_build_object('items',coalesce((SELECT jsonb_agg(t) FROM (
 SELECT a.id,a.title,a.starts,a.ends,a.stopped,a.kind,a.code,a.vip,a.min_level,f.username,
 count(*) FILTER(WHERE r.seen) views,count(*) FILTER(WHERE r.clicked) clicks,count(r.claimed) claims,count(r.vote) votes
 FROM pulse_private.posts a LEFT JOIN pulse_private.receipts r ON r.post=a.id LEFT JOIN public.profiles f ON f.id=a.recipient
 GROUP BY a.id,f.username ORDER BY a.starts DESC LIMIT 150) t),'[]'),
 'cosmetics',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) ORDER BY name),'[]') FROM public.cosmetics WHERE active AND edition_size IS NULL),
 'crates',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) ORDER BY name),'[]') FROM public.loot_crate_types WHERE active));
 END IF;
 IF op='prefs' THEN
 INSERT INTO pulse_private.settings(uid,muted,quiet_from,quiet_to,sound) VALUES
 (u,ARRAY(SELECT jsonb_array_elements_text(args->'muted') LIMIT 20),(args->>'from')::int,(args->>'to')::int,coalesce((args->>'sound')::boolean,false))
 ON CONFLICT(uid) DO UPDATE SET muted=excluded.muted,quiet_from=excluded.quiet_from,quiet_to=excluded.quiet_to,sound=excluded.sound;
 RETURN 'true';
 ELSIF op='subscribe' THEN
 IF device IS NULL OR device !~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)?push\.services\.mozilla\.com|([a-z0-9-]+\.)?notify\.windows\.com|([a-z0-9-]+\.)?push\.apple\.com)/[^[:space:]]+$'
 OR length(device)>1500 OR coalesce(args#>>'{keys,p256dh}','') !~ '^[a-zA-Z0-9_-]{87}$' OR coalesce(args#>>'{keys,auth}','') !~ '^[a-zA-Z0-9_-]{22}$' THEN RAISE EXCEPTION 'Assinatura inválida.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('pulse:'||u,0));
 IF (SELECT count(*) FROM pulse_private.devices WHERE uid=u AND endpoint<>device)>=5 THEN RAISE EXCEPTION 'Limite de cinco dispositivos.'; END IF;
 INSERT INTO pulse_private.devices(endpoint,uid,keys) VALUES(device,u,args->'keys') ON CONFLICT(endpoint) DO UPDATE SET keys=excluded.keys WHERE devices.uid=u;
 IF NOT FOUND THEN RAISE EXCEPTION 'Desative as notificações do outro perfil neste navegador.'; END IF;
 RETURN 'true';
 ELSIF op='unsubscribe' THEN DELETE FROM pulse_private.devices WHERE uid=u AND endpoint=device; RETURN 'true';
 ELSIF op='device' THEN RETURN to_jsonb(EXISTS(SELECT FROM pulse_private.devices WHERE uid=u AND endpoint=device));
 END IF;
 IF op IN ('claim','all','redeem') THEN
 PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
 IF op='redeem' THEN
 INSERT INTO pulse_private.settings(uid,attempts,attempted) VALUES(u,1,now()) ON CONFLICT(uid) DO UPDATE SET
 attempts=CASE WHEN settings.attempted>now()-interval '10 minutes' THEN settings.attempts+1 ELSE 1 END,attempted=now() RETURNING * INTO s;
 IF s.attempts>10 THEN RETURN '{"error":"Aguarde 10 minutos antes de tentar outro código."}'; END IF;
 END IF;
 FOR p IN SELECT a.* FROM pulse_private.posts a WHERE NOT a.stopped AND a.starts<=now() AND a.ends>now() AND
 (CASE WHEN op='redeem' THEN a.code=upper(trim(args->>'code')) ELSE a.code IS NULL AND (op='all' OR a.id=pid) END)
 ORDER BY a.id FOR SHARE LOOP
 IF pulse_private.claim(u,p) THEN
 tally:=tally+1;
 IF op='redeem' THEN
 result:=jsonb_build_object('coins',p.coins,'cosmetic',(SELECT name FROM public.cosmetics WHERE id=p.cosmetic),
 'crate',(SELECT p.quantity||' × '||name FROM public.loot_crate_types WHERE id=p.crate));
 END IF;
 END IF;
 END LOOP;
 RETURN jsonb_build_object('count',tally,'prize',result);
 END IF;
 IF op='popup' THEN
 UPDATE pulse_private.receipts r SET seen=true FROM pulse_private.posts a
 WHERE a.id=pid AND r.uid=u AND r.post=a.id AND NOT r.seen AND a.popup AND a.code IS NULL
 AND pulse_private.allowed(a,u) AND NOT pulse_private.quiet(u)
 AND EXISTS(SELECT FROM public.notifications n WHERE n.user_id=u AND n.campaign=pid AND NOT n.read AND NOT n.archived
 AND NOT EXISTS(SELECT FROM pulse_private.settings z WHERE z.uid=u AND n.category=ANY(z.muted)));
 RETURN to_jsonb(FOUND);
 END IF;
 IF op IN ('view','click','vote','react') THEN
 SELECT * INTO p FROM pulse_private.posts a WHERE a.id=pid AND a.code IS NULL AND pulse_private.allowed(a,u) FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Publicação indisponível.'; END IF;
 INSERT INTO pulse_private.receipts(uid,post,seen) VALUES(u,pid,true) ON CONFLICT(uid,post) DO UPDATE SET seen=true;
 IF op='click' THEN UPDATE pulse_private.receipts SET clicked=true WHERE uid=u AND post=pid;
 ELSIF op='vote' THEN
 IF NOT coalesce((args->>'vote')::int BETWEEN 1 AND cardinality(p.options),false) OR p.kind<>'poll' THEN RAISE EXCEPTION 'Opção inválida.'; END IF;
 UPDATE pulse_private.receipts SET vote=(args->>'vote')::int WHERE uid=u AND post=pid AND vote IS NULL;
 ELSIF op='react' THEN UPDATE pulse_private.receipts SET reaction=args->>'reaction' WHERE uid=u AND post=pid;
 END IF;
 RETURN 'true';
 END IF;
 IF op IN ('inbox','archive','mark') THEN
 IF op='archive' THEN UPDATE public.notifications SET archived=(args->>'archived')::boolean,read=true WHERE user_id=u AND id=pid; RETURN 'true'; END IF;
 IF op='mark' THEN UPDATE public.notifications SET read=true WHERE user_id=u AND NOT read AND
 (args->>'all'='true' OR id IN(SELECT value::uuid FROM jsonb_array_elements_text(args->'ids'))); RETURN 'true'; END IF;
 PERFORM pulse_private.sync(u);
 SELECT * INTO s FROM pulse_private.settings WHERE uid=u;
 RETURN jsonb_build_object('muted',coalesce(s.muted,'{}'),'sound',coalesce(s.sound,false),'quiet',pulse_private.quiet(u),
 'from',s.quiet_from,'to',s.quiet_to,
 'unread',(SELECT count(*) FROM public.notifications n WHERE n.user_id=u AND NOT n.read AND NOT n.archived
 AND NOT n.category=ANY(coalesce(s.muted,'{}')) AND (n.campaign IS NULL OR EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=n.campaign AND pulse_private.allowed(a,u)))),
 'items',coalesce((SELECT jsonb_agg(t) FROM (
 SELECT n.*,(SELECT a.image FROM pulse_private.posts a WHERE a.id=n.campaign) image FROM public.notifications n WHERE n.user_id=u AND n.archived=coalesce((args->>'archived')::boolean,false)
 AND (n.campaign IS NULL OR EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=n.campaign AND pulse_private.allowed(a,u)))
 AND (coalesce(args->>'category','')='' OR n.category=args->>'category')
 AND (coalesce((args->>'history')::boolean,false) OR NOT n.category=ANY(coalesce(s.muted,'{}')))
 ORDER BY n.created_at DESC,n.id LIMIT 30 OFFSET greatest(0,(args->>'offset')::int)) t),'[]'),
 'popup',(SELECT a.id FROM pulse_private.posts a JOIN pulse_private.receipts r ON r.post=a.id AND r.uid=u
 JOIN public.notifications n ON n.campaign=a.id AND n.user_id=u
 WHERE a.popup AND NOT r.seen AND NOT n.archived AND NOT n.read AND pulse_private.allowed(a,u)
 AND NOT n.category=ANY(coalesce(s.muted,'{}')) AND NOT pulse_private.quiet(u) ORDER BY a.starts DESC LIMIT 1));
 END IF;
 IF op='feed' THEN
 SELECT coalesce(jsonb_agg(t),'[]') INTO result FROM (
 SELECT a.id,a.kind,a.title,a.body,a.image,a.link,a.label,a.starts,a.ends,a.event_at,a.coins,a.quantity,a.goal,a.options,
 c.name cosmetic,b.name crate,r.seen,r.claimed,r.reaction,r.vote,
 CASE WHEN a.goal>0 THEN (SELECT count(*) FROM public.chapter_reads WHERE user_id=u AND read_at>=coalesce(a.event_at,a.starts)) ELSE 0 END progress,
 (SELECT count(*) FROM pulse_private.receipts v WHERE v.post=a.id AND v.reaction IS NOT NULL) reactions,
 ARRAY(SELECT count(v.vote) FROM generate_series(1,cardinality(a.options)) i LEFT JOIN pulse_private.receipts v ON v.post=a.id AND v.vote=i GROUP BY i ORDER BY i) totals
 FROM pulse_private.posts a LEFT JOIN pulse_private.receipts r ON r.uid=u AND r.post=a.id
 LEFT JOIN public.cosmetics c ON c.id=a.cosmetic LEFT JOIN public.loot_crate_types b ON b.id=a.crate
 WHERE a.code IS NULL AND pulse_private.allowed(a,u) AND (pid IS NULL OR a.id=pid)
 ORDER BY a.starts DESC,a.id) t;
 RETURN result;
 END IF;
 IF op='live' THEN
 RETURN (SELECT coalesce(jsonb_agg(t),'[]') FROM (
 SELECT m.title,m.slug,c.number,c.published_at FROM public.chapters c JOIN public.manga m ON m.id=c.manga_id
 WHERE m.published AND m.deleted_at IS NULL AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now()
 AND EXISTS(SELECT FROM public.chapter_pages pg WHERE pg.chapter_id=c.id)
 ORDER BY c.published_at DESC LIMIT 5) t);
 END IF;
 IF op='daily' THEN
 RETURN jsonb_build_object('reads',(SELECT count(*) FROM public.chapter_reads WHERE user_id=u AND read_on=today),
 'week',(SELECT count(*) FROM public.chapter_reads WHERE user_id=u AND read_on>=today-6),
 'updates',(SELECT count(*) FROM public.notifications WHERE user_id=u AND category='reading' AND created_at>=today::timestamp AT TIME ZONE 'America/Sao_Paulo'),
 'memory',(SELECT jsonb_build_object('title',m.title,'slug',m.slug,'day',r.read_on,'number',c.number)
 FROM public.chapter_reads r JOIN public.manga m ON m.id=r.manga_id JOIN public.chapters c ON c.id=r.chapter_id
 WHERE r.user_id=u AND r.read_on<today AND m.published AND m.deleted_at IS NULL AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now()
 ORDER BY (to_char(r.read_on,'MMDD')=to_char(today,'MMDD')) DESC,r.read_at LIMIT 1));
 END IF;
 RAISE EXCEPTION 'Operação desconhecida.';
END $$;
REVOKE ALL ON FUNCTION public.eternal_pulse(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_pulse(text,jsonb) TO authenticated;
--> statement-breakpoint
-- Small leased batches. Only the delivery service has access to push endpoints.
CREATE FUNCTION public.pulse_delivery(op text,args jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item record; result jsonb; previous text:=current_setting('request.jwt.claim.sub',true);
BEGIN
 IF op='ack' THEN
 DELETE FROM pulse_private.devices WHERE endpoint IN(SELECT o.endpoint FROM pulse_private.outbox o WHERE o.id IN(SELECT value::uuid FROM jsonb_array_elements_text(args->'gone')));
 DELETE FROM pulse_private.outbox WHERE id IN(SELECT value::uuid FROM jsonb_array_elements_text(args->'sent'));
 RETURN 'true';
 END IF;
 IF op='sync' THEN
 FOR item IN SELECT uid FROM pulse_private.devices GROUP BY uid HAVING min(checked) IS NULL OR min(checked)<now()-interval '4 minutes'
 ORDER BY min(checked) NULLS FIRST LIMIT 100 LOOP
 PERFORM set_config('request.jwt.claim.sub',item.uid::text,true);
 PERFORM radar_private.sync_notifications();
 PERFORM pulse_private.sync(item.uid);
 UPDATE pulse_private.devices SET checked=now() WHERE uid=item.uid;
 END LOOP;
 PERFORM set_config('request.jwt.claim.sub',coalesce(previous,''),true);
 DELETE FROM pulse_private.outbox o USING public.notifications n WHERE n.id=o.notice AND (n.read OR n.archived OR n.created_at<now()-interval '24 hours' OR (o.tries>=4 AND o.due<=now())
 OR EXISTS(SELECT FROM pulse_private.settings s WHERE s.uid=n.user_id AND n.category=ANY(s.muted))
 OR (n.campaign IS NOT NULL AND NOT EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=n.campaign AND pulse_private.allowed(a,n.user_id))));
 RETURN 'true';
 END IF;
 IF op<>'lease' THEN RAISE EXCEPTION 'Invalid delivery operation'; END IF;
 WITH batch AS (SELECT o.id FROM pulse_private.outbox o JOIN public.notifications n ON n.id=o.notice
 WHERE o.due<=now() AND o.tries<4 AND NOT n.read AND NOT n.archived AND NOT pulse_private.quiet(n.user_id)
 AND NOT EXISTS(SELECT FROM pulse_private.settings s WHERE s.uid=n.user_id AND n.category=ANY(s.muted))
 AND (n.campaign IS NULL OR EXISTS(SELECT FROM pulse_private.posts a WHERE a.id=n.campaign AND pulse_private.allowed(a,n.user_id)))
 ORDER BY o.due LIMIT 100 FOR UPDATE OF o SKIP LOCKED),
 leased AS (UPDATE pulse_private.outbox o SET tries=tries+1,due=now()+interval '10 minutes' FROM batch WHERE o.id=batch.id RETURNING o.*)
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',l.id,'endpoint',d.endpoint,'keys',d.keys,'category',n.category)),'[]') INTO result
 FROM leased l JOIN pulse_private.devices d ON d.endpoint=l.endpoint JOIN public.notifications n ON n.id=l.notice AND n.user_id=d.uid;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.pulse_delivery(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.pulse_delivery(text,jsonb) TO service_role;

INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('f37b49b84a5066118dfe88ebcd307139a1ff425ee3e436c224318c8448e29352',1798254000000);
COMMIT;
