CREATE UNIQUE INDEX subscriptions_one_live_pending ON public.subscriptions(user_id) WHERE provider = 'asaas' AND status = 'pending';

CREATE OR REPLACE FUNCTION public.apply_verified_asaas_payment(p_subscription uuid, p_event_id text, p_payment jsonb)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.subscriptions%ROWTYPE; event_row public.payment_events%ROWTYPE; payment_status text := p_payment->>'status'; period_end timestamptz;
BEGIN
  SELECT * INTO s FROM public.subscriptions WHERE id = p_subscription AND provider = 'asaas' FOR UPDATE;
  IF NOT FOUND THEN RETURN 'ignored'; END IF;
  INSERT INTO public.payment_events(provider,event_id,event_type,payload) VALUES ('asaas',p_event_id,'VERIFIED_PAYMENT',p_payment) ON CONFLICT(provider,event_id) DO NOTHING;
  SELECT * INTO event_row FROM public.payment_events WHERE provider='asaas' AND event_id=p_event_id FOR UPDATE;
  IF event_row.processed THEN RETURN 'duplicate'; END IF;
  INSERT INTO public.payments(user_id,subscription_id,provider,external_id,amount_cents,status,billing_type,due_date,paid_at,invoice_url)
  VALUES(s.user_id,s.id,'asaas',p_payment->>'id',round(coalesce(p_payment->>'originalValue',p_payment->>'value')::numeric * 100)::integer,payment_status,p_payment->>'billingType',(p_payment->>'dueDate')::date,CASE WHEN payment_status IN ('RECEIVED','CONFIRMED','RECEIVED_IN_CASH','AWAITING_CHARGEBACK_REVERSAL') THEN now() ELSE NULL END,p_payment->>'invoiceUrl')
  ON CONFLICT(provider,external_id) DO UPDATE SET status=excluded.status,paid_at=excluded.paid_at;
  IF payment_status IN ('RECEIVED','CONFIRMED','RECEIVED_IN_CASH','AWAITING_CHARGEBACK_REVERSAL') THEN
    period_end := (((p_payment->>'dueDate')::date + interval '1 month')::timestamp AT TIME ZONE 'America/Sao_Paulo');
    UPDATE public.subscriptions SET current_period_end=greatest(current_period_end,period_end),status=CASE WHEN cancel_at_period_end THEN 'canceled' ELSE 'active' END,started_at=coalesce(started_at,now()),next_due_date=greatest(next_due_date,(period_end AT TIME ZONE 'America/Sao_Paulo')::date) WHERE id=s.id;
  ELSIF payment_status='REFUNDED' THEN
    UPDATE public.subscriptions SET status='expired',current_period_end=now() WHERE id=s.id;
  ELSIF payment_status IN ('CHARGEBACK_REQUESTED','CHARGEBACK_DISPUTE') THEN
    UPDATE public.subscriptions SET status='paused' WHERE id=s.id;
  ELSIF payment_status='OVERDUE' AND s.status='active' THEN
    UPDATE public.subscriptions SET status='past_due' WHERE id=s.id;
  END IF;
  PERFORM public.sync_profile_plan(s.user_id);
  UPDATE public.payment_events SET processed=true,error=NULL WHERE id=event_row.id;
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION public.apply_verified_asaas_payment(uuid,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.apply_verified_asaas_payment(uuid,text,jsonb) TO service_role;