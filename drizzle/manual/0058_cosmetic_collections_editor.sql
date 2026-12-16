-- ETERNAL READING — Coleções de cosméticos — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-collections-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0058_cosmetic_collections.sql
-- SHA256 da migration original: 56f8aa2a4321815919826aad12e6933db49076609480f5467d988bbb2b547515
-- Requer o histórico de 0000 a 0057. Adiciona coleções e o editor de visuais.
-- Não reajusta preços existentes nem altera saldos, inventários ou assinaturas.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0058_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0058.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '56f8aa2a4321815919826aad12e6933db49076609480f5467d988bbb2b547515' AND created_at = 1797430469515) THEN
    RAISE EXCEPTION 'A migration 0058 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 58 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 58 migrations, de 0000 a 0057. Nada foi aplicado.';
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
      ('0057_event_chests', '90c68c93bcab1f8d7cd5a9db11dc7fb8b9329151ab580ec8c5cdce2ace8e76e8', 1797391199000::bigint)
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0058.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.cosmetics') IS NULL OR to_regclass('public.user_cosmetics') IS NULL
     OR to_regprocedure('public.buy_cosmetic_quoted(uuid,integer)') IS NULL THEN
    RAISE EXCEPTION 'Catálogo ou funções de acesso ausentes. Nada foi aplicado.';
  END IF;
END
$eternal_0058_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- Collections are an editorial grouping. Availability and ownership stay on each item.
CREATE TABLE public.cosmetic_collections (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 60),
  description text NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 220),
  category text NOT NULL CHECK (category IN ('original','anime','manhwa','manga','game','character')),
  accent text NOT NULL CHECK (accent ~ '^#[a-fA-F0-9]{6}$'),
  secondary text NOT NULL CHECK (secondary ~ '^#[a-fA-F0-9]{6}$'),
  active boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 0 CHECK (sort BETWEEN 0 AND 100000)
);
--> statement-breakpoint
ALTER TABLE public.cosmetic_collections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cosmetic_collections FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE (name,description,category,accent,secondary,active,sort)
  ON public.cosmetic_collections TO authenticated;
GRANT ALL ON public.cosmetic_collections TO service_role;
CREATE POLICY collections_read ON public.cosmetic_collections FOR SELECT TO authenticated
  USING (active OR (SELECT public.has_role(auth.uid(),'admin')));
CREATE POLICY collections_create ON public.cosmetic_collections FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role(auth.uid(),'admin')));
CREATE POLICY collections_edit ON public.cosmetic_collections FOR UPDATE TO authenticated
  USING ((SELECT public.has_role(auth.uid(),'admin')))
  WITH CHECK ((SELECT public.has_role(auth.uid(),'admin')));
--> statement-breakpoint
ALTER TABLE public.cosmetics ADD COLUMN collection_slug text
  REFERENCES public.cosmetic_collections(slug) ON DELETE SET NULL;
CREATE INDEX cosmetics_collection_sort_idx ON public.cosmetics(collection_slug, sort)
  WHERE collection_slug IS NOT NULL;
-- The existing cosmetics admin RLS policies still govern every catalog edit.
GRANT INSERT, UPDATE ON public.cosmetics TO authenticated;
--> statement-breakpoint
-- Serialize editor saves per reader. Reject stale outfits and duplicate slots.
-- Existing RPCs enforce ownership, level, achievement, dates and membership.
CREATE FUNCTION public.save_cosmetic_outfit(p_expected uuid[], p_items uuid[])
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  reader uuid := auth.uid();
  current_ids uuid[];
  item uuid;
  banner_path text;
BEGIN
  IF reader IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF p_expected IS NULL OR p_items IS NULL OR cardinality(p_expected) > 64 OR cardinality(p_items) > 8
     OR array_ndims(p_items) > 1 OR array_ndims(p_expected) > 1 THEN
    RAISE EXCEPTION 'invalid outfit';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(reader::text, 58));
  SELECT coalesce(array_agg(c.id ORDER BY c.id),'{}'::uuid[]) INTO current_ids
    FROM public.user_cosmetics u JOIN public.cosmetics c ON c.id = u.cosmetic_id
    WHERE u.user_id = reader AND u.equipped AND c.active;
  IF current_ids IS DISTINCT FROM ARRAY(SELECT id FROM unnest(p_expected) AS ids(id) ORDER BY id) THEN
    RAISE EXCEPTION 'outfit changed';
  END IF;
  IF cardinality(p_items) <> (SELECT count(DISTINCT c.kind) FROM public.cosmetics c
                              WHERE c.id = ANY(p_items) AND c.active) THEN
    RAISE EXCEPTION 'invalid outfit';
  END IF;
  FOREACH item IN ARRAY current_ids LOOP
    IF NOT (item = ANY(p_items)) THEN PERFORM public.unequip_cosmetic(item); END IF;
  END LOOP;
  FOREACH item IN ARRAY p_items LOOP
    IF NOT (item = ANY(current_ids)) THEN
      PERFORM public.equip_cosmetic(item);
      IF EXISTS (SELECT FROM public.cosmetics WHERE id = item AND kind = 'banner') THEN
        SELECT gif_banner_path INTO banner_path FROM public.profiles
          WHERE id = reader AND gif_banner_equipped AND plan <> 'free';
        IF banner_path IS NOT NULL THEN PERFORM public.set_gif_banner(banner_path, false); END IF;
      END IF;
    END IF;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.save_cosmetic_outfit(uuid[],uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_cosmetic_outfit(uuid[],uuid[]) TO authenticated;
--> statement-breakpoint
INSERT INTO public.cosmetic_collections (slug,name,description,category,accent,secondary,active,sort)
VALUES
 ('mare-lunar','Maré Lunar','Uma carpa de prata cruza o céu. A cada mergulho, as ondas deixam um rastro de estrelas.','original','#83eeff','#20397d',true,10),
 ('santuario-rubro','Santuário Rubro','Atravesse o portal ao entardecer, entre lanternas de papel, folhas de bordo e brasas douradas.','original','#ffc487','#8e1e33',true,20);
--> statement-breakpoint
-- New SKUs only. The free crests use the same fixed-price claim, with no wallet debit.
INSERT INTO public.cosmetics
  (slug,collection_slug,name,description,kind,rarity,preview,animation,media_url,frame_category,
   coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT sku,collection,name,description,kind,rarity,preview,animation,
       CASE WHEN asset IS NOT NULL THEN '/collections/' || asset END,
       CASE WHEN kind = 'frame' THEN (SELECT slug FROM public.frame_categories WHERE slug = category) END,
       price,coalesce(fx::jsonb,'{}'::jsonb),position,1,'free',true,true,'shop','keep',true
FROM (VALUES
 ('lunar-carpa','mare-lunar','Carpa celeste','Escamas de turquesa, barbatanas de luz e correntes de espuma ao redor da foto.','frame','legendary','#51d6ff','glow','koi.png','fantasia',1650,null,601),
 ('lunar-espelho','mare-lunar','Espelho da lua','Um arco de prata com pérolas e um crescente lapidado.','frame','rare','#acebff','none','lua.png','classica',450,null,602),
 ('lunar-mar','mare-lunar','Além da maré','A guardiã das águas desliza diante da lua cheia.','banner','epic','#142949','drift','mare.jpg',null,950,null,603),
 ('lunar-ilhas','mare-lunar','Ilhas de cristal','Picos de jade e névoa no horizonte de um mar tranquilo.','banner','rare','#153154','none','ilhas.jpg',null,550,null,604),
 ('lunar-chuva','mare-lunar','Cardume de estrelas','Constelações e rastros de luz azul percorrem as margens do perfil.','effect','epic','linear-gradient(120deg,#157fcb,#63eaff,#f3fdff)','drift',null,null,1600,'{"style":"starfall","speed":0.65,"intensity":0.95,"size":1.1}',605),
 ('lunar-bolhas','mare-lunar','Correnteza','Partículas de luz fria orbitam a sua foto.','border','rare','#62dbff','glow',null,null,550,'{"style":"orbit","speed":0.8,"intensity":1,"size":1}',606),
 ('lunar-ceu','mare-lunar','Profundezas','Reflexos de água sobre um fundo de azul profundo.','background','epic','radial-gradient(ellipse at 80% 0%,#164a63,#10182f 42%,#060e1c 85%)','drift',null,null,950,null,607),
 ('lunar-perola','mare-lunar','Pérola lunar','Um crescente prateado abraça uma pérola de luz.','badge','uncommon','#80e5ff','none','perola.svg',null,0,null,608),
 ('rubro-bordo','santuario-rubro','Coroa de bordo','Folhas escarlates, ouro e lanternas acesas em torno do avatar.','frame','legendary','#ff9845','glow','bordo.png','elemental',1650,null,611),
 ('rubro-selo','santuario-rubro','Lacre imperial','Aro de ouro martelado com um cristal de fogo.','frame','rare','#ffc586','none','ouro.png','classica',450,null,612),
 ('rubro-portao','santuario-rubro','Portal do ocaso','O caminho das lanternas sob o último sol do outono.','banner','epic','#621c2b','drift','portal.jpg',null,950,null,613),
 ('rubro-picos','santuario-rubro','Montes de cinábrio','O sol vermelho se põe atrás de silhuetas de montanhas.','banner','rare','#531426','none','montes.jpg',null,550,null,614),
 ('rubro-nevoa','santuario-rubro','Fogo dos guardiões','Faíscas escarlates sobem pelas bordas do perfil.','effect','legendary','linear-gradient(120deg,#d03741,#ff983f,#ffed97)','drift',null,null,1900,'{"style":"embers","speed":1.2,"intensity":1,"size":1.1}',615),
 ('rubro-chama','santuario-rubro','Chama votiva','Uma aura de chamas douradas envolve sua foto.','border','epic','#ff833d','glow',null,null,1250,'{"style":"fire","speed":0.85,"intensity":1,"size":1}',616),
 ('rubro-noite','santuario-rubro','Depois do crepúsculo','Vermelho profundo e luz âmbar atrás do perfil.','background','epic','radial-gradient(ellipse at 16% 0%,#612435,#25131e 42%,#110d17 85%)','drift',null,null,950,null,617),
 ('rubro-lanterna','santuario-rubro','Luz peregrina','Uma pequena lanterna de papel vermelho com detalhes em ouro.','badge','uncommon','#ffaf68','none','lanterna.svg',null,0,null,618)
) AS art(sku,collection,name,description,kind,rarity,preview,animation,asset,category,price,fx,position);
-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com as tabelas e funções acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('56f8aa2a4321815919826aad12e6933db49076609480f5467d988bbb2b547515', 1797430469515);

COMMIT;

SELECT '0058_cosmetic_collections' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='56f8aa2a4321815919826aad12e6933db49076609480f5467d988bbb2b547515' AND created_at=1797430469515) AS registrada,
  to_regprocedure('public.save_cosmetic_outfit(uuid[],uuid[])') IS NOT NULL AS editor,
  (SELECT count(*) FROM public.cosmetics WHERE collection_slug IS NOT NULL) AS itens;
