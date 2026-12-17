-- ETERNAL READING — Amizades, casais, mensagens e leitura em dupla
-- Execute inteiro uma vez, após 0065, sem outro migrador em execução.
-- Preserva seguidores, guildas e progresso de leitura.
-- Fonte: drizzle/migrations/0066_amigos.sql
-- SHA256: 83c05e080dd0313a7f383bd456ab645888e290b469651ecfee41444e1bd4ed45
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
DO $check$
DECLARE expected record;
BEGIN
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '83c05e080dd0313a7f383bd456ab645888e290b469651ecfee41444e1bd4ed45') THEN
    RAISE EXCEPTION '0066 já registrada. Não execute de novo.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 66 THEN
    RAISE EXCEPTION 'É necessário o histórico de 0000 a 0065. Nada aplicado.';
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
      ('0064_pix_apoio', '7839493645aa8e3e27b414fc030938ba47e80df82e579e9829a99322a30ad3d5', 1797486804000::bigint),
      ('0065_guildas', '159b48944bc318d26fbd9e22fb414bf59c19f9bcad468abc6d28c2a699e7650b', 1797486805000::bigint)
  ) AS entries(tag,hash,created_at) LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. Nada aplicado.', expected.tag;
    END IF;
  END LOOP;
END
$check$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
-- Friendship is independent of public follows. Each unordered pair has one row.
CREATE TABLE public.peer_links (
 a uuid REFERENCES auth.users(id) ON DELETE CASCADE,
 b uuid REFERENCES auth.users(id) ON DELETE CASCADE,
 PRIMARY KEY(a,b), CHECK(a<b),
 requested uuid, thread uuid UNIQUE, friends_since timestamptz,
 block_a boolean NOT NULL DEFAULT false, block_b boolean NOT NULL DEFAULT false,
 proposal uuid, together_since timestamptz,
 show_a boolean NOT NULL DEFAULT false, show_b boolean NOT NULL DEFAULT false,
 room uuid UNIQUE, host uuid, chapter uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
 expires timestamptz, accepted boolean NOT NULL DEFAULT false,
 page_a integer, page_b integer, ping_a timestamptz, ping_b timestamptz,
 changed timestamptz NOT NULL DEFAULT now(),
 CHECK(requested IN (a,b)), CHECK(proposal IN (a,b)), CHECK(host IN (a,b)),
 CHECK(thread IS NULL OR (requested IS NULL AND NOT block_a AND NOT block_b)),
 CHECK(thread IS NOT NULL OR (proposal IS NULL AND together_since IS NULL AND room IS NULL))
);
CREATE INDEX peer_links_b ON public.peer_links(b);
CREATE TABLE public.peer_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), thread uuid NOT NULL,
 seq bigint GENERATED ALWAYS AS IDENTITY,
 sender uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 recipient uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 body text NOT NULL CHECK(length(body) BETWEEN 1 AND 1500),
 sent_at timestamptz NOT NULL DEFAULT clock_timestamp(), seen boolean NOT NULL DEFAULT false
);
CREATE INDEX peer_timeline ON public.peer_messages(thread,seq DESC);
CREATE INDEX peer_unread ON public.peer_messages(thread,recipient) WHERE NOT seen;
CREATE TABLE public.peer_reports (
 id uuid PRIMARY KEY, reporter uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 sender uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE, body text NOT NULL,
 reported_at timestamptz NOT NULL DEFAULT now(), reviewed_by uuid, reviewed_at timestamptz
);
CREATE TABLE public.peer_limits (
 person uuid REFERENCES auth.users ON DELETE CASCADE, kind text,
 started timestamptz NOT NULL, uses int NOT NULL, PRIMARY KEY(person,kind)
);
ALTER TABLE public.peer_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.peer_links,public.peer_messages,public.peer_reports,public.peer_limits FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.peer_action(p_peer uuid,p_kind text,p_data jsonb DEFAULT '{}')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 me uuid:=auth.uid(); lo uuid:=least(me,p_peer); hi uuid:=greatest(me,p_peer);
 pair public.peer_links%ROWTYPE; content text:=btrim(coalesce(p_data->>'body',''));
 alert text; result uuid; other uuid; budget int; last_edit timestamptz;
BEGIN
 IF me IS NULL OR p_peer IS NULL OR p_peer=me OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=p_peer)
 THEN RAISE EXCEPTION 'Leitor indisponível.'; END IF;
 -- Deterministic ordering serializes simultaneous proposals even across different pairs.
 PERFORM pg_advisory_xact_lock(hashtextextended(lo::text,66));
 PERFORM pg_advisory_xact_lock(hashtextextended(hi::text,66));
 IF p_kind IN ('request','propose','send','invite') THEN
   IF EXISTS(SELECT 1 FROM public.comment_bans WHERE user_id=me) THEN RAISE EXCEPTION 'Envios suspensos pela moderação.'; END IF;
   INSERT INTO public.peer_limits AS l(person,kind,started,uses) VALUES(me,p_kind,now(),1)
   ON CONFLICT(person,kind) DO UPDATE SET
     uses=CASE WHEN l.started<=now()-interval '1 minute' THEN 1 ELSE l.uses+1 END,
     started=CASE WHEN l.started<=now()-interval '1 minute' THEN now() ELSE l.started END
   RETURNING uses INTO budget;
   IF budget>(CASE p_kind WHEN 'send' THEN 25 ELSE 5 END) THEN RAISE EXCEPTION 'Aguarde um minuto antes de enviar novamente.'; END IF;
 END IF;
 IF p_kind IN ('request','block') THEN
   INSERT INTO public.peer_links(a,b,changed) VALUES(lo,hi,'-infinity') ON CONFLICT DO NOTHING;
 END IF;
 SELECT * INTO pair FROM public.peer_links WHERE a=lo AND b=hi FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Atualize seus contatos.'; END IF;
 last_edit:=pair.changed;
 IF p_kind='block' OR p_kind='unfriend' AND pair.thread IS NOT NULL THEN
   IF p_kind='block' THEN
     pair.block_a:=pair.block_a OR me=lo; pair.block_b:=pair.block_b OR me=hi;
   END IF;
   pair.requested:=NULL; pair.thread:=NULL; pair.friends_since:=NULL;
   pair.proposal:=NULL; pair.together_since:=NULL; pair.show_a:=false; pair.show_b:=false;
   pair.room:=NULL; pair.changed:=now();
 ELSIF p_kind='unblock' THEN
   IF me=lo THEN pair.block_a:=false; ELSE pair.block_b:=false; END IF;
 ELSIF pair.block_a OR pair.block_b THEN RAISE EXCEPTION 'Contato indisponível.';
 ELSIF p_kind='request' AND pair.thread IS NULL AND pair.requested IS NULL THEN
   IF last_edit>now()-interval '1 day' THEN RAISE EXCEPTION 'Aguarde 24 horas antes de enviar um novo pedido.'; END IF;
   pair.requested:=me; alert:='Novo pedido de amizade';
 ELSIF p_kind='accept' AND pair.requested=p_peer THEN
   pair.requested:=NULL; pair.thread:=gen_random_uuid(); pair.friends_since:=now(); alert:='Pedido de amizade aceito';
 ELSIF p_kind='dismiss' AND pair.requested IS NOT NULL THEN
   pair.requested:=NULL; pair.changed:=now();
 ELSIF pair.thread IS NULL THEN RAISE EXCEPTION 'É preciso aceitar a amizade primeiro.';
 ELSIF p_kind IN ('propose','couple') AND pair.together_since IS NULL THEN
   IF EXISTS(SELECT 1 FROM public.peer_links WHERE together_since IS NOT NULL AND (a IN (lo,hi) OR b IN (lo,hi)))
   THEN RAISE EXCEPTION 'Convite de casal indisponível.'; END IF;
   IF p_kind='propose' AND pair.proposal IS NULL THEN
     IF pair.changed>now()-interval '1 day' THEN RAISE EXCEPTION 'Aguarde 24 horas antes de propor novamente.'; END IF;
     pair.proposal:=me; alert:='Novo convite de casal';
   ELSIF p_kind='couple' AND pair.proposal=p_peer THEN
     pair.together_since:=now(); pair.proposal:=NULL; alert:='Convite de casal aceito';
     UPDATE public.peer_links SET proposal=NULL WHERE proposal IS NOT NULL AND (a IN(lo,hi) OR b IN(lo,hi));
   ELSE RAISE EXCEPTION 'Confira o convite de casal.'; END IF;
 ELSIF (p_kind='decline' AND pair.proposal IS NOT NULL) OR (p_kind='separate' AND pair.together_since IS NOT NULL) THEN
   pair.proposal:=NULL; pair.together_since:=NULL; pair.show_a:=false; pair.show_b:=false; pair.changed:=now();
 ELSIF p_kind='visibility' AND pair.together_since IS NOT NULL THEN
   IF me=lo THEN pair.show_a:=coalesce(p_data->'show'='true'::jsonb,false);
   ELSE pair.show_b:=coalesce(p_data->'show'='true'::jsonb,false); END IF;
 ELSIF p_kind='send' THEN
   IF length(content) NOT BETWEEN 1 AND 1500 THEN RAISE EXCEPTION 'Escreva de 1 a 1.500 caracteres.'; END IF;
   IF NOT EXISTS(SELECT 1 FROM public.peer_messages WHERE thread=pair.thread AND recipient=p_peer AND NOT seen) THEN alert:='Nova mensagem privada'; END IF;
   INSERT INTO public.peer_messages(thread,sender,recipient,body) VALUES(pair.thread,me,p_peer,content) RETURNING id INTO result;
 ELSIF p_kind='read' THEN
   UPDATE public.peer_messages SET seen=true WHERE thread=pair.thread AND recipient=me AND NOT seen
   AND seq<=(SELECT seq FROM public.peer_messages WHERE thread=pair.thread AND id=(p_data->>'id')::uuid);
 ELSIF p_kind='delete' THEN
   DELETE FROM public.peer_messages WHERE id=(p_data->>'id')::uuid AND thread=pair.thread AND sender=me;
   IF NOT FOUND THEN RAISE EXCEPTION 'Mensagem indisponível.'; END IF;
 ELSIF p_kind='report' THEN
   INSERT INTO public.peer_reports(id,reporter,sender,body)
    SELECT id,me,sender,body FROM public.peer_messages WHERE id=(p_data->>'id')::uuid AND thread=pair.thread AND recipient=me
    ON CONFLICT DO NOTHING;
   IF NOT FOUND THEN RAISE EXCEPTION 'Mensagem indisponível ou já denunciada.'; END IF;
 ELSIF p_kind IN ('invite','join') THEN
   IF p_kind='invite' THEN
     IF pair.expires>now() AND pair.room IS NOT NULL THEN RAISE EXCEPTION 'Já há uma leitura ou convite com este amigo.'; END IF;
     IF EXISTS(SELECT 1 FROM public.peer_links WHERE room IS NOT NULL AND expires>now() AND (host=me OR (accepted AND me IN(a,b))))
     THEN RAISE EXCEPTION 'Encerre a leitura ou convite atual antes de iniciar outro.'; END IF;
     pair.room:=gen_random_uuid(); pair.host:=me; pair.chapter:=(p_data->>'chapter')::uuid;
     pair.expires:=now()+interval '15 minutes'; pair.accepted:=false; alert:='Convite para ler juntos';
   ELSE
     IF pair.room IS NULL OR pair.room IS DISTINCT FROM (p_data->>'room')::uuid OR pair.host<>p_peer OR pair.accepted OR pair.expires<=now()
     THEN RAISE EXCEPTION 'Convite indisponível.'; END IF;
     IF EXISTS(SELECT 1 FROM public.peer_links WHERE room<>pair.room AND expires>now() AND
       ((accepted AND (a IN(lo,hi) OR b IN(lo,hi))) OR host=me))
     THEN RAISE EXCEPTION 'Já existe outra leitura em andamento.'; END IF;
     pair.accepted:=true; pair.expires:=now()+interval '2 hours'; alert:='Seu amigo entrou na leitura';
   END IF;
   IF NOT EXISTS(SELECT 1 FROM public.chapters c JOIN public.manga m ON m.id=c.manga_id
     WHERE c.id=pair.chapter AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now()
     AND m.published AND m.deleted_at IS NULL AND EXISTS(SELECT 1 FROM public.chapter_pages WHERE chapter_id=c.id))
   THEN RAISE EXCEPTION 'Capítulo indisponível.'; END IF;
   result:=pair.room;
 ELSIF p_kind='end' AND pair.room=(p_data->>'room')::uuid THEN pair.room:=NULL;
 ELSE RAISE EXCEPTION 'Ação indisponível. Atualize seus contatos.'; END IF;
 IF p_kind NOT IN ('send','read','delete','report') THEN
   UPDATE public.peer_links SET requested=pair.requested,thread=pair.thread,friends_since=pair.friends_since,
    block_a=pair.block_a,block_b=pair.block_b,proposal=pair.proposal,together_since=pair.together_since,
    show_a=pair.show_a,show_b=pair.show_b,changed=pair.changed,room=pair.room,
    host=CASE WHEN pair.room IS NOT NULL THEN pair.host END,chapter=CASE WHEN pair.room IS NOT NULL THEN pair.chapter END,
    expires=CASE WHEN pair.room IS NOT NULL THEN pair.expires END,accepted=pair.room IS NOT NULL AND pair.accepted,
    page_a=CASE WHEN room=pair.room THEN page_a END,page_b=CASE WHEN room=pair.room THEN page_b END,
    ping_a=CASE WHEN room=pair.room THEN ping_a END,ping_b=CASE WHEN room=pair.room THEN ping_b END
   WHERE a=lo AND b=hi;
 END IF;
 IF alert IS NOT NULL THEN
   INSERT INTO public.notifications(user_id,title,link) VALUES(p_peer,alert,'/amigos');
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.peer_action(uuid,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.peer_action(uuid,text,jsonb) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.peer_inbox() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH mine AS (
 SELECT l.*,auth.uid()=l.a AS first_person,CASE WHEN l.a=auth.uid() THEN l.b ELSE l.a END AS peer
 FROM public.peer_links l WHERE auth.uid() IN(l.a,l.b)
 ), contacts AS (
 SELECT p.id,p.username,p.display_name,p.avatar_path,p.avatar_url,
  CASE WHEN l.block_a OR l.block_b THEN 'blocked' WHEN l.thread IS NOT NULL THEN 'friend'
    WHEN l.requested=auth.uid() THEN 'sent' ELSE 'received' END AS state,
  l.friends_since,l.together_since,l.proposal,l.show_a AND l.show_b AS visible,
  CASE WHEN l.first_person THEN l.show_a ELSE l.show_b END AS sharing,
  (SELECT count(*) FROM public.peer_messages d WHERE d.thread=l.thread AND d.recipient=auth.uid() AND NOT d.seen) AS unread,
  (SELECT d.sent_at FROM public.peer_messages d WHERE d.thread=l.thread ORDER BY d.seq DESC LIMIT 1) AS recent,
  CASE WHEN l.expires>now() AND m.id IS NOT NULL THEN jsonb_build_object(
    'id',l.room,'host',l.host,'chapter',c.id,'number',c.number,'title',m.title,'slug',m.slug,'accepted',l.accepted,'expires',l.expires) END AS session
 FROM mine l JOIN public.profiles p ON p.id=l.peer
 LEFT JOIN public.chapters c ON c.id=l.chapter AND c.deleted_at IS NULL AND c.published_at<=now() AND c.status='published'
 LEFT JOIN public.manga m ON m.id=c.manga_id AND m.published AND m.deleted_at IS NULL
 WHERE l.thread IS NOT NULL OR l.requested IS NOT NULL OR (CASE WHEN l.first_person THEN l.block_a ELSE l.block_b END)
 )
 SELECT coalesce(jsonb_agg(contacts ORDER BY unread DESC,recent DESC NULLS LAST,username),'[]') FROM contacts
$$;
CREATE FUNCTION public.peer_couple(p_user uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('username',p.username,'since',l.together_since) FROM public.peer_links l
 JOIN public.profiles p ON p.id=CASE WHEN l.a=p_user THEN l.b ELSE l.a END
 WHERE auth.uid() IS NOT NULL AND p_user IN(l.a,l.b) AND l.together_since IS NOT NULL AND l.show_a AND l.show_b
$$;
CREATE FUNCTION public.peer_chat(p_peer uuid, p_before uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(q)-'seq' ORDER BY q.seq),'[]') FROM (
   SELECT d.seq,d.id,d.body,d.sent_at,d.sender=auth.uid() AS mine
   FROM public.peer_messages d JOIN public.peer_links l ON l.thread=d.thread
   WHERE auth.uid() IS NOT NULL AND p_peer IS NOT NULL AND p_peer<>auth.uid() AND l.a=least(auth.uid(),p_peer) AND l.b=greatest(auth.uid(),p_peer)
   AND (p_before IS NULL OR d.seq<(SELECT x.seq FROM public.peer_messages x WHERE x.thread=l.thread AND x.id=p_before))
   ORDER BY d.seq DESC LIMIT 40
 ) q
$$;
--> statement-breakpoint
-- Exchange page positions only for the accepted chapter. Never create reads, XP or checkpoints.
CREATE FUNCTION public.peer_position(p_room uuid,p_chapter uuid,p_page integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE me uuid:=auth.uid(); link public.peer_links%ROWTYPE; partner text;
BEGIN
 SELECT l.* INTO link FROM public.peer_links l JOIN public.chapters c ON l.chapter=c.id JOIN public.manga m ON m.id=c.manga_id
 WHERE l.room=p_room AND l.chapter=p_chapter AND me IN(l.a,l.b) AND l.expires>now()
 AND c.deleted_at IS NULL AND c.status='published' AND c.published_at<=now() AND m.published AND m.deleted_at IS NULL FOR UPDATE OF l;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT username INTO partner FROM public.profiles WHERE id=CASE WHEN link.a=me THEN link.b ELSE link.a END;
 IF NOT link.accepted THEN RETURN jsonb_build_object('username',partner,'waiting',true); END IF;
 IF p_page IS NOT NULL AND (p_page<1 OR p_page>(SELECT count(*) FROM public.chapter_pages WHERE chapter_id=p_chapter)) THEN
   RAISE EXCEPTION 'Página inválida.';
 END IF;
 IF me=link.a THEN
   UPDATE public.peer_links SET page_a=p_page,ping_a=now() WHERE room=p_room AND
     (page_a IS DISTINCT FROM p_page OR ping_a IS NULL OR ping_a<now()-interval '10 seconds');
 ELSE
   UPDATE public.peer_links SET page_b=p_page,ping_b=now() WHERE room=p_room AND
     (page_b IS DISTINCT FROM p_page OR ping_b IS NULL OR ping_b<now()-interval '10 seconds');
 END IF;
 RETURN jsonb_build_object('username',partner,'waiting',false,'page',CASE
   WHEN me=link.a AND link.ping_b>now()-interval '25 seconds' THEN link.page_b
   WHEN me=link.b AND link.ping_a>now()-interval '25 seconds' THEN link.page_a END);
END $$;
CREATE FUNCTION public.peer_moderation(p_review uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR public.has_role(auth.uid(),'admin'::public.app_role) IS NOT TRUE THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
 IF p_review IS NOT NULL THEN UPDATE public.peer_reports SET reviewed_at=now(),reviewed_by=auth.uid() WHERE id=p_review AND reviewed_at IS NULL; END IF;
 RETURN (SELECT coalesce(jsonb_agg(r),'[]') FROM (
   SELECT m.id,m.body,m.reported_at,p.username FROM public.peer_reports m JOIN public.profiles p ON p.id=m.sender
   WHERE m.reviewed_at IS NULL ORDER BY m.reported_at LIMIT 100) r);
END $$;
REVOKE ALL ON FUNCTION public.peer_inbox(),public.peer_couple(uuid),public.peer_chat(uuid,uuid),public.peer_position(uuid,uuid,integer),public.peer_moderation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.peer_inbox(),public.peer_couple(uuid),public.peer_chat(uuid,uuid),public.peer_position(uuid,uuid,integer),public.peer_moderation(uuid) TO authenticated;
-- FIM DA MIGRATION ORIGINAL
INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('83c05e080dd0313a7f383bd456ab645888e290b469651ecfee41444e1bd4ed45',1797486806000);
COMMIT;
SELECT '0066_amigos' AS migracao,
  to_regprocedure('public.peer_inbox()') IS NOT NULL AS confirmacao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '83c05e080dd0313a7f383bd456ab645888e290b469651ecfee41444e1bd4ed45' AND created_at = 1797486806000) AS registrada;
