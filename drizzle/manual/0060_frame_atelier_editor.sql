-- ETERNAL READING — Ateliê de molduras — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-atelier-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0060_frame_atelier.sql
-- SHA256 da migration original: 72cbea3502fc3e033a4cb0c4cff5a99b575f0d12ce6d511331bb2afd6dc6303a
-- Requer o histórico de 0000 a 0059. Adiciona o ateliê, duas evoluções e uma edição numerada.
-- Não reajusta preços existentes nem altera saldos, inventários ou assinaturas.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0060_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0060.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '72cbea3502fc3e033a4cb0c4cff5a99b575f0d12ce6d511331bb2afd6dc6303a' AND created_at = 1797480532156) THEN
    RAISE EXCEPTION 'A migration 0060 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 60 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 60 migrations, de 0000 a 0059. Nada foi aplicado.';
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
      ('0059_eclipse_ball', 'a06e21686c36aabf60e01149d442848bb06300f638ad7f787e6abadd18e60adf', 1797452742112::bigint)
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0060.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.cosmetics') IS NULL OR to_regclass('public.cosmetic_collections') IS NULL
     OR to_regprocedure('public.save_cosmetic_outfit(uuid[],uuid[])') IS NULL THEN
    RAISE EXCEPTION 'Catálogo ou funções de acesso ausentes. Nada foi aplicado.';
  END IF;
END
$eternal_0060_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- Ateliê Eternal. Preferences are private. Public equipment carries only the
-- selected visual parameters and collectible number, never the reading count.
ALTER TABLE public.cosmetics
  ADD COLUMN edition_size integer CHECK (edition_size IS NULL OR
    (kind='frame' AND availability='limited' AND edition_size>0 AND stock IS NOT NULL
     AND sold >= 0 AND sold + stock = edition_size)),
  ADD COLUMN frame_work_id uuid REFERENCES public.manga(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX frame_work_idx ON public.cosmetics(frame_work_id) WHERE frame_work_id IS NOT NULL;
ALTER TABLE public.user_cosmetics ADD COLUMN edition_no integer CHECK (edition_no>0),
  ADD COLUMN frame_tuning jsonb;
-- A reading receipt can reveal a reader's interests. Only expose it once equipped.
CREATE POLICY manhwa_receipt_visibility ON public.user_cosmetics AS RESTRICTIVE FOR SELECT TO authenticated
  USING (source<>'manhwa' OR equipped OR user_id=(SELECT auth.uid()) OR (SELECT public.has_role(auth.uid(),'admin')));
CREATE UNIQUE INDEX frame_edition_no_idx ON public.user_cosmetics(cosmetic_id,edition_no)
  WHERE edition_no IS NOT NULL;
--> statement-breakpoint
-- opt in only NEW limited frames that have a finite print run.
CREATE FUNCTION public.lock_frame_run() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    IF NEW.kind='frame' AND NEW.in_shop AND NEW.availability='limited' AND NEW.stock>0 AND NEW.sold=0 THEN
      NEW.edition_size := NEW.stock;
    END IF;
  ELSIF OLD.edition_size IS DISTINCT FROM NEW.edition_size OR
        (OLD.edition_size IS NOT NULL AND NEW.sold < OLD.sold) THEN
    RAISE EXCEPTION 'fixed edition';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.lock_frame_run() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER lock_frame_run BEFORE INSERT OR UPDATE ON public.cosmetics
  FOR EACH ROW EXECUTE FUNCTION public.lock_frame_run();
--> statement-breakpoint
-- buy_cosmetic locks the SKU, inserts ownership, then advances sold in the SAME transaction.
-- Re-equipping uses INSERT ON CONFLICT, so retain the original serial on a conflict.
CREATE FUNCTION public.stamp_frame_number() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE issued integer;
BEGIN
  IF NOT EXISTS (SELECT FROM public.cosmetics WHERE id=NEW.cosmetic_id AND edition_size IS NOT NULL)
    THEN RETURN NEW; END IF;
  SELECT sold INTO issued FROM public.cosmetics WHERE id=NEW.cosmetic_id FOR UPDATE;
  SELECT edition_no INTO NEW.edition_no FROM public.user_cosmetics
    WHERE user_id=NEW.user_id AND cosmetic_id=NEW.cosmetic_id;
  IF NEW.edition_no IS NULL THEN
    IF NEW.source IS DISTINCT FROM 'shop' THEN RAISE EXCEPTION 'numbered edition requires shop'; END IF;
    NEW.edition_no := issued+1;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.stamp_frame_number() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER stamp_frame_number BEFORE INSERT ON public.user_cosmetics
  FOR EACH ROW EXECUTE FUNCTION public.stamp_frame_number();
--> statement-breakpoint
CREATE TABLE public.frame_wishes (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  cosmetic_id uuid NOT NULL REFERENCES public.cosmetics(id) ON DELETE CASCADE,
  PRIMARY KEY(user_id,cosmetic_id)
);
CREATE INDEX frame_wishes_cosmetic_idx ON public.frame_wishes(cosmetic_id);
ALTER TABLE public.frame_wishes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.frame_wishes FROM PUBLIC,anon,authenticated;
GRANT SELECT,DELETE,INSERT(cosmetic_id) ON public.frame_wishes TO authenticated;
CREATE POLICY wishes_owner_read ON public.frame_wishes FOR SELECT TO authenticated
  USING (user_id=(SELECT auth.uid()));
CREATE POLICY wishes_owner_delete ON public.frame_wishes FOR DELETE TO authenticated
  USING (user_id=(SELECT auth.uid()));
CREATE POLICY wishes_owner_add ON public.frame_wishes FOR INSERT TO authenticated
  WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS
    (SELECT FROM public.cosmetics WHERE id=cosmetic_id AND active AND (in_shop OR kind='frame')));
--> statement-breakpoint
CREATE TABLE public.outfit_presets (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (name=btrim(name) AND length(name) BETWEEN 1 AND 32),
  items uuid[] NOT NULL CHECK (cardinality(items) BETWEEN 1 AND 8),
  tuning jsonb,
  PRIMARY KEY(user_id,name)
);
ALTER TABLE public.outfit_presets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.outfit_presets FROM PUBLIC,anon,authenticated;
GRANT SELECT,DELETE ON public.outfit_presets TO authenticated;
CREATE POLICY preset_owner_read ON public.outfit_presets FOR SELECT TO authenticated
  USING (user_id=(SELECT auth.uid()));
CREATE POLICY preset_owner_delete ON public.outfit_presets FOR DELETE TO authenticated
  USING (user_id=(SELECT auth.uid()));
--> statement-breakpoint
CREATE FUNCTION public.valid_frame_tuning(t jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
  SELECT t IS NULL OR coalesce(
    jsonb_typeof(t)='object' AND t - ARRAY['color','speed','intensity']::text[]='{}'::jsonb
    AND (t->'color'='null'::jsonb OR t->>'color' ~ '^#[a-fA-F0-9]{6}$')
    AND jsonb_typeof(t->'speed')='number' AND (t->>'speed')::numeric BETWEEN 0.5 AND 2
    AND jsonb_typeof(t->'intensity')='number' AND (t->>'intensity')::numeric BETWEEN 0.25 AND 1.5, false)
$$;
REVOKE ALL ON FUNCTION public.valid_frame_tuning(jsonb) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.store_outfit_preset(p_name text,p_items uuid[],p_tuning jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR p_name IS NULL OR p_items IS NULL OR array_ndims(p_items)<>1
     OR cardinality(p_items) NOT BETWEEN 1 AND 8 OR NOT public.valid_frame_tuning(p_tuning)
    THEN RAISE EXCEPTION 'invalid preset'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,60));
  IF (SELECT count(*) FROM public.outfit_presets WHERE user_id=uid)>=8 THEN RAISE EXCEPTION 'preset limit'; END IF;
  IF cardinality(p_items)<>(SELECT count(DISTINCT c.kind) FROM public.user_cosmetics u
    JOIN public.cosmetics c ON c.id=u.cosmetic_id WHERE u.user_id=uid AND c.active AND c.id=ANY(p_items))
    THEN RAISE EXCEPTION 'unavailable piece'; END IF;
  INSERT INTO public.outfit_presets VALUES(uid,btrim(p_name),p_items,p_tuning);
END $$;
REVOKE ALL ON FUNCTION public.store_outfit_preset(text,uuid[],jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.store_outfit_preset(text,uuid[],jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.tune_equipped_frame(p_frame uuid,p_tuning jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.valid_frame_tuning(p_tuning) THEN RAISE EXCEPTION 'invalid tuning'; END IF;
  UPDATE public.user_cosmetics u SET frame_tuning=p_tuning FROM public.cosmetics c
    WHERE u.user_id=auth.uid() AND u.equipped AND u.cosmetic_id=c.id
    AND c.id=p_frame AND c.active AND c.kind='frame';
  IF NOT FOUND THEN RAISE EXCEPTION 'frame not equipped'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.tune_equipped_frame(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tune_equipped_frame(uuid,jsonb) TO authenticated;
CREATE FUNCTION public.apply_styled_outfit(p_expected uuid[],p_items uuid[],p_frame uuid,p_tuning jsonb)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
  PERFORM public.save_cosmetic_outfit(p_expected,p_items);
  IF NOT coalesce(p_frame=ANY(p_items),false) THEN RAISE EXCEPTION 'wrong frame'; END IF;
  PERFORM public.tune_equipped_frame(p_frame,p_tuning);
END $$;
REVOKE ALL ON FUNCTION public.apply_styled_outfit(uuid[],uuid[],uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.apply_styled_outfit(uuid[],uuid[],uuid,jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.my_frame_atelier() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
  SELECT jsonb_build_object(
    'reads',(SELECT count(*) FROM public.chapter_reads WHERE user_id=auth.uid()),
    'wishes',coalesce((SELECT jsonb_agg(cosmetic_id) FROM public.frame_wishes WHERE user_id=auth.uid()),'[]'),
    'presets',coalesce((SELECT jsonb_agg(jsonb_build_object('name',name,'items',items,'tuning',tuning) ORDER BY name)
      FROM public.outfit_presets WHERE user_id=auth.uid()),'[]'),
    'frames',coalesce((SELECT jsonb_object_agg(cosmetic_id,jsonb_build_object('number',edition_no,'tuning',frame_tuning))
      FROM public.user_cosmetics WHERE user_id=auth.uid() AND (edition_no IS NOT NULL OR frame_tuning IS NOT NULL)),'{}')
  ) WHERE auth.uid() IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.my_frame_atelier() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.my_frame_atelier() TO authenticated;
--> statement-breakpoint
-- Bound the index scan and disclose only the public artwork stage.
CREATE FUNCTION public.equipped_frame_stage(p_reader uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT CASE WHEN n>=1000 THEN 4 WHEN n>=500 THEN 3 WHEN n>=100 THEN 2 WHEN n>=10 THEN 1 ELSE 0 END
    FROM (SELECT count(*) n FROM (SELECT 1 FROM public.chapter_reads WHERE user_id=p_reader LIMIT 1000) r) s
    WHERE auth.uid() IS NOT NULL AND EXISTS (SELECT FROM public.user_cosmetics u JOIN public.cosmetics c
      ON c.id=u.cosmetic_id WHERE u.user_id=p_reader AND u.equipped AND c.active
      AND c.slug IN ('ascensao-dragon','ascensao-phoenix'))
$$;
REVOKE ALL ON FUNCTION public.equipped_frame_stage(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.equipped_frame_stage(uuid) TO authenticated;
--> statement-breakpoint
-- Every active collection declares one slot per DISTINCT category, regardless of variants.
CREATE FUNCTION public.atelier_sets() RETURNS TABLE(slug text,name text,accent text,kinds text[])
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
  SELECT g.slug,g.name,g.accent,array_agg(DISTINCT c.kind ORDER BY c.kind)
    FROM public.cosmetic_collections g JOIN public.cosmetics c ON c.collection_slug=g.slug
    WHERE g.active AND c.active GROUP BY g.slug,g.name,g.accent HAVING count(DISTINCT c.kind)>=2
$$;
REVOKE ALL ON FUNCTION public.atelier_sets() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.atelier_sets() TO authenticated;
--> statement-breakpoint
-- Generate one collectible only when the first qualified reader requests it.
-- The admin may replace its media, but cannot accidentally turn the claim into a shop purchase.
CREATE FUNCTION public.manhwa_frame(p_manga uuid,p_claim boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid:=auth.uid(); work_title text; ready boolean; art public.cosmetics;
  sku text; theme text; motif text; tint text;
  seed bytea:=decode(md5(p_manga::text),'hex');
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT title,lower(concat_ws(' ',title,array_to_string(tags,' '))) INTO work_title,theme
    FROM public.manga WHERE id=p_manga AND type='manhwa' AND published AND deleted_at IS NULL;
  IF NOT FOUND THEN RETURN NULL; END IF;
  -- Keep a bright, work-specific palette even for dark UUID hashes.
  motif:=CASE WHEN theme ~ '(dragão|dragon|murim|espada|guerreir|marci[aá]|dungeon)' THEN 'd'
              WHEN theme ~ '(romance|fênix|phoenix|imperatriz|vilã|princesa|fogo|flame)' THEN 'f'
              WHEN theme ~ '(oceano|água|sereia|carpa|mar |ocean|lago)' THEN 'k'
              ELSE (ARRAY['d','f','k'])[1+get_byte(seed,0)%3] END;
  sku:='obra-'||motif||'-'||replace(p_manga::text,'-','');
  tint:='#'||to_hex(90+get_byte(seed,1)%158)||to_hex(90+get_byte(seed,2)%158)||to_hex(90+get_byte(seed,3)%158);
  SELECT EXISTS(SELECT FROM public.chapter_reads WHERE user_id=uid AND manga_id=p_manga) INTO ready;
  IF p_claim AND NOT ready THEN RAISE EXCEPTION 'read required'; END IF;
  IF p_claim THEN
    INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,required_level,required_plan,
      active,in_shop,availability,after_event,keep_after_plan,frame_work_id,sort)
    VALUES (sku,left(work_title,60),'Moldura exclusiva de leitura · '||left(work_title,150),'frame','epic',tint,'drift',1,'free',
      true,false,'exclusive','keep',true,p_manga,800)
    ON CONFLICT(frame_work_id) WHERE frame_work_id IS NOT NULL DO NOTHING;
  END IF;
  SELECT * INTO art FROM public.cosmetics WHERE frame_work_id=p_manga;
  IF FOUND AND (NOT art.active OR art.kind<>'frame' OR art.in_shop OR art.availability<>'exclusive'
     OR art.required_plan<>'free' OR art.required_level>1 OR art.required_achievement_id IS NOT NULL
     OR NOT public.cosmetic_available(art)) THEN RETURN NULL; END IF;
  IF p_claim THEN
    INSERT INTO public.user_cosmetics(user_id,cosmetic_id,source) VALUES(uid,art.id,'manhwa')
      ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
  END IF;
  RETURN jsonb_build_object('ready',ready,'owned',EXISTS(SELECT FROM public.user_cosmetics WHERE user_id=uid AND cosmetic_id=art.id),
    'slug',coalesce(art.slug,sku),'preview',coalesce(art.preview,tint),'animation',coalesce(art.animation,'drift'),
    'media_url',art.media_url,'media_path',art.media_path,'media_type',art.media_type,'effect',art.effect,'rarity',coalesce(art.rarity,'epic'));
END $$;
REVOKE ALL ON FUNCTION public.manhwa_frame(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.manhwa_frame(uuid,boolean) TO authenticated;
--> statement-breakpoint
INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,required_level,required_plan,
  active,in_shop,coin_price,availability,after_event,keep_after_plan,sort,stock)
VALUES
 ('ascensao-dragon','Dragão da aurora','Do ovo à coroa de jade. Evolui com capítulos únicos lidos.','frame','mythic','#52e6c1','drift',1,'free',true,true,0,'shop','keep',true,701,NULL),
 ('ascensao-phoenix','Fênix do solstício','Das cinzas às asas solares. Evolui com capítulos únicos lidos.','frame','mythic','#ff9860','glow',1,'free',true,true,0,'shop','keep',true,702,NULL),
 ('celeste-carpa','Carpa de porcelana','Uma carpa de prata nada entre safiras. Edição numerada de 500 exemplares.','frame','legendary','#84cfff','shimmer',1,'free',true,true,0,'limited','keep',true,703,500);
NOTIFY pgrst, 'reload schema';
-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com os recursos do ateliê.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('72cbea3502fc3e033a4cb0c4cff5a99b575f0d12ce6d511331bb2afd6dc6303a', 1797480532156);

COMMIT;

SELECT '0060_frame_atelier' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='72cbea3502fc3e033a4cb0c4cff5a99b575f0d12ce6d511331bb2afd6dc6303a' AND created_at=1797480532156) AS registrada,
  to_regprocedure('public.save_cosmetic_outfit(uuid[],uuid[])') IS NOT NULL AS editor,
  (SELECT count(*) FROM public.cosmetics WHERE slug IN ('ascensao-dragon','ascensao-phoenix','celeste-carpa')) AS itens;
