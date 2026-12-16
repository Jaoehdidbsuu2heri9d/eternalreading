-- ETERNAL READING — Baús de eventos — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-event-chests-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0057_event_chests.sql
-- SHA256 da migration original: 90c68c93bcab1f8d7cd5a9db11dc7fb8b9329151ab580ec8c5cdce2ace8e76e8
-- Requer o histórico de 0000 a 0056. Adiciona os 13 baús temáticos e suas recompensas.
-- Não reajusta preços existentes nem altera saldos, inventários ou assinaturas.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0057_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0057.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '90c68c93bcab1f8d7cd5a9db11dc7fb8b9329151ab580ec8c5cdce2ace8e76e8' AND created_at = 1797391199000) THEN
    RAISE EXCEPTION 'A migration 0057 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 57 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 57 migrations, de 0000 a 0056. Nada foi aplicado.';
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
      ('0056_season_pass', 'c996f86c373e15d4d9b0b2b21702272ef16d55ece9d9e9bf60a73cd8a059bb31', 1797388840000::bigint)
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0057.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.chapter_reads') IS NULL OR to_regclass('public.site_event_themes') IS NULL
     OR to_regprocedure('public.open_loot_crate(uuid)') IS NULL THEN
    RAISE EXCEPTION 'Catálogo ou funções de acesso ausentes. Nada foi aplicado.';
  END IF;
END
$eternal_0057_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- Event bonuses share the existing private inventory and open_loot_crate RPC.
-- They cannot enter the random reading pool or be sold, even via the admin RPC.
ALTER TABLE public.loot_crate_types
  ADD COLUMN event_kind text UNIQUE,
  ADD CONSTRAINT loot_event_only CHECK (event_kind IS NULL OR
    (drop_weight = 0 AND NOT in_shop AND coin_price IS NULL));
--> statement-breakpoint
-- Preserve the 0043 rules for ordinary grants. Event identifiers are receipts:
-- archiving/deleting a theme must never remove previously earned inventory.
ALTER TABLE public.user_loot_crates
  ADD COLUMN source_event_id uuid,
  ADD COLUMN event_step smallint,
  DROP CONSTRAINT user_loot_crates_source_check,
  DROP CONSTRAINT user_loot_crates_check,
  ADD CONSTRAINT user_loot_crates_source_check CHECK (
    (source = 'event' AND source_event_id IS NOT NULL AND event_step IS NOT NULL
      AND event_step IN (1,5,10) AND source_chapter_id IS NULL AND purchase_request_id IS NULL)
    OR (source_event_id IS NULL AND event_step IS NULL AND (
      (source = 'reading' AND purchase_request_id IS NULL)
      OR (source = 'shop' AND source_chapter_id IS NULL AND purchase_request_id IS NOT NULL)
      OR (source = 'admin' AND source_chapter_id IS NULL AND purchase_request_id IS NULL)
    ))
  );
--> statement-breakpoint
CREATE UNIQUE INDEX user_loot_event_milestone ON public.user_loot_crates(user_id, source_event_id, event_step)
  WHERE source_event_id IS NOT NULL;
--> statement-breakpoint
CREATE SCHEMA event_loot;
--> statement-breakpoint
REVOKE ALL ON SCHEMA event_loot FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT USAGE ON SCHEMA event_loot TO authenticated;
--> statement-breakpoint
CREATE TABLE event_loot.progress (
  event_id uuid REFERENCES public.site_event_themes(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  chapters smallint NOT NULL CHECK (chapters BETWEEN 1 AND 10),
  last_chapter uuid NOT NULL,
  PRIMARY KEY (user_id, event_id)
);
--> statement-breakpoint
CREATE INDEX event_loot_progress_event_idx ON event_loot.progress(event_id);
--> statement-breakpoint
ALTER TABLE event_loot.progress ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON event_loot.progress FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- Three original cosmetics per theme. Actual odds and duplicate compensation
-- remain driven by the existing live reward weights and loot settings.
WITH themes(rank, kind, slug, title, banner, border_name, frame, dark, jewel, light, aura) AS (VALUES
  (1,'christmas','natal','Baú da Noite Feliz','Céu de Dezembro','Geada Festiva','Coroa de Noel','#102959','#70e8ff','#ffdf92','ice'),
  (2,'halloween','halloween','Baú da Meia-Noite','Lua das Bruxas','Fogo-Fátuo','Máscara da Abóbora','#30113c','#ff8134','#ffcd85','fire'),
  (3,'easter','pascoa','Baú do Jardim Secreto','Manhã de Páscoa','Doce Encanto','Orelhas de Veludo','#513575','#f7acd9','#ccfff2','magic'),
  (4,'new_year','ano-novo','Baú da Virada','Céu da Virada','Faísca Dourada','Diadema das Doze','#151b48','#ffcb57','#fff2cc','lightning'),
  (5,'valentines','namorados','Baú dos Enamorados','Cartas ao Luar','Elo Carmim','Rosas de Afrodite','#620c37','#ff5885','#ffccd3','aura'),
  (6,'eternal_birthday','eternal','Baú de Aniversário','Noite da Fundação','Chama Eterna','Coroa dos Pioneiros','#341578','#b68bff','#ffeeba','galaxy'),
  (7,'carnival','carnaval','Baú do Carnaval','Desfile de Luzes','Brilho do Bloco','Máscara de Ouro','#351755','#12e7ca','#ffe474','neon'),
  (8,'sakura','sakura-spring','Baú das Cerejeiras','Jardim de Abril','Brisa de Sakura','Flor de Kyoto','#4a1c4e','#ff98cd','#fff0f7','orbit'),
  (9,'summer','verao','Baú da Maré Azul','Enseada Solar','Onda de Cristal','Concha do Sol','#023e61','#3ce3f1','#fff69d','aura'),
  (10,'autumn','outono','Baú da Colheita','Vale das Folhas','Vento de Cobre','Coroa de Carvalho','#4c1829','#f19245','#ffe1a3','fire'),
  (11,'winter_festival','gelo','Baú do Solstício','Montanhas de Gelo','Vento Glacial','Cristais do Norte','#142d63','#7fbcff','#e7ffff','ice'),
  (12,'black_friday','sombra','Baú de Obsidiana','Horizonte Negro','Pulso de Ônix','Coroa da Sombra','#160c29','#b985ff','#ffd978','dark'),
  (13,'custom','runas','Baú do Festival','Portal da Festa','Pulso do Festival','Selo do Festival','#291750','#9183ff','#a6f3ff','magic')
), crates AS (
  INSERT INTO public.loot_crate_types(slug,name,description,rarity,active,sort_order,event_kind)
  SELECT 'evento-' || t.slug, t.title, 'Edição de evento. Abra quando quiser para descobrir seu prêmio.',
         'legendary', true, 100+t.rank, t.kind
  FROM themes t RETURNING id,event_kind
), catalog AS (
  SELECT t.kind AS event_kind, 'reliquia-' || t.slug || '-' || p.slot AS slug, p.*,
         800 + 3*t.rank + p.pos AS sort
  FROM themes t CROSS JOIN LATERAL (VALUES
    (1,'banner',t.banner,'epic','shimmer',50,
      'radial-gradient(circle at 72% 40%,'||t.light||' 5%,transparent 6%),radial-gradient(ellipse at 72% 46%,'||t.jewel||',transparent 49%),linear-gradient(164deg,'||t.dark||' 44%,'||t.jewel||' 65%,'||t.dark||' 66%)', '{}'::jsonb),
    (2,'border',t.border_name,'legendary','pulse',30,
      'linear-gradient(130deg,'||t.dark||','||t.jewel||','||t.light||')', jsonb_build_object('style',t.aura,'intensity',0.95)),
    (3,'frame',t.frame,'mythic','glow',20,
      'linear-gradient(145deg,'||t.dark||','||t.light||','||t.jewel||')', jsonb_build_object('style','orbit','speed',0.8))
  ) AS p(pos,slot,name,rarity,animation,weight,preview,effect)
), items AS (
  INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,effect,availability,
    active,in_shop,required_plan,required_level,keep_after_plan,after_event,sort,frame_category)
  SELECT c.slug,c.name,'Relíquia permanente de baú de evento.',c.slot,c.rarity,c.preview,c.animation,c.effect,
    'event',true,false,'free',1,true,'keep',c.sort,CASE WHEN c.slot='frame' THEN 'eventos' END
  FROM catalog c RETURNING id,slug
)
INSERT INTO public.loot_crate_rewards(crate_type_id,reward_type,cosmetic_id,weight)
SELECT b.id,'cosmetic',i.id,c.weight FROM catalog c JOIN crates b USING (event_kind) JOIN items i USING (slug);
--> statement-breakpoint
-- Select the visible campaign first. A paused or empty crate must not cause
-- a lower-priority campaign to grant rewards in the background.
CREATE FUNCTION event_loot.campaign()
RETURNS TABLE(event_id uuid, crate_id uuid, ends_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT e.id, t.id, e.ends_at FROM (
    SELECT id,event_type,ends_at FROM public.site_event_themes
    WHERE status IN ('active','scheduled')
      AND (starts_at IS NULL OR starts_at <= statement_timestamp())
      AND (ends_at IS NULL OR ends_at > statement_timestamp())
    ORDER BY priority DESC, id LIMIT 1
  ) e
  JOIN public.loot_crate_types t ON t.event_kind=e.event_type AND t.active
  WHERE EXISTS (SELECT 1 FROM public.loot_settings cfg WHERE cfg.id=1 AND cfg.enabled)
    AND EXISTS (
      SELECT 1 FROM public.loot_crate_rewards r
      LEFT JOIN public.cosmetics c ON c.id=r.cosmetic_id
      WHERE r.crate_type_id=t.id AND r.active AND (r.reward_type='coins' OR c.active)
    );
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION event_loot.campaign() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- Only a new validated (user_id,chapter_id) reaches this trigger. Atomic UPSERT
-- serializes simultaneous completions, and a replay cannot create another receipt.
CREATE FUNCTION event_loot.on_first_read() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE campaign record; milestone smallint;
BEGIN
  IF NEW.user_id IS DISTINCT FROM auth.uid() THEN RETURN NEW; END IF;
  SELECT * INTO campaign FROM event_loot.campaign();
  IF NOT FOUND THEN RETURN NEW; END IF;

  INSERT INTO event_loot.progress AS p(user_id,event_id,chapters,last_chapter)
    VALUES (NEW.user_id,campaign.event_id,1,NEW.chapter_id)
    ON CONFLICT (user_id,event_id) DO UPDATE
      SET chapters=p.chapters+1, last_chapter=EXCLUDED.last_chapter
      WHERE p.chapters < 10
    RETURNING chapters INTO milestone;
  IF milestone IN (1,5,10) THEN
    INSERT INTO public.user_loot_crates(user_id,crate_type_id,source,source_event_id,event_step)
      VALUES (NEW.user_id,campaign.crate_id,'event',campaign.event_id,milestone)
      ON CONFLICT (user_id, source_event_id, event_step) WHERE source_event_id IS NOT NULL DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION event_loot.on_first_read() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TRIGGER event_chest_first_read AFTER INSERT ON public.chapter_reads
  FOR EACH ROW EXECUTE FUNCTION event_loot.on_first_read();
--> statement-breakpoint
CREATE FUNCTION event_loot.snapshot() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  RETURN (
    SELECT jsonb_build_object('eventId',c.event_id,'crateId',c.crate_id,'endsAt',c.ends_at,
      'chapters',coalesce(p.chapters,0),'lastChapter',p.last_chapter,'steps',ARRAY[1,5,10])
    FROM event_loot.campaign() c
    LEFT JOIN event_loot.progress p ON p.event_id=c.event_id AND p.user_id=uid
  );
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION event_loot.snapshot() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION event_loot.snapshot() TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.get_event_chest() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT event_loot.snapshot();
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.get_event_chest() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.get_event_chest() TO authenticated;
-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com as tabelas e funções acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('90c68c93bcab1f8d7cd5a9db11dc7fb8b9329151ab580ec8c5cdce2ace8e76e8', 1797391199000);

COMMIT;

SELECT '0057_event_chests' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='90c68c93bcab1f8d7cd5a9db11dc7fb8b9329151ab580ec8c5cdce2ace8e76e8' AND created_at=1797391199000) AS registrada,
  to_regprocedure('public.get_event_chest()') IS NOT NULL AS progresso,
  (SELECT count(*) FROM public.loot_crate_types WHERE event_kind IS NOT NULL) AS baus_de_evento;
