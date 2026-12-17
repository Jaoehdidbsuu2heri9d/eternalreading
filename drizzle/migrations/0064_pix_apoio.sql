-- Old rows and legacy callbacks stay on 'asaas' (Sandbox). Live writes must opt in.
ALTER TABLE public.donations
  ADD COLUMN external_customer_id text,
  DROP CONSTRAINT donations_provider_check,
  ADD CONSTRAINT donations_provider_check CHECK (provider IN ('asaas','asaas_live')),
  ADD CONSTRAINT donations_live_binding CHECK (provider <> 'asaas_live' OR
    ((external_customer_id IS NOT NULL AND external_customer_id <> '' OR
      (status IN ('pending','failed') AND external_id IS NULL)) AND
     (status <> 'confirmed' OR (external_id IS NOT NULL AND confirmed_at IS NOT NULL))));
COMMENT ON TABLE public.donations IS 'One-time Pix. asaas = historical Sandbox, asaas_live = verified production connector.';
CREATE UNIQUE INDEX donations_pending_live ON public.donations(user_id, amount_cents)
  WHERE provider = 'asaas_live' AND status = 'pending';
--> statement-breakpoint
-- Only server-fetched payment snapshots. Lock before journaling so retries and
-- out-of-order responses cannot undo a refund or mark the same donation twice.
CREATE FUNCTION public.apply_verified_donation(p_event_id text, p_payment jsonb)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  d public.donations%ROWTYPE;
  pid text := p_payment->>'id';
  ref text := p_payment->>'externalReference';
  state text := p_payment->>'status';
  next_status text;
BEGIN
  IF ref IS NULL OR ref !~ '^donation:[0-9a-f-]{36}$' OR pid IS NULL OR pid !~ '^pay_[a-zA-Z0-9_]+$'
     OR COALESCE(p_event_id,'') = '' THEN RAISE EXCEPTION 'Invalid donation reference'; END IF;
  SELECT * INTO STRICT d FROM public.donations
    WHERE id = substr(ref,10)::uuid AND provider = 'asaas_live' FOR UPDATE;
  IF d.external_customer_id IS NULL OR d.external_customer_id IS DISTINCT FROM (p_payment->>'customer')
     OR (d.external_id IS NOT NULL AND d.external_id <> pid)
     OR (p_payment->>'subscription') IS NOT NULL OR (p_payment->>'billingType') IS DISTINCT FROM 'PIX'
     OR (p_payment->>'value')::numeric * 100 IS DISTINCT FROM d.amount_cents
     OR COALESCE(p_payment->>'originalValue',p_payment->>'value')::numeric * 100 IS DISTINCT FROM d.amount_cents
  THEN RAISE EXCEPTION 'Donation payment mismatch'; END IF;

  next_status := CASE
    WHEN d.status = 'refunded' OR state IN ('REFUNDED','REFUND_REQUESTED','REFUND_IN_PROGRESS',
      'CHARGEBACK_REQUESTED','CHARGEBACK_DISPUTE','AWAITING_CHARGEBACK_REVERSAL') OR p_payment->>'partialRefund' = 'true' THEN 'refunded'
    WHEN d.status = 'canceled' OR p_payment->>'deleted' = 'true' OR state = 'DELETED' THEN 'canceled'
    WHEN state IN ('CONFIRMED','RECEIVED') THEN 'confirmed'
    WHEN d.status = 'confirmed' THEN 'confirmed'
    WHEN state = 'OVERDUE' THEN 'overdue'
    ELSE d.status END;

  INSERT INTO public.payment_events(provider,event_id,event_type,payload,processed)
  VALUES ('asaas_live', p_event_id, 'DONATION_' || state,
    jsonb_build_object('donation',d.id,'payment',pid,'status',state),true)
  ON CONFLICT (provider,event_id) DO NOTHING;
  IF NOT FOUND THEN RETURN d.status; END IF;
  UPDATE public.donations SET external_id = pid, status = next_status, updated_at = now(),
    confirmed_at = CASE WHEN next_status='confirmed' THEN COALESCE(confirmed_at,now()) ELSE confirmed_at END
    WHERE id = d.id;
  RETURN next_status;
END $$;
REVOKE ALL ON FUNCTION public.apply_verified_donation(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.apply_verified_donation(text,jsonb) TO service_role;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.hall_of_fame(p_limit integer DEFAULT 100)
RETURNS TABLE(
  rank_position bigint, user_id uuid, username text, display_name text,
  avatar_url text, avatar_path text, level_slug text, level_name text,
  level_color text, level_icon text, donation_count bigint,
  recognition_source text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH paid AS (
    SELECT d.user_id, count(*)::bigint AS donation_count, sum(d.amount_cents)::bigint AS total
    FROM public.donations d WHERE d.provider = 'asaas_live' AND d.status = 'confirmed'
    GROUP BY d.user_id
  ),
  eligible AS (
    SELECT p.id AS user_id,p.username,p.display_name,p.avatar_url,p.avatar_path,
           COALESCE(d.donation_count,0)::bigint AS donation_count,
           COALESCE(d.total,0)::bigint AS total,
           g.level_slug AS manually_granted_slug
    FROM public.profiles p
    JOIN public.supporter_preferences pref ON pref.user_id = p.id AND pref.show_on_hall = true
    LEFT JOIN paid d ON d.user_id = p.id
    LEFT JOIN public.supporter_manual_grants g
      ON g.user_id = p.id AND g.revoked_at IS NULL
    WHERE d.user_id IS NOT NULL OR g.user_id IS NOT NULL
  ),
  results AS (
    SELECT e.*, lvl.slug AS level_slug,lvl.name AS level_name,
           lvl.color AS level_color,lvl.icon AS level_icon,
           lvl.minimum_cents AS level_min,
           CASE WHEN ml.minimum_cents IS NOT NULL
                       AND ml.minimum_cents >= COALESCE(pl.minimum_cents, 0)
                THEN 'manual'::text ELSE 'payment'::text END AS recognition_source
    FROM eligible e
    LEFT JOIN public.supporter_levels ml
      ON ml.slug = e.manually_granted_slug AND ml.active = true
    LEFT JOIN LATERAL (
      SELECT s.minimum_cents FROM public.supporter_levels s
      WHERE s.active AND s.minimum_cents <= e.total
      ORDER BY s.minimum_cents DESC LIMIT 1
    ) pl ON true
    JOIN LATERAL (
      SELECT s.slug,s.name,s.color,s.icon,s.minimum_cents FROM public.supporter_levels s
      WHERE s.active
        AND (s.minimum_cents <= e.total OR s.slug = e.manually_granted_slug)
      ORDER BY s.minimum_cents DESC LIMIT 1
    ) lvl ON true
  ),
  numbered AS (
    SELECT row_number() OVER (
      ORDER BY r.level_min DESC, r.total DESC, r.donation_count DESC, r.username
    ) AS rank_position, r.* FROM results r
  )
  SELECT n.rank_position,n.user_id,n.username,n.display_name,
         n.avatar_url,n.avatar_path,n.level_slug,n.level_name,
         n.level_color,n.level_icon,n.donation_count,n.recognition_source
  FROM numbered n ORDER BY n.rank_position
  LIMIT LEAST(GREATEST(COALESCE(p_limit,100),1),100);
$$;
REVOKE ALL ON FUNCTION public.hall_of_fame(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hall_of_fame(integer) TO authenticated;
