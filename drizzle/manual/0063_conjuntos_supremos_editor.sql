-- ETERNAL READING — Conjuntos supremos — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0063_conjuntos_supremos.sql
-- SHA256 da migration original: eb6fa090f4a342299b5d1790dfea2d8ead1ab7af7ef44b863f6b33a846415d56
-- Requer o histórico de 0000 a 0062. Adiciona três conjuntos de cinco peças por 6.000 EC cada.
-- Não reajusta preços existentes nem altera saldos, inventários ou assinaturas.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0063_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0063.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = 'eb6fa090f4a342299b5d1790dfea2d8ead1ab7af7ef44b863f6b33a846415d56' AND created_at = 1797486803000) THEN
    RAISE EXCEPTION 'A migration 0063 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 63 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 63 migrations, de 0000 a 0062. Nada foi aplicado.';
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
      ('0062_reliquias_do_crepusculo', 'c7418f5cd8f993e33d171fa2424e79f4e510f3a8a12580442cce940488609fd0', 1797486802000::bigint)
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0063.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.cosmetics') IS NULL OR to_regclass('public.cosmetic_collections') IS NULL
     OR to_regprocedure('public.my_frame_atelier()') IS NULL THEN
    RAISE EXCEPTION 'Catálogo ou funções de acesso ausentes. Nada foi aplicado.';
  END IF;
END
$eternal_0063_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- Each title is the only priced item in its set. The other four slots are exclusive.
INSERT INTO public.cosmetic_collections
 (slug,name,description,category,accent,secondary,active,sort,required_slots)
SELECT 'supreme-'||house,label,story,'original',ink,shade,true,pos,
 ARRAY['title','frame','border','banner','effect']::text[]
FROM (VALUES
 ('sol','Regente Solar','Ouro, louros e o fogo do amanhecer. A coroa do sol se abre sobre o retrato.','#ffcc69','#732c11',5),
 ('lua','Oráculo Lunar','Prata e safiras sob um céu de marés. Luas de cristal orbitam o retrato.','#83eeff','#204284',6),
 ('nox','Soberano do Abismo','Asas de obsidiana, espinhos e rubis. A fenda do abismo se abre em dois véus.','#ff6597','#501038',7)
) AS sets(house,label,story,ink,shade,pos);
--> statement-breakpoint
INSERT INTO public.cosmetics
 (slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT g.slug||'-'||piece,g.slug,
 CASE piece WHEN 'title' THEN g.name WHEN 'frame' THEN crown WHEN 'border' THEN rim
  WHEN 'banner' THEN scenery ELSE aura END,
 CASE piece
 WHEN 'title' THEN 'Conjunto supremo com cinco peças. O título ilumina o ranking, a borda anima seus comentários e a moldura revela a abertura do perfil.'
 WHEN 'frame' THEN 'Moldura e abertura animada de '||g.name||'.'
 WHEN 'border' THEN 'Borda de avatar e brilho nos comentários de '||g.name||'.'
 WHEN 'banner' THEN 'Banner panorâmico de '||g.name||'.'
 ELSE 'Efeito contínuo de perfil de '||g.name||'.' END,
 piece,'mythic',CASE piece WHEN 'banner' THEN sky WHEN 'effect' THEN mist ELSE g.accent END,
 CASE piece WHEN 'title' THEN 'shimmer' WHEN 'border' THEN 'glow' ELSE 'drift' END,
 CASE WHEN piece='frame' THEN (SELECT slug FROM public.frame_categories WHERE slug='fantasia') END,
 CASE WHEN piece='title' THEN 6000 END,
 CASE WHEN piece IN ('border','effect') THEN jsonb_build_object(
 'style',CASE WHEN piece='border' THEN edge ELSE scene END,'speed',0.9,'intensity',0.88,'size',1)
 ELSE '{}'::jsonb END,740+(g.sort-5)*5+ord,1,'free',true,piece='title',
 CASE WHEN piece='title' THEN 'shop' ELSE 'exclusive' END,'keep',true
FROM (VALUES
 ('sol','Diadema de Hélio','Pira real','Palácio da alvorada','Chuva de brasas','fire','embers',
 'radial-gradient(ellipse at 71% 110%,#fff5ad 0%,#ffb846 22%,#b3421e 41%,#41132d 68%,#130e28 94%)','linear-gradient(120deg,#d24916,#ffcc69,#fff7c6)'),
 ('lua','Crescente de safira','Maré de prata','Lago das luas','Constelação polar','ice','starfall',
 'radial-gradient(circle at 74% 32%,#f2ffff 0%,#a0faff 7%,#437aca 7.5%,#1a356b 24%,#0b1439 51%,#22174c 95%)','linear-gradient(130deg,#495ed2,#83eeff,#ecfaff)'),
 ('nox','Asas da ruína','Fendas de rubi','Catedral do vazio','Eclipse de sangue','lightning','eclipse',
 'radial-gradient(circle at 65% 70%,#130a20 0%,#240727 20%,#ff6690 21%,#920641 24%,#490d42 36%,#11091f 80%)','linear-gradient(120deg,#5a175b,#ff4583,#ffabb8)')
) AS themes(house,crown,rim,scenery,aura,edge,scene,sky,mist)
JOIN public.cosmetic_collections g ON g.slug='supreme-'||house
CROSS JOIN unnest(ARRAY['title','frame','border','banner','effect']) WITH ORDINALITY AS slots(piece,ord);
--> statement-breakpoint
-- buy_cosmetic_quoted locks the title, validates the price, debits once and emits
-- the purchase event in the same transaction. A missing piece rolls all of it back.
CREATE FUNCTION public.deliver_supreme_set() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE pack text; part uuid; total integer := 0;
BEGIN
 SELECT c.collection_slug INTO pack FROM public.cosmetics c
 WHERE c.id=NEW.cosmetic_id AND c.kind='title' AND c.slug=c.collection_slug||'-title'
   AND c.collection_slug IN ('supreme-sol','supreme-lua','supreme-nox');
 IF NOT FOUND THEN RETURN NEW; END IF;
 IF NOT EXISTS (SELECT FROM public.cosmetic_collections WHERE slug=pack AND active FOR SHARE)
 THEN RAISE EXCEPTION 'unavailable set'; END IF;
 FOR part IN SELECT c.id FROM public.cosmetics c
   WHERE c.collection_slug=pack AND c.kind IN ('frame','border','banner','effect')
    AND c.slug=pack||'-'||c.kind AND c.active AND NOT c.in_shop AND c.coin_price IS NULL
    AND c.availability='exclusive' AND c.stock IS NULL AND c.required_level=1
    AND c.required_plan='free' AND c.required_achievement_id IS NULL
   ORDER BY c.id FOR SHARE
 LOOP
   INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
    VALUES(NEW.user_id,part,false,'shop') ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
   total:=total+1;
 END LOOP;
 IF total<>4 THEN RAISE EXCEPTION 'unavailable set'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.deliver_supreme_set() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER deliver_supreme_set AFTER INSERT ON public.cosmetic_events
 FOR EACH ROW WHEN (NEW.action='purchase') EXECUTE FUNCTION public.deliver_supreme_set();
-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com os recursos do ateliê.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('eb6fa090f4a342299b5d1790dfea2d8ead1ab7af7ef44b863f6b33a846415d56', 1797486803000);

COMMIT;

SELECT '0063_conjuntos_supremos' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='eb6fa090f4a342299b5d1790dfea2d8ead1ab7af7ef44b863f6b33a846415d56' AND created_at=1797486803000) AS registrada,
  to_regprocedure('public.my_frame_atelier()') IS NOT NULL AS editor,
  (SELECT count(*) FROM public.cosmetics WHERE collection_slug IN ('supreme-sol','supreme-lua','supreme-nox')) AS itens;
