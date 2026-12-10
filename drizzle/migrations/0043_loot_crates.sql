-- ETERNAL READING — Loot crates, drops and rewards.
-- Additive only. Does not modify billing, subscriptions, existing Coins or cosmetic catalog rows.
-- New drops start disabled until an administrator configures and enables the system.

CREATE TABLE public.loot_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled boolean NOT NULL DEFAULT false,
  drop_chance_percent numeric(5,2) NOT NULL DEFAULT 6.00
    CHECK (drop_chance_percent >= 0 AND drop_chance_percent <= 100),
  max_daily_drops integer NOT NULL DEFAULT 3 CHECK (max_daily_drops BETWEEN 0 AND 100),
  duplicate_coin_compensation integer NOT NULL DEFAULT 100
    CHECK (duplicate_coin_compensation BETWEEN 0 AND 100000),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.loot_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE public.loot_crate_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{3,40}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 60),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 240),
  rarity text NOT NULL CHECK (rarity IN ('common','rare','epic','legendary','mythic')),
  active boolean NOT NULL DEFAULT false,
  in_shop boolean NOT NULL DEFAULT false,
  coin_price integer CHECK (coin_price IS NULL OR coin_price > 0),
  drop_weight integer NOT NULL DEFAULT 0 CHECK (drop_weight BETWEEN 0 AND 100000),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT in_shop OR coin_price IS NOT NULL)
);

CREATE TABLE public.loot_crate_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  crate_type_id uuid NOT NULL REFERENCES public.loot_crate_types(id) ON DELETE CASCADE,
  reward_type text NOT NULL CHECK (reward_type IN ('cosmetic','coins')),
  cosmetic_id uuid REFERENCES public.cosmetics(id) ON DELETE RESTRICT,
  coin_amount integer CHECK (coin_amount IS NULL OR coin_amount BETWEEN 1 AND 100000),
  weight integer NOT NULL DEFAULT 1 CHECK (weight BETWEEN 1 AND 100000),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (reward_type = 'cosmetic' AND cosmetic_id IS NOT NULL AND coin_amount IS NULL)
    OR (reward_type = 'coins' AND cosmetic_id IS NULL AND coin_amount IS NOT NULL)
  )
);
CREATE UNIQUE INDEX loot_crate_reward_cosmetic_unique
  ON public.loot_crate_rewards(crate_type_id, cosmetic_id)
  WHERE cosmetic_id IS NOT NULL;

CREATE TABLE public.user_loot_crates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  crate_type_id uuid NOT NULL REFERENCES public.loot_crate_types(id) ON DELETE RESTRICT,
  source text NOT NULL CHECK (source IN ('reading','shop','admin')),
  source_chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
  purchase_request_id uuid UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (source = 'reading' AND purchase_request_id IS NULL)
    OR (source = 'shop' AND source_chapter_id IS NULL AND purchase_request_id IS NOT NULL)
    OR (source = 'admin' AND source_chapter_id IS NULL AND purchase_request_id IS NULL)
  )
);
CREATE UNIQUE INDEX user_loot_crates_one_read_drop
  ON public.user_loot_crates(user_id, source_chapter_id)
  WHERE source_chapter_id IS NOT NULL;
CREATE INDEX user_loot_crates_user_created_idx
  ON public.user_loot_crates(user_id, created_at DESC);

CREATE TABLE public.loot_openings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  crate_id uuid NOT NULL UNIQUE REFERENCES public.user_loot_crates(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reward_type text NOT NULL CHECK (reward_type IN ('cosmetic','coins')),
  cosmetic_id uuid REFERENCES public.cosmetics(id) ON DELETE SET NULL,
  reward_name text NOT NULL,
  reward_rarity text NOT NULL,
  reward_description text NOT NULL DEFAULT '',
  reward_preview text,
  reward_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  coins_awarded integer NOT NULL DEFAULT 0 CHECK (coins_awarded >= 0),
  duplicate_converted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX loot_openings_user_created_idx
  ON public.loot_openings(user_id, created_at DESC);

-- Seed only existing cosmetics; no placeholder rewards are created.
INSERT INTO public.loot_crate_types
  (slug, name, description, rarity, active, in_shop, coin_price, drop_weight, sort_order)
VALUES
  ('bau-comum', 'Baú Comum', 'Uma pequena descoberta para sua coleção.', 'common', false, false, NULL, 600, 1),
  ('bau-raro', 'Baú Raro', 'Uma recompensa especial espera por você.', 'rare', false, false, NULL, 250, 2),
  ('bau-epico', 'Baú Épico', 'Relíquias para leitores em ascensão.', 'epic', false, false, NULL, 100, 3),
  ('bau-lendario', 'Baú Lendário', 'Uma descoberta digna de uma lenda.', 'legendary', false, false, NULL, 40, 4),
  ('bau-mitico', 'Baú Mítico', 'Uma recompensa extremamente especial.', 'mythic', false, false, NULL, 10, 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.loot_crate_rewards(crate_type_id, reward_type, cosmetic_id, weight, active)
SELECT t.id, 'cosmetic', c.id,
       CASE WHEN t.rarity = 'common' AND c.rarity = 'uncommon' THEN 1 ELSE 3 END,
       c.active
FROM public.loot_crate_types t
JOIN public.cosmetics c
  ON (
    (t.rarity = 'common' AND c.rarity IN ('common','uncommon'))
    OR (t.rarity = 'rare' AND c.rarity = 'rare')
    OR (t.rarity = 'epic' AND c.rarity = 'epic')
    OR (t.rarity = 'legendary' AND c.rarity = 'legendary')
    OR (t.rarity = 'mythic' AND c.rarity = 'mythic')
  )
WHERE c.active
ON CONFLICT (crate_type_id, cosmetic_id) WHERE cosmetic_id IS NOT NULL DO NOTHING;

UPDATE public.loot_crate_types t
SET active = EXISTS (
  SELECT 1 FROM public.loot_crate_rewards r
  LEFT JOIN public.cosmetics c ON c.id = r.cosmetic_id
  WHERE r.crate_type_id = t.id AND r.active
    AND (r.reward_type = 'coins' OR c.active)
);

ALTER TABLE public.loot_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loot_crate_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loot_crate_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_loot_crates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loot_openings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.loot_settings, public.loot_crate_types, public.loot_crate_rewards,
  public.user_loot_crates, public.loot_openings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.loot_settings, public.loot_crate_types, public.loot_crate_rewards,
  public.user_loot_crates, public.loot_openings TO authenticated;
GRANT ALL ON public.loot_settings, public.loot_crate_types, public.loot_crate_rewards,
  public.user_loot_crates, public.loot_openings TO service_role;

CREATE POLICY loot_settings_read ON public.loot_settings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY loot_crate_types_read ON public.loot_crate_types
  FOR SELECT TO authenticated
  USING (
    active
    OR public.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.user_loot_crates uc
      WHERE uc.crate_type_id = loot_crate_types.id
        AND uc.user_id = auth.uid()
    )
  );
CREATE POLICY loot_crate_rewards_read ON public.loot_crate_rewards
  FOR SELECT TO authenticated
  USING (active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY user_loot_crates_own_read ON public.user_loot_crates
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY loot_openings_own_read ON public.loot_openings
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Internal drop function; called only after a first valid chapter read.
CREATE OR REPLACE FUNCTION public.grant_chapter_loot_drop(p_user uuid, p_chapter uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  cfg public.loot_settings;
  v_total integer;
  v_ticket numeric;
  v_crate uuid;
  v_count integer;
  v_day_start timestamptz;
  v_granted uuid;
BEGIN
  IF p_user IS NULL OR p_chapter IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO cfg FROM public.loot_settings WHERE id = 1;
  IF NOT FOUND OR NOT cfg.enabled OR cfg.drop_chance_percent <= 0 OR cfg.max_daily_drops <= 0 THEN
    RETURN NULL;
  END IF;

  v_day_start := date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user::text || ':' || v_day_start::text, 0));

  SELECT count(*) INTO v_count
  FROM public.user_loot_crates
  WHERE user_id = p_user AND source = 'reading' AND created_at >= v_day_start;
  IF v_count >= cfg.max_daily_drops THEN RETURN NULL; END IF;

  IF random() * 100 >= cfg.drop_chance_percent THEN RETURN NULL; END IF;

  SELECT COALESCE(sum(t.drop_weight), 0) INTO v_total
  FROM public.loot_crate_types t
  WHERE t.active AND t.drop_weight > 0
    AND EXISTS (
      SELECT 1 FROM public.loot_crate_rewards r
      LEFT JOIN public.cosmetics c ON c.id = r.cosmetic_id
      WHERE r.crate_type_id = t.id AND r.active
        AND (r.reward_type = 'coins' OR c.active)
    );
  IF v_total <= 0 THEN RETURN NULL; END IF;

  v_ticket := random() * v_total;
  SELECT picked.id INTO v_crate
  FROM (
    SELECT t.id, sum(t.drop_weight) OVER (ORDER BY t.sort_order, t.id) AS cumulative_weight
    FROM public.loot_crate_types t
    WHERE t.active AND t.drop_weight > 0
      AND EXISTS (
        SELECT 1 FROM public.loot_crate_rewards r
        LEFT JOIN public.cosmetics c ON c.id = r.cosmetic_id
        WHERE r.crate_type_id = t.id AND r.active
          AND (r.reward_type = 'coins' OR c.active)
      )
  ) picked
  WHERE picked.cumulative_weight >= v_ticket
  ORDER BY picked.cumulative_weight
  LIMIT 1;

  IF v_crate IS NULL THEN RETURN NULL; END IF;
  INSERT INTO public.user_loot_crates(user_id, crate_type_id, source, source_chapter_id)
  VALUES (p_user, v_crate, 'reading', p_chapter)
  ON CONFLICT DO NOTHING
  RETURNING id INTO v_granted;
  RETURN v_granted;
END;
$$;
REVOKE ALL ON FUNCTION public.grant_chapter_loot_drop(uuid,uuid) FROM PUBLIC, anon, authenticated;

-- Preserve 0042 exactly: consume the server session, award daily Fagulha points,
-- award chapter XP/views only once, and evaluate achievements under the same transaction.
-- A loot drop is attempted only for the first lifetime-valid read of this chapter.
CREATE OR REPLACE FUNCTION public.record_chapter_read_result(p_chapter uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  m uuid;
  chapter_added integer := 0;
  day_added integer := 0;
  session_consumed integer := 0;
  v_xp integer;
  h integer;
  today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_loot uuid;
  v_loot_name text;
  v_loot_rarity text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  SELECT c.manga_id INTO m
  FROM public.chapters c
  JOIN public.manga g ON g.id = c.manga_id
  WHERE c.id = p_chapter
    AND c.deleted_at IS NULL
    AND c.status = 'published'
    AND g.published
    AND g.deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM public.chapter_pages pg WHERE pg.chapter_id = c.id);
  IF m IS NULL THEN
    RETURN jsonb_build_object('valid', false, 'chapter_added', false, 'day_added', false, 'loot_drop', NULL);
  END IF;

  DELETE FROM public.chapter_read_sessions s
  WHERE s.user_id = uid
    AND s.chapter_id = p_chapter
    AND s.started_at <= now() - interval '8 seconds';
  GET DIAGNOSTICS session_consumed = ROW_COUNT;
  IF session_consumed = 0 THEN
    -- A not-yet-mature session is still pending; let the reader retry.
    IF EXISTS (
      SELECT 1 FROM public.chapter_read_sessions s
      WHERE s.user_id = uid AND s.chapter_id = p_chapter
    ) THEN
      RETURN jsonb_build_object('valid', false, 'chapter_added', false, 'day_added', false, 'loot_drop', NULL);
    END IF;

    -- Recover the response after a network retry without granting anything again.
    IF EXISTS (
      SELECT 1 FROM public.chapter_reads r
      WHERE r.user_id = uid AND r.chapter_id = p_chapter
    ) THEN
      SELECT t.name, t.rarity
        INTO v_loot_name, v_loot_rarity
      FROM public.user_loot_crates uc
      JOIN public.loot_crate_types t ON t.id = uc.crate_type_id
      WHERE uc.user_id = uid AND uc.source_chapter_id = p_chapter
      LIMIT 1;
      RETURN jsonb_build_object(
        'valid', true,
        'chapter_added', false,
        'day_added', false,
        'loot_drop', CASE WHEN v_loot_name IS NULL THEN NULL
          ELSE jsonb_build_object('name', v_loot_name, 'rarity', v_loot_rarity) END
      );
    END IF;

    RETURN jsonb_build_object('valid', false, 'chapter_added', false, 'day_added', false, 'loot_drop', NULL);
  END IF;

  INSERT INTO public.dragon_sequence_days (user_id, read_on, points_awarded)
  VALUES (uid, today, 10)
  ON CONFLICT (user_id, read_on) DO NOTHING;
  GET DIAGNOSTICS day_added = ROW_COUNT;

  INSERT INTO public.chapter_reads (user_id, chapter_id, manga_id)
  VALUES (uid, p_chapter, m)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS chapter_added = ROW_COUNT;

  IF chapter_added > 0 THEN
    UPDATE public.manga SET views = views + 1 WHERE id = m;

    UPDATE public.profiles
    SET xp = xp + 10,
        level = GREATEST(1, floor(sqrt((xp + 10) / 100.0))::int + 1)
    WHERE id = uid
    RETURNING xp INTO v_xp;

    IF v_xp IS NOT NULL THEN
      INSERT INTO public.xp_history (user_id, amount, balance_after, source, reason)
      VALUES (uid, 10, v_xp, 'reading', 'Capítulo lido');
    END IF;
  END IF;

  IF day_added > 0 THEN
    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (
      uid,
      'Fagulha ganhou 10 pontos!',
      'Você concluiu uma leitura hoje e ajudou seu Dragãozinho a evoluir.',
      '/sequencia'
    );
  END IF;

  h := extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo')::int;
  IF chapter_added > 0 AND h = 3 THEN
    INSERT INTO public.secret_discoveries (user_id, key)
    VALUES (uid, 'madrugada')
    ON CONFLICT DO NOTHING;
  END IF;

  IF chapter_added > 0 OR day_added > 0 THEN
    PERFORM public.evaluate_achievements(uid, ARRAY['leitura','sequencia','exploracao','secreta']);
  END IF;

  IF chapter_added > 0 THEN
    v_loot := public.grant_chapter_loot_drop(uid, p_chapter);
    IF v_loot IS NOT NULL THEN
      SELECT t.name, t.rarity
        INTO v_loot_name, v_loot_rarity
      FROM public.user_loot_crates uc
      JOIN public.loot_crate_types t ON t.id = uc.crate_type_id
      WHERE uc.id = v_loot AND uc.user_id = uid;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'chapter_added', chapter_added > 0,
    'day_added', day_added > 0,
    'loot_drop', CASE
      WHEN v_loot IS NULL THEN NULL
      ELSE jsonb_build_object('name', v_loot_name, 'rarity', v_loot_rarity)
    END
  );
END;
$$;
REVOKE ALL ON FUNCTION public.record_chapter_read_result(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_chapter_read(p_chapter uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE result jsonb;
BEGIN
  result := public.record_chapter_read_result(p_chapter);
  RETURN COALESCE((result ->> 'valid')::boolean, false);
END;
$$;
REVOKE ALL ON FUNCTION public.record_chapter_read(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.record_chapter_read_with_rewards(p_chapter uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  RETURN public.record_chapter_read_result(p_chapter);
END;
$$;
REVOKE ALL ON FUNCTION public.record_chapter_read_with_rewards(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_chapter_read_with_rewards(uuid) TO authenticated;

-- Request UUID makes retries safe for crate purchases.
CREATE OR REPLACE FUNCTION public.buy_loot_crate(p_crate uuid, p_request uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  c public.loot_crate_types;
  v_existing uuid;
  v_new uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF p_request IS NULL THEN RAISE EXCEPTION 'request id required'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(uid::text || ':' || p_request::text, 0));

  SELECT id INTO v_existing FROM public.user_loot_crates
  WHERE user_id = uid AND purchase_request_id = p_request;
  IF v_existing IS NOT NULL THEN RETURN v_existing; END IF;

  SELECT t.* INTO c
  FROM public.loot_crate_types t
  WHERE t.id = p_crate AND t.active AND t.in_shop
    AND EXISTS (
      SELECT 1 FROM public.loot_crate_rewards r
      LEFT JOIN public.cosmetics co ON co.id = r.cosmetic_id
      WHERE r.crate_type_id = t.id AND r.active
        AND (r.reward_type = 'coins' OR co.active)
    )
  FOR UPDATE;
  IF NOT FOUND OR c.coin_price IS NULL OR c.coin_price <= 0 THEN
    RAISE EXCEPTION 'crate not for sale';
  END IF;

  PERFORM public.coins_apply(
    uid, -c.coin_price, 'purchase', 'Compra de ' || c.name,
    'loot-purchase:' || p_request::text, NULL, uid
  );

  INSERT INTO public.user_loot_crates(user_id, crate_type_id, source, purchase_request_id)
  VALUES (uid, c.id, 'shop', p_request) RETURNING id INTO v_new;
  RETURN v_new;
END;
$$;
REVOKE ALL ON FUNCTION public.buy_loot_crate(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.buy_loot_crate(uuid,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.open_loot_crate(p_crate uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  owned public.user_loot_crates;
  crate public.loot_crate_types;
  reward public.loot_crate_rewards;
  existing_opening public.loot_openings;
  cosmetic public.cosmetics;
  v_total integer;
  v_ticket numeric;
  v_rows integer;
  v_duplicate boolean := false;
  v_coins integer := 0;
  v_opening uuid;
  v_name text;
  v_rarity text;
  v_description text := '';
  v_preview text;
  v_metadata jsonb := '{}'::jsonb;
  v_result_type text;
  cfg public.loot_settings;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  SELECT * INTO owned FROM public.user_loot_crates
  WHERE id = p_crate AND user_id = uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'crate not owned'; END IF;

  SELECT * INTO crate FROM public.loot_crate_types WHERE id = owned.crate_type_id;
  SELECT * INTO existing_opening FROM public.loot_openings WHERE crate_id = owned.id;
  IF FOUND THEN
    -- Idempotent retry: return the stored result without another grant or coin transaction.
    RETURN jsonb_build_object(
      'opening_id', existing_opening.id,
      'crate_name', crate.name,
      'crate_rarity', crate.rarity,
      'reward_type', CASE WHEN existing_opening.duplicate_converted THEN 'coins' ELSE existing_opening.reward_type END,
      'original_reward_type', existing_opening.reward_type,
      'reward_name', existing_opening.reward_name,
      'reward_rarity', existing_opening.reward_rarity,
      'reward_description', existing_opening.reward_description,
      'reward_preview', existing_opening.reward_preview,
      'reward_metadata', existing_opening.reward_metadata,
      'coins_awarded', existing_opening.coins_awarded,
      'duplicate_converted', existing_opening.duplicate_converted,
      'cosmetic_id', existing_opening.cosmetic_id
    );
  END IF;
  SELECT * INTO cfg FROM public.loot_settings WHERE id = 1;

  SELECT COALESCE(sum(r.weight), 0) INTO v_total
  FROM public.loot_crate_rewards r
  LEFT JOIN public.cosmetics c ON c.id = r.cosmetic_id
  WHERE r.crate_type_id = crate.id AND r.active
    AND (r.reward_type = 'coins' OR c.active);
  IF v_total <= 0 THEN RAISE EXCEPTION 'crate has no active rewards'; END IF;

  v_ticket := random() * v_total;
  SELECT picked.id, picked.crate_type_id, picked.reward_type, picked.cosmetic_id,
         picked.coin_amount, picked.weight, picked.active, picked.created_at
  INTO reward
  FROM (
    SELECT r.*, sum(r.weight) OVER (ORDER BY r.created_at, r.id) AS cumulative_weight
    FROM public.loot_crate_rewards r
    LEFT JOIN public.cosmetics c ON c.id = r.cosmetic_id
    WHERE r.crate_type_id = crate.id AND r.active
      AND (r.reward_type = 'coins' OR c.active)
  ) picked
  WHERE picked.cumulative_weight >= v_ticket
  ORDER BY picked.cumulative_weight
  LIMIT 1;

  IF reward.id IS NULL THEN RAISE EXCEPTION 'reward unavailable'; END IF;

  v_result_type := reward.reward_type;
  IF reward.reward_type = 'coins' THEN
    v_coins := reward.coin_amount;
    v_name := v_coins::text || ' Eternal Coins';
    v_rarity := crate.rarity;
    v_description := 'Créditos adicionados à sua carteira Eternal Coins.';
    PERFORM public.coins_apply(
      uid, v_coins, 'event', 'Recompensa de ' || crate.name,
      'loot-open:' || owned.id::text, NULL, uid
    );
  ELSE
    SELECT * INTO cosmetic FROM public.cosmetics
    WHERE id = reward.cosmetic_id AND active;
    IF NOT FOUND THEN RAISE EXCEPTION 'cosmetic reward unavailable'; END IF;

    v_name := cosmetic.name;
    v_rarity := cosmetic.rarity;
    v_description := cosmetic.description;
    v_preview := cosmetic.preview;
    v_metadata := jsonb_build_object(
      'kind', cosmetic.kind,
      'animation', cosmetic.animation,
      'media_url', cosmetic.media_url,
      'media_path', cosmetic.media_path,
      'media_type', cosmetic.media_type,
      'effect', cosmetic.effect
    );

    INSERT INTO public.user_cosmetics(user_id, cosmetic_id, equipped, source)
    VALUES (uid, cosmetic.id, false, 'loot')
    ON CONFLICT (user_id, cosmetic_id) DO NOTHING;
    GET DIAGNOSTICS v_rows = ROW_COUNT;

    IF v_rows = 0 THEN
      v_duplicate := true;
      v_coins := COALESCE(cfg.duplicate_coin_compensation, 0);
      IF v_coins > 0 THEN
        PERFORM public.coins_apply(
          uid, v_coins, 'event', 'Duplicata de ' || cosmetic.name || ' em ' || crate.name,
          'loot-open:' || owned.id::text, NULL, uid
        );
      END IF;
      v_result_type := 'coins';
    END IF;
  END IF;

  INSERT INTO public.loot_openings(
    crate_id, user_id, reward_type, cosmetic_id, reward_name, reward_rarity,
    reward_description, reward_preview, reward_metadata, coins_awarded, duplicate_converted
  )
  VALUES (
    owned.id, uid, reward.reward_type, reward.cosmetic_id, v_name, v_rarity,
    v_description, v_preview, v_metadata, v_coins, v_duplicate
  )
  RETURNING id INTO v_opening;

  RETURN jsonb_build_object(
    'opening_id', v_opening, 'crate_name', crate.name, 'crate_rarity', crate.rarity,
    'reward_type', v_result_type, 'original_reward_type', reward.reward_type,
    'reward_name', v_name, 'reward_rarity', v_rarity,
    'reward_description', v_description, 'reward_preview', v_preview,
    'reward_metadata', v_metadata,
    'coins_awarded', v_coins, 'duplicate_converted', v_duplicate,
    'cosmetic_id', reward.cosmetic_id
  );
END;
$$;
REVOKE ALL ON FUNCTION public.open_loot_crate(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_loot_crate(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_save_loot_settings(
  p_enabled boolean, p_drop_chance numeric, p_daily_limit integer, p_duplicate_coins integer
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_drop_chance < 0 OR p_drop_chance > 100
    OR p_daily_limit < 0 OR p_daily_limit > 100
    OR p_duplicate_coins < 0 OR p_duplicate_coins > 100000
  THEN RAISE EXCEPTION 'invalid loot settings'; END IF;

  UPDATE public.loot_settings SET enabled = p_enabled, drop_chance_percent = p_drop_chance,
    max_daily_drops = p_daily_limit, duplicate_coin_compensation = p_duplicate_coins, updated_at = now()
  WHERE id = 1;

  INSERT INTO public.admin_logs(actor_id, action, details)
  VALUES (auth.uid(), 'loot_settings_updated', jsonb_build_object(
    'enabled', p_enabled, 'drop_chance_percent', p_drop_chance,
    'max_daily_drops', p_daily_limit, 'duplicate_coin_compensation', p_duplicate_coins
  ));
END;
$$;
REVOKE ALL ON FUNCTION public.admin_save_loot_settings(boolean,numeric,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_loot_settings(boolean,numeric,integer,integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_save_loot_crate(
  p_id uuid, p_slug text, p_name text, p_description text, p_rarity text,
  p_active boolean, p_in_shop boolean, p_coin_price integer, p_drop_weight integer, p_sort_order integer
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_slug !~ '^[a-z0-9-]{3,40}$' OR char_length(trim(p_name)) NOT BETWEEN 2 AND 60
    OR char_length(COALESCE(p_description,'')) > 240
    OR p_rarity NOT IN ('common','rare','epic','legendary','mythic')
    OR p_drop_weight < 0 OR p_drop_weight > 100000
    OR (p_in_shop AND (p_coin_price IS NULL OR p_coin_price <= 0))
  THEN RAISE EXCEPTION 'invalid crate'; END IF;

  IF p_active AND p_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.loot_crate_rewards r
    LEFT JOIN public.cosmetics c ON c.id = r.cosmetic_id
    WHERE r.crate_type_id = p_id AND r.active
      AND (r.reward_type = 'coins' OR c.active)
  ) THEN RAISE EXCEPTION 'crate needs at least one active reward'; END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.loot_crate_types
      (slug, name, description, rarity, active, in_shop, coin_price, drop_weight, sort_order)
    VALUES
      (lower(trim(p_slug)), trim(p_name), COALESCE(p_description,''), p_rarity, false,
       p_in_shop, p_coin_price, p_drop_weight, p_sort_order)
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.loot_crate_types SET
      slug = lower(trim(p_slug)), name = trim(p_name), description = COALESCE(p_description,''),
      rarity = p_rarity, active = p_active, in_shop = p_in_shop, coin_price = p_coin_price,
      drop_weight = p_drop_weight, sort_order = p_sort_order, updated_at = now()
    WHERE id = p_id RETURNING id INTO v_id;
    IF v_id IS NULL THEN RAISE EXCEPTION 'crate not found'; END IF;
  END IF;

  INSERT INTO public.admin_logs(actor_id, action, details)
  VALUES (auth.uid(), 'loot_crate_saved', jsonb_build_object('crate_id', v_id, 'slug', p_slug));
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_save_loot_crate(uuid,text,text,text,text,boolean,boolean,integer,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_loot_crate(uuid,text,text,text,text,boolean,boolean,integer,integer,integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_save_loot_reward(
  p_id uuid, p_crate_type_id uuid, p_reward_type text, p_cosmetic_id uuid,
  p_coin_amount integer, p_weight integer, p_active boolean
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_weight < 1 OR p_weight > 100000 OR p_reward_type NOT IN ('cosmetic','coins')
    OR (p_reward_type = 'cosmetic' AND (p_cosmetic_id IS NULL OR p_coin_amount IS NOT NULL))
    OR (p_reward_type = 'coins' AND (p_cosmetic_id IS NOT NULL OR p_coin_amount IS NULL OR p_coin_amount < 1 OR p_coin_amount > 100000))
  THEN RAISE EXCEPTION 'invalid reward'; END IF;
  IF p_reward_type = 'cosmetic' AND NOT EXISTS (
    SELECT 1 FROM public.cosmetics WHERE id = p_cosmetic_id AND active
  ) THEN RAISE EXCEPTION 'cosmetic not found or inactive'; END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.loot_crate_rewards
      (crate_type_id, reward_type, cosmetic_id, coin_amount, weight, active)
    VALUES (p_crate_type_id, p_reward_type, p_cosmetic_id, p_coin_amount, p_weight, p_active)
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.loot_crate_rewards SET crate_type_id = p_crate_type_id,
      reward_type = p_reward_type, cosmetic_id = p_cosmetic_id, coin_amount = p_coin_amount,
      weight = p_weight, active = p_active
    WHERE id = p_id RETURNING id INTO v_id;
    IF v_id IS NULL THEN RAISE EXCEPTION 'reward not found'; END IF;
  END IF;

  UPDATE public.loot_crate_types t
  SET active = false, updated_at = now()
  WHERE t.id = p_crate_type_id
    AND NOT EXISTS (
      SELECT 1 FROM public.loot_crate_rewards r
      LEFT JOIN public.cosmetics c ON c.id = r.cosmetic_id
      WHERE r.crate_type_id = t.id AND r.active
        AND (r.reward_type = 'coins' OR c.active)
    );

  INSERT INTO public.admin_logs(actor_id, action, details)
  VALUES (auth.uid(), 'loot_reward_saved', jsonb_build_object('reward_id', v_id, 'crate_type_id', p_crate_type_id));
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_save_loot_reward(uuid,uuid,text,uuid,integer,integer,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_loot_reward(uuid,uuid,text,uuid,integer,integer,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_issue_loot_crate(p_user uuid, p_crate uuid, p_reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_user IS NULL OR p_reason IS NULL OR char_length(trim(p_reason)) < 3 OR char_length(p_reason) > 200 THEN
    RAISE EXCEPTION 'invalid grant';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user) THEN RAISE EXCEPTION 'user not found'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.loot_crate_types t
    WHERE t.id = p_crate AND t.active
      AND EXISTS (
        SELECT 1 FROM public.loot_crate_rewards r
        LEFT JOIN public.cosmetics co ON co.id = r.cosmetic_id
        WHERE r.crate_type_id = t.id AND r.active
          AND (r.reward_type = 'coins' OR co.active)
      )
  ) THEN RAISE EXCEPTION 'crate unavailable or without rewards'; END IF;

  INSERT INTO public.user_loot_crates(user_id, crate_type_id, source)
  VALUES (p_user, p_crate, 'admin') RETURNING id INTO v_id;

  INSERT INTO public.admin_logs(actor_id, action, target_user_id, details)
  VALUES (auth.uid(), 'loot_crate_granted', p_user,
    jsonb_build_object('crate_id', p_crate, 'reason', trim(p_reason)));
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_issue_loot_crate(uuid,uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_issue_loot_crate(uuid,uuid,text) TO authenticated;
