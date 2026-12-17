-- ETERNAL READING — Ascensão das Auras — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-auras-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0061_ascensao_auras.sql
-- SHA256 da migration original: fa6d47d7bc735d610f9d3ec7f7d5e8679bd510933b608b34db7a186d7947be04
-- Requer o histórico de 0000 a 0060. Adiciona seis molduras evolutivas e uma borda.
-- Não reajusta preços existentes nem altera saldos, inventários ou assinaturas.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0061_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0061.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = 'fa6d47d7bc735d610f9d3ec7f7d5e8679bd510933b608b34db7a186d7947be04' AND created_at = 1797486801000) THEN
    RAISE EXCEPTION 'A migration 0061 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 61 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 61 migrations, de 0000 a 0060. Nada foi aplicado.';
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
      ('0060_frame_atelier', '72cbea3502fc3e033a4cb0c4cff5a99b575f0d12ce6d511331bb2afd6dc6303a', 1797480532156::bigint)
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0061.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.cosmetics') IS NULL OR to_regclass('public.cosmetic_collections') IS NULL
     OR to_regprocedure('public.my_frame_atelier()') IS NULL THEN
    RAISE EXCEPTION 'Catálogo ou funções de acesso ausentes. Nada foi aplicado.';
  END IF;
END
$eternal_0061_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- One source for the reading milestones shown to owners and evaluated by the server.
CREATE FUNCTION public.aura_milestones() RETURNS integer[] LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT ARRAY[0,50,150,500,1000,2500]
$$;
REVOKE ALL ON FUNCTION public.aura_milestones() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.aura_milestones() TO authenticated;
ALTER TABLE public.cosmetic_collections
 ADD COLUMN work_id uuid REFERENCES public.manga(id) ON DELETE SET NULL,
 ADD COLUMN required_slots text[] CHECK (required_slots IS NULL OR (
   cardinality(required_slots) BETWEEN 2 AND 8 AND
   required_slots <@ ARRAY['frame','effect','badge','banner','title','border','theme','background']::text[]));
CREATE INDEX collection_work_idx ON public.cosmetic_collections(work_id) WHERE work_id IS NOT NULL;
GRANT UPDATE(work_id,required_slots) ON public.cosmetic_collections TO authenticated;
CREATE FUNCTION public.check_collection_art() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.work_id IS NOT NULL AND NOT EXISTS(SELECT FROM public.manga
   WHERE id=NEW.work_id AND published AND deleted_at IS NULL) THEN RAISE EXCEPTION 'invalid work'; END IF;
 IF NEW.required_slots IS NOT NULL AND cardinality(NEW.required_slots)<>(SELECT count(DISTINCT k)
   FROM unnest(NEW.required_slots) k) THEN RAISE EXCEPTION 'duplicate slot'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.check_collection_art() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER check_collection_art BEFORE INSERT OR UPDATE OF work_id,required_slots
 ON public.cosmetic_collections FOR EACH ROW EXECUTE FUNCTION public.check_collection_art();
CREATE OR REPLACE FUNCTION public.atelier_sets() RETURNS TABLE(slug text,name text,accent text,kinds text[])
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT g.slug,g.name,g.accent,coalesce(g.required_slots,array_agg(DISTINCT c.kind ORDER BY c.kind))
 FROM public.cosmetic_collections g JOIN public.cosmetics c ON c.collection_slug=g.slug
 WHERE g.active AND c.active GROUP BY g.slug,g.name,g.accent,g.required_slots
 HAVING count(DISTINCT c.kind)>=2 AND (g.required_slots IS NULL OR g.required_slots <@ array_agg(c.kind::text))
$$;
--> statement-breakpoint
-- The first five stages of the two original companions stay unlocked as before.
CREATE FUNCTION public.frame_rank(p_reader uuid,p_slug text) RETURNS integer
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 WITH limits AS (SELECT CASE
  WHEN p_slug IN ('ascensao-dragon','ascensao-phoenix') THEN ARRAY[0,10,100,500,1000]
  WHEN p_slug IN ('aura-shadow','aura-ruby','aura-divine','aura-void','aura-phoenix','aura-swords') THEN public.aura_milestones()
  ELSE NULL END AS marks)
 SELECT count(*)::integer-1 FROM unnest((SELECT marks FROM limits)) threshold WHERE threshold<=
  (SELECT count(*) FROM (SELECT FROM public.chapter_reads WHERE user_id=p_reader
    LIMIT (SELECT max(m) FROM unnest((SELECT marks FROM limits)) m)) q)
$$;
REVOKE ALL ON FUNCTION public.frame_rank(uuid,text) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.equipped_frame_stage(p_reader uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT least(public.frame_rank(p_reader,c.slug),(u.frame_tuning->>'stage')::integer)
 FROM public.user_cosmetics u JOIN public.cosmetics c ON c.id=u.cosmetic_id
 WHERE auth.uid() IS NOT NULL AND u.user_id=p_reader AND u.equipped AND c.active AND c.kind='frame'
$$;
CREATE OR REPLACE FUNCTION public.valid_frame_tuning(t jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT t IS NULL OR coalesce(jsonb_typeof(t)='object'
  AND t-ARRAY['color','speed','intensity','stage']::text[]='{}'::jsonb
  AND (t->'color'='null'::jsonb OR t->>'color' ~ '^#[a-fA-F0-9]{6}$')
  AND jsonb_typeof(t->'speed')='number' AND (t->>'speed')::numeric BETWEEN 0.5 AND 1.5
  AND jsonb_typeof(t->'intensity')='number' AND (t->>'intensity')::numeric BETWEEN 0 AND 1
  AND (NOT t?'stage' OR (jsonb_typeof(t->'stage')='number' AND t->>'stage' ~ '^[0-5]$')),false)
$$;
-- Validate the full selection, including items already equipped. Never auto-grant.
CREATE FUNCTION public.check_aura_outfit(p_items uuid[],p_tuning jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); sku text;
BEGIN
 IF uid IS NULL OR p_items IS NULL OR cardinality(p_items) NOT BETWEEN 1 AND 8 OR array_ndims(p_items)<>1
    OR NOT public.valid_frame_tuning(p_tuning) THEN RAISE EXCEPTION 'invalid tuning'; END IF;
 IF cardinality(p_items)<>(SELECT count(DISTINCT c.kind) FROM public.user_cosmetics u
  JOIN public.cosmetics c ON c.id=u.cosmetic_id JOIN public.profiles p ON p.id=u.user_id
  WHERE u.user_id=uid AND c.active AND c.id=ANY(p_items) AND p.level>=c.required_level
   AND (c.keep_after_plan OR array_position(ARRAY['free','eternal','eternal_sunshine'],p.plan::text)
    >=array_position(ARRAY['free','eternal','eternal_sunshine'],c.required_plan::text)))
   THEN RAISE EXCEPTION 'unavailable piece'; END IF;
 IF p_tuning IS NOT NULL THEN
   SELECT slug INTO sku FROM public.cosmetics WHERE id=ANY(p_items) AND kind='frame';
   IF sku IS NULL OR (p_tuning?'stage' AND (p_tuning->>'stage')::integer>public.frame_rank(uid,sku))
     THEN RAISE EXCEPTION 'invalid stage'; END IF;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.check_aura_outfit(uuid[],jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.check_aura_outfit(uuid[],jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.tune_equipped_frame(p_frame uuid,p_tuning jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM public.check_aura_outfit(ARRAY[p_frame],p_tuning);
 UPDATE public.user_cosmetics u SET frame_tuning=p_tuning FROM public.cosmetics c WHERE
  u.user_id=auth.uid() AND u.equipped AND u.cosmetic_id=c.id AND c.id=p_frame AND c.kind='frame';
 IF NOT FOUND THEN RAISE EXCEPTION 'frame not equipped'; END IF;
END $$;
CREATE FUNCTION public.apply_aura_outfit(p_expected uuid[],p_items uuid[],p_tuning jsonb)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE frame uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,58));
 IF cardinality(p_items)>0 OR p_tuning IS NOT NULL THEN PERFORM public.check_aura_outfit(p_items,p_tuning); END IF;
 SELECT id INTO frame FROM public.cosmetics WHERE id=ANY(p_items) AND kind='frame';
 PERFORM public.save_cosmetic_outfit(p_expected,p_items);
 IF frame IS NOT NULL THEN PERFORM public.tune_equipped_frame(frame,p_tuning); END IF;
END $$;
REVOKE ALL ON FUNCTION public.apply_aura_outfit(uuid[],uuid[],jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.apply_aura_outfit(uuid[],uuid[],jsonb) TO authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.store_outfit_preset(p_name text,p_items uuid[],p_tuning jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid();
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,60));
 PERFORM public.check_aura_outfit(p_items,p_tuning);
 IF (SELECT count(*) FROM public.outfit_presets WHERE user_id=uid)>=10 THEN RAISE EXCEPTION 'preset limit'; END IF;
 INSERT INTO public.outfit_presets VALUES(uid,btrim(p_name),p_items,p_tuning);
END $$;
CREATE FUNCTION public.edit_aura_preset(p_old text,p_name text,p_copy boolean,p_items uuid[] DEFAULT NULL,p_tuning jsonb DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); saved public.outfit_presets;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,60));
 SELECT * INTO saved FROM public.outfit_presets WHERE user_id=uid AND name=p_old FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'unknown preset'; END IF;
 IF p_copy THEN
   PERFORM public.store_outfit_preset(p_name,saved.items,CASE WHEN saved.tuning IS NULL THEN NULL ELSE
    saved.tuning||jsonb_build_object('speed',least((saved.tuning->>'speed')::numeric,1.5),
      'intensity',least((saved.tuning->>'intensity')::numeric,1)) END);
 ELSIF p_items IS NULL THEN
   UPDATE public.outfit_presets SET name=btrim(p_name) WHERE user_id=uid AND name=p_old;
 ELSE
   PERFORM public.check_aura_outfit(p_items,p_tuning);
   UPDATE public.outfit_presets SET items=p_items,tuning=p_tuning,name=btrim(p_name) WHERE user_id=uid AND name=p_old;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.edit_aura_preset(text,text,boolean,uuid[],jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.edit_aura_preset(text,text,boolean,uuid[],jsonb) TO authenticated;
ALTER FUNCTION public.my_frame_atelier() RENAME TO frame_atelier_base;
CREATE FUNCTION public.my_frame_atelier() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT public.frame_atelier_base() || jsonb_build_object('thresholds',public.aura_milestones(),
 'unlisted',coalesce((SELECT jsonb_agg(w.cosmetic_id) FROM public.frame_wishes w WHERE w.user_id=auth.uid()
 AND NOT EXISTS(SELECT FROM public.cosmetics c WHERE c.id=w.cosmetic_id AND c.active AND c.in_shop)), '[]'::jsonb))
$$;
REVOKE ALL ON FUNCTION public.my_frame_atelier() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.my_frame_atelier() TO authenticated;
--> statement-breakpoint
-- Prices follow existing 0054 and 0059 tiers. Subscription awards are 500/1000 EC.
INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort,required_slots)
VALUES('ascensao-das-auras','Ascensão das Auras','Seis poderes adormecidos. Una uma moldura ao círculo astral para despertar a coroa das constelações.','original','#c5acff','#361a63',true,3,ARRAY['frame','border']);
INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT sku,'ascensao-das-auras',label,details,slot,tier,tint,'drift',
 CASE WHEN slot='frame' THEN (SELECT slug FROM public.frame_categories WHERE slug='fantasia') END,
 price,fx::jsonb,position,1,'free',true,true,'shop','keep',true FROM (VALUES
 ('aura-shadow','Monarca das Sombras','Um dragão de obsidiana acorda entre fendas violetas.','frame','mythic','#b887ff',3600,'{}',711),
 ('aura-ruby','Imperador Carmesim','Rubis racham sob a lua de sangue. Uma serpente rompe o selo.','frame','legendary','#ff335d',2400,'{}',712),
 ('aura-divine','Ascensão Divina','Penas de marfim se abrem sob a auréola de ouro.','frame','mythic','#ffcd77',3400,'{}',713),
 ('aura-void','Devorador de Universos','Uma singularidade captura estrelas em órbitas inclinadas.','frame','mythic','#85d8ff',3600,'{}',714),
 ('aura-phoenix','Fênix Imortal','A ave solar renasce das cinzas em uma espiral de fogo.','frame','legendary','#ff852e',2600,'{}',715),
 ('aura-swords','Soberano das Espadas','Espadas de jade cortam uma chuva de pétalas.','frame','legendary','#71efd0',2500,'{}',716),
 ('aura-circulo','Círculo astral','O selo das seis casas. Combine com qualquer moldura desta coleção.','border','rare','#decaff',550,'{"style":"orbit","speed":0.8,"intensity":0.8,"size":1}',717)
) AS a(sku,label,details,slot,tier,tint,price,fx,position);
NOTIFY pgrst,'reload schema';
-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com os recursos do ateliê.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('fa6d47d7bc735d610f9d3ec7f7d5e8679bd510933b608b34db7a186d7947be04', 1797486801000);

COMMIT;

SELECT '0061_ascensao_auras' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='fa6d47d7bc735d610f9d3ec7f7d5e8679bd510933b608b34db7a186d7947be04' AND created_at=1797486801000) AS registrada,
  to_regprocedure('public.my_frame_atelier()') IS NOT NULL AS editor,
  (SELECT count(*) FROM public.cosmetics WHERE collection_slug='ascensao-das-auras') AS itens;
