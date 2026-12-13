-- Only if migration 0051 is not already recorded. Does not raise catalog prices.
BEGIN;
LOCK TABLE drizzle.__drizzle_migrations IN EXCLUSIVE MODE;
DO $history$
BEGIN
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 51
     OR (SELECT max(created_at) FROM drizzle.__drizzle_migrations) <> 1797166194028
     OR EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash='9f43d80c7a44650c428a510602ad51fae17db141fb460f02b9695c938260aac7' OR created_at=1797166194029)
  THEN RAISE EXCEPTION 'Migration history differs; stop and verify before applying'; END IF;
END
$history$;
-- Stage 1: snapshot contracted prices without changing the public catalog.
LOCK TABLE public.subscription_plans IN SHARE ROW EXCLUSIVE MODE;
--> statement-breakpoint
LOCK TABLE public.subscriptions IN ACCESS EXCLUSIVE MODE;
--> statement-breakpoint
DO $guard$
BEGIN
  IF (SELECT price_cents FROM public.subscription_plans WHERE id='eternal') IS DISTINCT FROM 500
     OR (SELECT price_cents FROM public.subscription_plans WHERE id='eternal_sunshine') IS DISTINCT FROM 1000
     OR EXISTS (SELECT 1 FROM public.subscriptions WHERE provider='asaas' AND plan NOT IN ('eternal','eternal_sunshine'))
     OR EXISTS (
       SELECT 1 FROM public.payments p JOIN public.subscriptions s ON s.id=p.subscription_id
       WHERE s.provider='asaas' AND p.provider='asaas'
       AND p.amount_cents IS DISTINCT FROM CASE s.plan WHEN 'eternal' THEN 500 WHEN 'eternal_sunshine' THEN 1000 END
     )
  THEN RAISE EXCEPTION 'Historical prices require reconciliation; no changes applied'; END IF;
END
$guard$;
--> statement-breakpoint
ALTER TABLE public.subscriptions ADD COLUMN contract_price_cents integer;
--> statement-breakpoint
UPDATE public.subscriptions
SET contract_price_cents = CASE plan WHEN 'eternal' THEN 500 WHEN 'eternal_sunshine' THEN 1000 END
WHERE provider='asaas';
--> statement-breakpoint
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_contract_price_valid
CHECK (
  (provider='asaas' AND plan IN ('eternal','eternal_sunshine') AND contract_price_cents IS NOT NULL AND contract_price_cents > 0)
  OR (provider<>'asaas' AND contract_price_cents IS NULL)
);
--> statement-breakpoint
CREATE FUNCTION public.capture_subscription_contract_price()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE catalog_amount integer;
BEGIN
  IF TG_OP='INSERT' THEN
    IF NEW.provider='asaas' THEN
      SELECT price_cents INTO catalog_amount FROM public.subscription_plans WHERE id::text=NEW.plan::text;
      IF NEW.plan NOT IN ('eternal','eternal_sunshine') OR catalog_amount IS NULL OR catalog_amount<=0 THEN
        RAISE EXCEPTION 'Invalid production subscription price';
      END IF;
      IF NEW.contract_price_cents IS NOT NULL AND NEW.contract_price_cents IS DISTINCT FROM catalog_amount THEN
        RAISE EXCEPTION 'Subscription price quote mismatch';
      END IF;
      NEW.contract_price_cents := catalog_amount;
    END IF;
  ELSIF OLD.provider='asaas' OR NEW.provider='asaas' THEN
    IF NEW.contract_price_cents IS DISTINCT FROM OLD.contract_price_cents
       OR NEW.plan IS DISTINCT FROM OLD.plan OR NEW.provider IS DISTINCT FROM OLD.provider THEN
      RAISE EXCEPTION 'Contracted subscription terms cannot be changed in place';
    END IF;
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.capture_subscription_contract_price() FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.capture_subscription_contract_price() TO service_role;
--> statement-breakpoint
CREATE TRIGGER subscription_contract_price_before_write
BEFORE INSERT OR UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.capture_subscription_contract_price();

INSERT INTO drizzle.__drizzle_migrations (hash,created_at)
VALUES ('9f43d80c7a44650c428a510602ad51fae17db141fb460f02b9695c938260aac7',1797166194029);
NOTIFY pgrst, 'reload schema';
COMMIT;
