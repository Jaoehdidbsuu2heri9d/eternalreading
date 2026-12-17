-- ETERNAL READING — Guildas de leitores
-- Execute inteiro uma vez, após 0064, sem outro migrador em execução.
-- Preserva vínculos, pontos, missões e prêmios.
-- Fonte: drizzle/migrations/0065_guildas.sql
-- SHA256: 159b48944bc318d26fbd9e22fb414bf59c19f9bcad468abc6d28c2a699e7650b
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
DO $check$
DECLARE expected record;
BEGIN
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '159b48944bc318d26fbd9e22fb414bf59c19f9bcad468abc6d28c2a699e7650b') THEN
    RAISE EXCEPTION '0065 já registrada. Não execute de novo.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 65 THEN
    RAISE EXCEPTION 'É necessário o histórico de 0000 a 0064. Nada aplicado.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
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
      ('0064_pix_apoio', '7839493645aa8e3e27b414fc030938ba47e80df82e579e9829a99322a30ad3d5', 1797486804000::bigint)
  ) AS entries(tag,hash,created_at) LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. Nada aplicado.', expected.tag;
    END IF;
  END LOOP;
END
$check$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- Keep all four original guilds, their keys, season scores and earned inventory.
ALTER TABLE public.factions
 ADD COLUMN guild_tag text,
 ADD COLUMN admission text NOT NULL DEFAULT 'open' CHECK(admission IN ('open','request','invite')),
 ADD COLUMN guild_xp bigint NOT NULL DEFAULT 0 CHECK(guild_xp>=0),
 ADD COLUMN banner text NOT NULL DEFAULT 'stars',
 ADD COLUMN official boolean NOT NULL DEFAULT true;
UPDATE public.factions f SET guild_tag=CASE slug WHEN 'ordem-da-chama' THEN 'FIRE'
 WHEN 'ordem-lunar' THEN 'LUNA' WHEN 'guardioes-do-portal' THEN 'PORT' WHEN 'corvos-eternos' THEN 'CORV'
 ELSE 'G'||lpad(f.sort_order::text,4,'0') END,
 guild_xp=coalesce((SELECT sum(u.contribution_points) FROM public.user_factions u WHERE u.faction_slug=f.slug),0);
ALTER TABLE public.factions ALTER COLUMN guild_tag SET NOT NULL,
 ADD CONSTRAINT guild_tag_format CHECK (guild_tag ~ '^[A-Z0-9]{2,5}$'), ADD UNIQUE(guild_tag);
CREATE UNIQUE INDEX guild_names ON public.factions(lower(btrim(name)));
ALTER TABLE public.user_factions ADD COLUMN guild_role text NOT NULL DEFAULT 'member'
 CHECK (guild_role IN ('founder','deputy','officer','veteran','member'));
CREATE UNIQUE INDEX guild_founder ON public.user_factions(faction_slug) WHERE guild_role='founder';
UPDATE public.faction_missions SET description=replace(replace(description,'sua facção','sua guilda'),'sua ordem','sua guilda')
 WHERE description LIKE '%sua facção%' OR description LIKE '%sua ordem%';

CREATE TABLE public.guild_halls(
 slug text PRIMARY KEY REFERENCES public.factions(slug),
 notice text NOT NULL DEFAULT '', treasury integer NOT NULL DEFAULT 0 CHECK(treasury>=0),
 unlocks text[] NOT NULL DEFAULT '{}', creator uuid REFERENCES auth.users ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.guild_halls(slug) SELECT slug FROM public.factions;
-- Account deletion must not strand the remaining members without a leader.
CREATE FUNCTION public.guild_succession() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 UPDATE public.user_factions SET guild_role='founder' WHERE user_id=(
   SELECT user_id FROM public.user_factions WHERE faction_slug=OLD.faction_slug
   ORDER BY CASE guild_role WHEN 'deputy' THEN 1 WHEN 'officer' THEN 2 WHEN 'veteran' THEN 3 ELSE 4 END,
   contribution_points DESC,joined_at,user_id LIMIT 1 FOR UPDATE);
 IF NOT FOUND THEN UPDATE public.factions SET active=false WHERE slug=OLD.faction_slug AND NOT official; END IF;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.guild_succession() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guild_succession AFTER DELETE ON public.user_factions FOR EACH ROW
 WHEN(OLD.guild_role='founder') EXECUTE FUNCTION public.guild_succession();
CREATE INDEX guild_creator ON public.guild_halls(creator,created_at);
CREATE TABLE public.guild_access(
 slug text REFERENCES public.factions(slug), person uuid REFERENCES auth.users ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('request','invite','blocked')), sent_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(slug,person)
);
CREATE INDEX guild_inbox ON public.guild_access(person);
CREATE TABLE public.guild_feed(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL REFERENCES public.factions(slug),
 author uuid REFERENCES auth.users ON DELETE SET NULL, body text NOT NULL, activity boolean NOT NULL,
 sent_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX guild_feed_recent ON public.guild_feed(slug,sent_at DESC);
CREATE TABLE public.guild_weeks(
 week date, slug text REFERENCES public.factions(slug), person uuid REFERENCES auth.users ON DELETE CASCADE,
 score int NOT NULL, PRIMARY KEY(week,slug,person)
);
CREATE INDEX guild_person_week ON public.guild_weeks(person,week);
CREATE TABLE public.guild_archive(
 person uuid REFERENCES auth.users ON DELETE CASCADE, slug text REFERENCES public.factions(slug),
 score integer NOT NULL, season uuid, seasonal integer, chapters integer,
 PRIMARY KEY(person,slug)
);
ALTER TABLE public.guild_halls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_archive ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.guild_halls,public.guild_access,public.guild_feed,public.guild_weeks,public.guild_archive FROM PUBLIC,anon,authenticated;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON public.factions,public.user_factions FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.guild_limit(xp bigint) RETURNS int LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT CASE WHEN xp>=24500 THEN 100 WHEN xp>=14500 THEN 65 WHEN xp>=9500 THEN 50
 WHEN xp>=4500 THEN 35 WHEN xp>=2000 THEN 25 ELSE 15 END
$$;
REVOKE ALL ON FUNCTION public.guild_limit(bigint) FROM PUBLIC,anon,authenticated;
-- Only the existing trusted chapter and mission triggers can increase contribution.
CREATE FUNCTION public.guild_credit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE w date:=date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date;
 delta int:=NEW.contribution_points-OLD.contribution_points; points int; before_score int; balance int;
BEGIN
 IF delta<=0 THEN RETURN NEW; END IF;
 UPDATE public.factions SET guild_xp=guild_xp+delta WHERE slug=NEW.faction_slug;
 SELECT least(delta,greatest(0,1000-coalesce(sum(score),0))) INTO points FROM public.guild_weeks WHERE week=w AND person=NEW.user_id;
 IF points=0 THEN RETURN NEW; END IF;
 SELECT coalesce(sum(score),0) INTO before_score FROM public.guild_weeks WHERE week=w AND slug=NEW.faction_slug;
 INSERT INTO public.guild_weeks VALUES(w,NEW.faction_slug,NEW.user_id,points)
 ON CONFLICT(week,slug,person) DO UPDATE SET score=public.guild_weeks.score+excluded.score;
 balance:=(before_score+points)/100-before_score/100;
 IF before_score<1500 AND before_score+points>=1500 THEN
   balance:=balance+15;
   INSERT INTO public.guild_feed(slug,body,activity) VALUES(NEW.faction_slug,'Leviatã derrotado! O tesouro recebeu 15 cristais extras.',true);
 END IF;
 IF balance>0 THEN UPDATE public.guild_halls SET treasury=treasury+balance WHERE slug=NEW.faction_slug; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guild_credit() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guild_credit AFTER UPDATE OF contribution_points ON public.user_factions FOR EACH ROW EXECUTE FUNCTION public.guild_credit();

-- Preserve per-guild records when switching. Never move another guild's points.
CREATE FUNCTION public.guild_restore() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE prior public.guild_archive%ROWTYPE;
BEGIN
 SELECT * INTO prior FROM public.guild_archive WHERE person=NEW.user_id AND slug=NEW.faction_slug;
 NEW.contribution_points:=coalesce(prior.score,0);
 UPDATE public.faction_season_members m SET faction_slug=NEW.faction_slug,
   contribution_points=CASE WHEN prior.season=m.season_id THEN prior.seasonal ELSE 0 END,
   chapters_read=CASE WHEN prior.season=m.season_id THEN prior.chapters ELSE 0 END,
   joined_at=now(), last_activity_at=NULL
 FROM public.faction_seasons s WHERE s.id=m.season_id AND m.user_id=NEW.user_id
   AND s.status='active' AND s.start_at<=now() AND s.end_at>now() AND m.faction_slug<>NEW.faction_slug;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guild_restore() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guild_restore BEFORE INSERT ON public.user_factions FOR EACH ROW EXECUTE FUNCTION public.guild_restore();
--> statement-breakpoint
-- Existing clients cannot bypass admission, limits or bans via the original RPC.
ALTER FUNCTION public.choose_faction(text) RENAME TO guild_enroll_internal;
REVOKE ALL ON FUNCTION public.guild_enroll_internal(text) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.choose_faction(p_faction_slug text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); f public.factions%ROWTYPE; access_kind text; current_slug text;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,65));
 SELECT * INTO f FROM public.factions WHERE slug=p_faction_slug AND active FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 SELECT faction_slug INTO current_slug FROM public.user_factions WHERE user_id=uid;
 IF FOUND THEN RETURN current_slug=f.slug; END IF;
 SELECT kind INTO access_kind FROM public.guild_access WHERE slug=f.slug AND person=uid;
 IF access_kind='blocked' OR (f.admission<>'open' AND access_kind IS DISTINCT FROM 'invite') THEN
   RAISE EXCEPTION 'É necessário um convite válido.';
 END IF;
 IF NOT f.official AND (SELECT count(*) FROM public.user_factions WHERE faction_slug=f.slug)>=public.guild_limit(f.guild_xp) THEN
   RAISE EXCEPTION 'A guilda está lotada.';
 END IF;
 IF NOT public.guild_enroll_internal(f.slug) THEN RETURN false; END IF;
 DELETE FROM public.guild_access WHERE person=uid AND kind<>'blocked';
 INSERT INTO public.guild_feed(slug,author,body,activity) VALUES(f.slug,uid,'entrou na guilda',true);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.choose_faction(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.choose_faction(text) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.guild_action(p_action text,p_slug text,p_data jsonb DEFAULT '{}')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); f public.factions%ROWTYPE; me text; member_role text; target uuid; label text;
 tag text:=upper(btrim(p_data->>'tag')); title text:=btrim(p_data->>'name'); mode text:=p_data->>'mode';
 msg text:=btrim(coalesce(p_data->>'text','')); item text:=p_data->>'banner'; cost int;
 emblem_key text:=p_data->>'emblem'; color text:=p_data->>'color'; note text; staff boolean; lead boolean;
 banned boolean; moderator boolean; who text; old_score int;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,65));
 SELECT username INTO STRICT who FROM public.profiles WHERE id=uid;
 banned:=EXISTS(SELECT 1 FROM public.comment_bans WHERE user_id=uid);
 moderator:=coalesce(public.has_role(uid,'admin'::public.app_role),false);
 IF banned AND p_action IN ('create','edit','chat','notice','invite','request') THEN RAISE EXCEPTION 'Publicação suspensa.'; END IF;
 IF p_action IN ('create','edit') AND
  (coalesce(color,'') NOT IN ('#FBBF24','#C4B5FD','#67E8F9','#FB7185','#6EE7B7','#93C5FD')
   OR coalesce(emblem_key,'') NOT IN ('flame','moon','portal','raven') OR coalesce(mode,'') NOT IN ('open','request','invite')
   OR length(msg) NOT BETWEEN 3 AND 280 OR length(coalesce(p_data->>'rules',''))>600) THEN RAISE EXCEPTION 'Confira os dados da guilda.'; END IF;
 IF p_action='create' THEN
   IF EXISTS(SELECT 1 FROM public.user_factions WHERE user_id=uid) THEN RAISE EXCEPTION 'Saia da guilda atual antes de fundar outra.'; END IF;
   IF coalesce(tag,'') !~ '^[A-Z0-9]{2,5}$' OR coalesce(title,'') !~ '^[[:alnum:]À-ÿ][[:alnum:]À-ÿ ._-]{2,31}$'
      OR tag IN ('ADMIN','STAFF','MOD','OWNER') THEN RAISE EXCEPTION 'Confira nome e sigla. Siglas da equipe são reservadas.'; END IF;
   IF EXISTS(SELECT 1 FROM public.guild_halls WHERE creator=uid AND created_at>now()-interval '24 hours') THEN RAISE EXCEPTION 'Você já fundou uma guilda nas últimas 24 horas.'; END IF;
   PERFORM pg_advisory_xact_lock(650065);
   p_slug:='guild-'||lower(tag);
   BEGIN
     INSERT INTO public.factions(slug,name,short_name,founder,founder_title,motto,description,lore,virtues,
         emblem,accent_color,gradient_class,sort_order,guild_tag,admission,official)
     SELECT p_slug,title,tag,who,'Fundador da guilda','['||tag||'] · '||title,msg,
       coalesce(nullif(btrim(p_data->>'rules'),''),'Respeite os demais leitores.'),ARRAY[]::text[],
       emblem_key,color,'',coalesce(max(sort_order),0)+1,tag,mode,false FROM public.factions;
   EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'Este nome ou sigla já está em uso.'; END;
   INSERT INTO public.guild_halls(slug,creator) VALUES(p_slug,uid);
   INSERT INTO public.guild_access(slug,person,kind) VALUES(p_slug,uid,'invite');
   IF NOT public.choose_faction(p_slug) THEN RAISE EXCEPTION 'Não foi possível fundar a guilda.'; END IF;
   UPDATE public.user_factions SET guild_role='founder' WHERE user_id=uid;
   RETURN 'Guilda fundada!';
 END IF;
 SELECT * INTO STRICT f FROM public.factions WHERE slug=p_slug AND active FOR UPDATE;
 SELECT guild_role INTO me FROM public.user_factions WHERE user_id=uid AND faction_slug=p_slug;
 IF p_action='decline' THEN
   DELETE FROM public.guild_access WHERE slug=p_slug AND person=uid AND kind<>'blocked';
   RETURN 'Entrada cancelada.';
 END IF;
 IF p_action='request' AND f.admission='request' AND NOT EXISTS(SELECT 1 FROM public.user_factions WHERE user_id=uid) THEN
   INSERT INTO public.guild_access(slug,person,kind) VALUES(p_slug,uid,'request') ON CONFLICT DO NOTHING;
   IF NOT FOUND THEN RAISE EXCEPTION 'Pedido indisponível ou já enviado.'; END IF;
   RETURN 'Pedido enviado. Após a aprovação, aceite o convite.';
 END IF;
 IF me IS NULL THEN RAISE EXCEPTION 'Apenas integrantes da guilda.'; END IF;
 lead:=me IN ('founder','deputy') OR (moderator AND f.official); staff:=lead OR me='officer';
 IF p_action IN ('invite','approve','reject','kick','rank','transfer','unblock') AND staff THEN
   SELECT id,username INTO STRICT target,label FROM public.profiles WHERE lower(username)=lower(btrim(p_data->>'username'));
   IF target=uid THEN RAISE EXCEPTION 'Escolha outro leitor.'; END IF;
   SELECT guild_role INTO member_role FROM public.user_factions WHERE user_id=target AND faction_slug=p_slug;
 END IF;
 IF p_action='chat' THEN
   IF length(msg) NOT BETWEEN 1 AND 500 OR EXISTS(SELECT 1 FROM public.guild_feed WHERE slug=p_slug AND author=uid AND NOT activity AND sent_at>now()-interval '3 seconds')
   THEN RAISE EXCEPTION 'Confira a mensagem e aguarde três segundos.'; END IF;
   INSERT INTO public.guild_feed(slug,author,body,activity) VALUES(p_slug,uid,msg,false);
   RETURN 'Mensagem enviada.';
 ELSIF p_action='remove' THEN
   DELETE FROM public.guild_feed WHERE slug=p_slug AND id=(p_data->>'id')::uuid AND NOT activity AND (staff OR moderator OR author=uid);
   IF NOT FOUND THEN RAISE EXCEPTION 'Mensagem indisponível.'; END IF;
   RETURN 'Mensagem removida.';
 ELSIF p_action='notice' AND staff AND length(msg)<=350 THEN
   UPDATE public.guild_halls SET notice=msg WHERE slug=p_slug;
   note:='atualizou o mural';
 ELSIF p_action='edit' AND lead AND NOT f.official THEN
   UPDATE public.factions SET description=msg,lore=coalesce(nullif(btrim(p_data->>'rules'),''),'Respeite os demais leitores.'),
     emblem=emblem_key,accent_color=color,admission=mode WHERE slug=p_slug;
   note:='atualizou a guilda';
 ELSIF p_action IN ('approve','invite') AND staff THEN
   IF EXISTS(SELECT 1 FROM public.user_factions WHERE user_id=target) THEN RAISE EXCEPTION 'O leitor já pertence a uma guilda.'; END IF;
   IF p_action='approve' THEN
     UPDATE public.guild_access SET kind='invite',sent_at=now() WHERE slug=p_slug AND person=target AND kind='request';
   ELSE
     INSERT INTO public.guild_access(slug,person,kind) VALUES(p_slug,target,'invite') ON CONFLICT DO NOTHING;
   END IF;
   IF NOT FOUND THEN RAISE EXCEPTION 'Convite indisponível ou já enviado.'; END IF;
   RETURN 'Convite enviado.';
 ELSIF staff AND (p_action='reject' OR (p_action='unblock' AND lead)) THEN
   DELETE FROM public.guild_access WHERE slug=p_slug AND person=target AND
    ((p_action='reject' AND kind<>'blocked') OR (p_action='unblock' AND kind='blocked'));
   IF NOT FOUND THEN RAISE EXCEPTION 'Pedido indisponível.'; END IF;
   RETURN 'Lista atualizada.';
 ELSIF p_action='rank' AND NOT f.official AND (me='founder' OR (me='deputy' AND member_role<>'deputy')) AND member_role<>'founder'
    AND (p_data->>'role' IN ('member','veteran','officer') OR (me='founder' AND p_data->>'role'='deputy')) THEN
   UPDATE public.user_factions SET guild_role=p_data->>'role' WHERE user_id=target AND faction_slug=p_slug;
   note:='alterou o cargo de @'||label;
 ELSIF p_action='transfer' AND me='founder' AND member_role IS NOT NULL THEN
   UPDATE public.user_factions SET guild_role='deputy' WHERE user_id=uid;
   UPDATE public.user_factions SET guild_role='founder' WHERE user_id=target AND faction_slug=p_slug;
   note:='transferiu a liderança para @'||label;
 ELSIF p_action='leave' OR (p_action='kick' AND staff AND member_role<>'founder' AND
    (me='founder' OR (me='deputy' AND member_role<>'deputy') OR member_role IN ('member','veteran'))) THEN
   IF p_action='leave' THEN
     IF me='founder' AND EXISTS(SELECT 1 FROM public.user_factions WHERE faction_slug=p_slug AND user_id<>uid) THEN
       RAISE EXCEPTION 'Transfira a liderança antes de sair.';
     END IF;
     target:=uid; note:='saiu da guilda';
   ELSE
     INSERT INTO public.guild_access(slug,person,kind) VALUES(p_slug,target,'blocked')
       ON CONFLICT(slug,person) DO UPDATE SET kind='blocked';
     note:='removeu @'||label;
   END IF;
   DELETE FROM public.user_factions WHERE user_id=target AND faction_slug=p_slug RETURNING contribution_points INTO STRICT old_score;
   INSERT INTO public.guild_archive(person,slug,score,season,seasonal,chapters)
    SELECT target,p_slug,old_score,s.id,coalesce(m.contribution_points,0),coalesce(m.chapters_read,0)
    FROM (SELECT 1) t LEFT JOIN public.faction_seasons s ON s.status='active'
    LEFT JOIN public.faction_season_members m ON m.user_id=target AND m.season_id=s.id AND m.faction_slug=p_slug
    ON CONFLICT(person,slug) DO UPDATE SET score=excluded.score,season=excluded.season,seasonal=excluded.seasonal,chapters=excluded.chapters;
 ELSIF p_action='banner' AND lead AND item IN ('stars','dawn','tide','eclipse','inferno') THEN
   IF item<>'stars' AND f.guild_xp<2000 THEN RAISE EXCEPTION 'Disponível no nível 5.'; END IF;
   cost:=CASE item WHEN 'eclipse' THEN 30 WHEN 'inferno' THEN 50 ELSE 0 END;
   UPDATE public.guild_halls SET treasury=treasury-cost,unlocks=array_append(unlocks,item)
    WHERE slug=p_slug AND NOT item=ANY(unlocks) AND treasury>=cost;
   IF NOT EXISTS(SELECT 1 FROM public.guild_halls WHERE slug=p_slug AND item=ANY(unlocks)) THEN RAISE EXCEPTION 'Cristais insuficientes.'; END IF;
   UPDATE public.factions SET banner=item WHERE slug=p_slug;
   note:='equipou um estandarte';
 ELSE RAISE EXCEPTION 'Ação sem permissão ou dados inválidos.';
 END IF;
 INSERT INTO public.guild_feed(slug,author,body,activity) VALUES(p_slug,uid,note,true);
 RETURN 'Guilda atualizada.';
EXCEPTION WHEN no_data_found THEN RAISE EXCEPTION 'Guilda ou leitor não encontrado.';
END $$;
REVOKE ALL ON FUNCTION public.guild_action(text,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_action(text,text,jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.guild_center() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); g text; r text; staff boolean; w date:=date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 SELECT faction_slug,guild_role INTO g,r FROM public.user_factions WHERE user_id=uid;
 IF g IS NULL THEN
   RETURN jsonb_build_object('inbox',coalesce((SELECT jsonb_object_agg(a.slug,a.kind) FROM public.guild_access a
     JOIN public.factions f ON f.slug=a.slug WHERE a.person=uid AND f.active),'{}'));
 END IF;
 staff:=r IN ('founder','deputy','officer') OR (public.has_role(uid,'admin'::public.app_role) AND EXISTS(SELECT 1 FROM public.factions WHERE slug=g AND official));
 RETURN (SELECT jsonb_build_object('slug',g,'role',r,'notice',h.notice,'treasury',h.treasury,'unlocks',h.unlocks,
  'moderator',public.has_role(uid,'admin'::public.app_role),
  'score',coalesce((SELECT sum(score) FROM public.guild_weeks WHERE week=w AND slug=g),0),
  'members',(SELECT jsonb_agg(m) FROM (
    SELECT p.username,u.guild_role AS role,u.contribution_points AS points,u.user_id=uid AS self
    FROM public.user_factions u JOIN public.profiles p ON p.id=u.user_id WHERE u.faction_slug=g
    ORDER BY u.contribution_points DESC,u.joined_at LIMIT 100) m),
  'access',CASE WHEN staff THEN (SELECT jsonb_agg(a) FROM (
    SELECT p.username,x.kind FROM public.guild_access x JOIN public.profiles p ON p.id=x.person
    WHERE x.slug=g ORDER BY x.sent_at DESC LIMIT 100) a) END,
  'feed',(SELECT jsonb_agg(line) FROM (
    SELECT x.id,p.username,x.author=uid AS self,x.body,x.activity,x.sent_at FROM public.guild_feed x
    LEFT JOIN public.profiles p ON p.id=x.author WHERE x.slug=g ORDER BY x.sent_at DESC LIMIT 60) line)
 ) FROM public.guild_halls h WHERE h.slug=g);
END $$;
REVOKE ALL ON FUNCTION public.guild_center() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_center() TO authenticated;

CREATE FUNCTION public.guild_badges(p_users uuid[])
RETURNS TABLE(person uuid, tag text, color text, role_name text, lvl integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT u.user_id,f.guild_tag,f.accent_color,u.guild_role,least(50,1+f.guild_xp/500)::integer
 FROM public.user_factions u JOIN public.factions f ON f.slug=u.faction_slug
 WHERE auth.uid() IS NOT NULL AND f.active AND u.user_id=ANY(p_users[1:200])
$$;
REVOKE ALL ON FUNCTION public.guild_badges(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_badges(uuid[]) TO authenticated;

-- Pair Monday's contenders using only completed weeks. New teams qualify by reading.
CREATE FUNCTION public.guild_war()
RETURNS TABLE(slug text, name text, score bigint, previous bigint, opponent text, territory integer, last_opponent text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH calendar AS (SELECT date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date AS w),
 totals AS (
 SELECT f.slug,f.name,coalesce(sum(t.score) FILTER(WHERE t.week=c.w),0) AS score,
  coalesce(sum(t.score) FILTER(WHERE t.week=c.w-7),0) AS previous,coalesce(sum(t.score) FILTER(WHERE t.week=c.w-14),0) AS earlier
 FROM public.factions f CROSS JOIN calendar c LEFT JOIN public.guild_weeks t ON t.slug=f.slug AND t.week IN(c.w,c.w-7,c.w-14)
 WHERE f.active AND auth.uid() IS NOT NULL GROUP BY f.slug,f.name
 ), seeded AS (
 SELECT t.*,row_number() OVER(ORDER BY t.previous DESC,t.slug) AS pos,row_number() OVER(ORDER BY t.earlier DESC,t.slug) AS old_pos FROM totals t
 )
 SELECT a.slug,a.name,a.score,a.previous,b.slug,CASE WHEN a.previous>0 AND a.pos<=3 THEN a.pos::int END,d.slug
 FROM seeded a LEFT JOIN seeded b ON b.pos=a.pos+CASE WHEN a.pos%2=1 THEN 1 ELSE -1 END
  AND a.previous>0 AND b.previous>0
 LEFT JOIN seeded d ON d.old_pos=a.old_pos+CASE WHEN a.old_pos%2=1 THEN 1 ELSE -1 END
  AND a.earlier>0 AND d.earlier>0 ORDER BY a.score DESC,a.previous DESC,a.slug
$$;
REVOKE ALL ON FUNCTION public.guild_war() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_war() TO authenticated;
--> statement-breakpoint
-- Materialize only earned pieces, before the existing AFTER trigger grants inventory.
CREATE FUNCTION public.guild_season_art() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,required_level,
   required_plan,active,coin_price,availability,sort,in_shop,sold,effect,frame_category,featured,released_at,
   after_event,exclusive_tag,keep_after_plan)
 SELECT 'faction-'||f.slug||'-'||k.suffix,k.prefix||f.name,'Guerra de guildas · '||f.name,
   c.kind,c.rarity,CASE c.kind WHEN 'frame' THEN f.accent_color WHEN 'title' THEN 'Campeão · '||f.name ELSE '✦ '||f.guild_tag END,
   c.animation,1,'free',true,NULL,'exclusive',c.sort,false,0,c.effect,c.frame_category,false,now(),'keep','achievement',true
 FROM public.factions f CROSS JOIN (VALUES ('sigil','Estandarte · '),('champion-title','Campeão · '),('champion-frame','Moldura · ')) k(suffix,prefix)
 JOIN public.cosmetics c ON c.slug='faction-ordem-lunar-'||k.suffix
 WHERE NOT f.official AND (k.suffix='sigil' OR f.slug=NEW.winner_slug)
 AND EXISTS(SELECT 1 FROM public.faction_season_members m WHERE m.season_id=NEW.id AND m.faction_slug=f.slug
   AND (m.chapters_read>0 OR m.contribution_points>0))
 ON CONFLICT(slug) DO NOTHING;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guild_season_art() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guild_season_art BEFORE UPDATE OF status ON public.faction_seasons FOR EACH ROW
 WHEN (NEW.status='completed' AND OLD.status IS DISTINCT FROM NEW.status) EXECUTE FUNCTION public.guild_season_art();
-- FIM DA MIGRATION ORIGINAL
INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('159b48944bc318d26fbd9e22fb414bf59c19f9bcad468abc6d28c2a699e7650b',1797486805000);
COMMIT;
SELECT '0065_guildas' AS migracao,
  to_regprocedure('public.guild_center()') IS NOT NULL AS confirmacao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '159b48944bc318d26fbd9e22fb414bf59c19f9bcad468abc6d28c2a699e7650b' AND created_at = 1797486805000) AS registrada;
