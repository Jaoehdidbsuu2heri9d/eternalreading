CREATE TABLE public.immortal_talents (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  ranks integer[] NOT NULL,
  reward_day date,
  credited integer NOT NULL DEFAULT 0 CHECK (credited BETWEEN 0 AND 15)
);
ALTER TABLE public.immortal_talents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.immortal_talents FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.premium_availability()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object('available',enabled,'allowances',jsonb_build_object(
    'eternal',jsonb_build_object('coins',eternal_coins,'choices',eternal_choices,'presets',6,'talents',3),
    'eternal_sunshine',jsonb_build_object('coins',sunshine_coins,'choices',sunshine_choices,'presets',20,'talents',6)))
  FROM public.premium_settings WHERE id = 1
$$;

-- Only the server determines progress, budget and amount. Reallocation never resets credit.
CREATE FUNCTION public.immortal_talent_board(p_ranks integer[] DEFAULT NULL, p_claim boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  uid uuid := auth.uid();
  today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  tier text;
  budget integer;
  levels integer[];
  progress integer[];
  paid integer;
  earned integer := 0;
  delta integer := 0;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
  SELECT c.plan::text INTO tier FROM public.premium_cycles c
    WHERE c.user_id=uid AND public.premium_cycle_available(c) ORDER BY c.ends_at DESC LIMIT 1;
  IF tier IS NULL OR tier IS DISTINCT FROM (public.premium_access_for(uid)->>'plan') THEN
    RAISE EXCEPTION 'É preciso ter um ciclo pago ativo.';
  END IF;
  SELECT least(15,(public.premium_availability()->'allowances'->tier->>'talents')::int
    + greatest(0,count(DISTINCT date_trunc('month',v.due_date::timestamp))::int-1))
    INTO budget FROM public.premium_verified_payments(uid) v WHERE v.starts_at<=now();

  SELECT t.ranks,CASE WHEN t.reward_day=today THEN t.credited ELSE 0 END INTO levels,paid
    FROM public.immortal_talents t WHERE t.user_id=uid;
  paid := coalesce(paid,0);
  IF p_ranks IS NOT NULL THEN
    IF array_dims(p_ranks) IS DISTINCT FROM '[1:3]' OR EXISTS (
      SELECT FROM unnest(p_ranks) r WHERE r IS NULL OR r NOT BETWEEN 0 AND 5
    ) OR (SELECT sum(r) FROM unnest(p_ranks) r)>budget THEN
      RAISE EXCEPTION 'Distribuição de pontos inválida.';
    END IF;
    levels := p_ranks;
  ELSIF levels IS NULL OR levels[1]+levels[2]+levels[3]>budget THEN
    levels := ARRAY[0,0,0];
  END IF;

  SELECT ARRAY[least(5,count(DISTINCT chapter_id))::int,least(5,count(DISTINCT manga_id))::int,0]
    INTO progress FROM public.chapter_reads WHERE user_id=uid AND read_on=today;
  FOR i IN 0..4 LOOP
    EXIT WHEN NOT EXISTS (SELECT FROM public.chapter_reads WHERE user_id=uid AND read_on=today-i);
    progress[3] := i+1;
  END LOOP;
  FOR i IN 1..3 LOOP
    earned := earned + least(levels[i],progress[i]);
  END LOOP;
  IF p_claim THEN
    delta := greatest(0,earned-paid);
    IF delta>0 THEN
      IF public.coins_apply(uid,delta,'subscription','Talentos dos Imortais',
        'talent:'||uid||':'||to_char(today,'YYYYMMDD')||':'||earned,NULL,NULL) IS NULL THEN
        RAISE EXCEPTION 'Crédito já registrado.';
      END IF;
      paid := earned;
    END IF;
  END IF;
  IF p_ranks IS NOT NULL OR delta>0 THEN
    INSERT INTO public.immortal_talents(user_id,ranks,reward_day,credited) VALUES(uid,levels,today,paid)
      ON CONFLICT(user_id) DO UPDATE SET ranks=excluded.ranks,reward_day=excluded.reward_day,credited=excluded.credited;
  END IF;
  RETURN jsonb_build_object('budget',budget,'ranks',levels,'progress',progress,'paid',paid,'delta',delta,'day',today);
END $$;
REVOKE ALL ON FUNCTION public.immortal_talent_board(integer[],boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.immortal_talent_board(integer[],boolean) TO authenticated;

-- Preserve custom settings and previously verified invoices.
WITH changed AS (
  UPDATE public.premium_settings SET
    eternal_coins=CASE WHEN eternal_coins=500 THEN 700 ELSE eternal_coins END,
    eternal_choices=CASE WHEN eternal_choices=1 THEN 2 ELSE eternal_choices END,
    sunshine_coins=CASE WHEN sunshine_coins=1000 THEN 1500 ELSE sunshine_coins END,
    sunshine_choices=CASE WHEN sunshine_choices=3 THEN 4 ELSE sunshine_choices END,
    updated_at=now()
  WHERE id=1 AND (eternal_coins=500 OR eternal_choices=1 OR sunshine_coins=1000 OR sunshine_choices=3)
  RETURNING *
)
INSERT INTO public.premium_benefit_versions(effective_at,eternal_coins,eternal_choices,sunshine_coins,sunshine_choices)
SELECT updated_at,eternal_coins,eternal_choices,sunshine_coins,sunshine_choices FROM changed;

CREATE OR REPLACE FUNCTION public.premium_save_preset(p_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid:=auth.uid(); pl text; preset_id uuid; items uuid[];
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  IF p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Use um nome de 1 a 40 caracteres.'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
  pl := public.premium_access_for(uid)->>'plan';
  IF pl='free' THEN RAISE EXCEPTION 'Uma assinatura ativa é necessária para salvar visuais.'; END IF;
  IF (SELECT count(*) FROM public.premium_presets WHERE user_id=uid)>=((public.premium_availability()->'allowances'->pl->>'presets')::integer) THEN RAISE EXCEPTION 'Você chegou ao limite de visuais salvos do seu plano.'; END IF;
  -- Never accept client-authored profile JSON, URLs or cosmetic ownership.
  SELECT COALESCE(array_agg(uc.cosmetic_id ORDER BY c.kind),'{}'::uuid[]) INTO items
    FROM public.user_cosmetics uc JOIN public.cosmetics c ON c.id=uc.cosmetic_id WHERE uc.user_id=uid AND uc.equipped AND c.active;
  INSERT INTO public.premium_presets(user_id,name,cosmetic_ids) VALUES(uid,btrim(p_name),items) RETURNING id INTO preset_id;
  RETURN preset_id;
END $$;
REVOKE ALL ON FUNCTION public.premium_save_preset(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_save_preset(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.premium_apply_preset(p_preset uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid:=auth.uid(); pl text; saved public.premium_presets; item_id uuid; item public.cosmetics;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar.'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
  pl := public.premium_access_for(uid)->>'plan';
  IF pl='free' THEN RAISE EXCEPTION 'Uma assinatura ativa é necessária para aplicar visuais salvos.'; END IF;
  SELECT * INTO saved FROM public.premium_presets WHERE id=p_preset AND user_id=uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'Visual salvo não encontrado.'; END IF;
  IF p_preset NOT IN (SELECT id FROM public.premium_presets WHERE user_id=uid ORDER BY created_at,id LIMIT ((public.premium_availability()->'allowances'->pl->>'presets')::integer))
    THEN RAISE EXCEPTION 'Este visual está fora do limite do seu plano atual. Exclua outro visual para liberar espaço.'; END IF;
  -- Prevalidate every item; failures keep the previous equipped profile intact.
  FOREACH item_id IN ARRAY saved.cosmetic_ids LOOP
    SELECT * INTO item FROM public.cosmetics WHERE id=item_id AND active;
    IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.user_cosmetics WHERE user_id=uid AND cosmetic_id=item_id)
      THEN RAISE EXCEPTION 'Um item deste visual não está mais no seu inventário.'; END IF;
    IF item.required_level>COALESCE((SELECT level FROM public.profiles WHERE id=uid),0)
      OR (item.required_plan='eternal_sunshine' AND pl<>'eternal_sunshine' AND NOT item.keep_after_plan)
      THEN RAISE EXCEPTION 'Um item deste visual não está disponível para seu plano ou nível.'; END IF;
  END LOOP;
  UPDATE public.user_cosmetics SET equipped=false WHERE user_id=uid AND equipped;
  FOREACH item_id IN ARRAY saved.cosmetic_ids LOOP
    PERFORM public.equip_cosmetic(item_id);
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.premium_apply_preset(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_apply_preset(uuid) TO authenticated;

-- Two coordinated collections. Each piece remains in the owner's inventory.
WITH pieces AS (
  INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,availability,required_plan,keep_after_plan,effect,sort) VALUES
  ('imortal-mare-anel','Anel das marés','Maré de Jade · Cristais de gelo em torno do avatar.','border','epic','linear-gradient(135deg,#085467,#53fee4,#cedaff)','pulse','exclusive','free',true,'{"style":"ice","intensity":0.9,"speed":1.2,"size":1}',840),
  ('imortal-mare-capa','Farol de jade','Maré de Jade · O último raio de luz no oceano.','banner','epic','linear-gradient(157deg,#07142d 18%,#136275 48%,#adfff0 53%,#15848a 56%,#0c1e36 77%)','shimmer','exclusive','free',true,'{}',841),
  ('imortal-mare-fundo','Abismo de jade','Maré de Jade · Camadas de água profunda.','background','epic','linear-gradient(165deg,#0e605f,#072439 42%,#0a0c21 78%,#12404a)','none','exclusive','free',true,'{}',842),
  ('imortal-mare-titulo','Oráculo das marés','Maré de Jade · Para quem lê o destino nas águas.','title','epic','#7df7d5','glow','exclusive','free',true,'{}',843),
  ('imortal-cinzas-anel','Halo da fênix','Dinastia das Cinzas · Uma órbita de fogo vivo.','border','legendary','linear-gradient(135deg,#b21544,#ff712e,#fff0a8)','glow','exclusive','free',true,'{"style":"fire","intensity":1,"speed":1.3,"size":1.1}',844),
  ('imortal-cinzas-capa','Alvorada imperial','Dinastia das Cinzas · Um feixe dourado atravessa a noite.','banner','legendary','linear-gradient(115deg,#180f28 12%,#821638 37%,#ff9243 49%,#ffe998 51%,#b72b39 55%,#260f2c 85%)','shimmer','exclusive','free',true,'{}',845),
  ('imortal-cinzas-fundo','Santuário rubro','Dinastia das Cinzas · Brasas sob um céu de vinho.','background','legendary','linear-gradient(160deg,#55213c,#170c22 38%,#190b14 70%,#762618)','none','exclusive','free',true,'{}',846),
  ('imortal-cinzas-titulo','Herdeiro da fênix','Dinastia das Cinzas · A última palavra pertence a quem renasce.','title','legendary','#ffbb74','glow','exclusive','free',true,'{}',847)
  RETURNING id,sort
)
INSERT INTO public.premium_catalog(cosmetic_id,required_plan,sort)
SELECT id,CASE WHEN sort<844 THEN 'eternal'::public.plan_tier ELSE 'eternal_sunshine'::public.plan_tier END,sort FROM pieces;
