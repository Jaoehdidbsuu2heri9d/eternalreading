-- Only the trusted auth provider can mark a new identity as Google.
CREATE FUNCTION public.require_google_invite() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users u WHERE u.id=NEW.id
    AND u.raw_app_meta_data->>'provider'='google')
    AND NOT EXISTS (SELECT 1 FROM public.invite_code_uses i WHERE i.user_id=NEW.id)
  THEN
    RAISE EXCEPTION 'google_invite_required' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.require_google_invite() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER require_google_invite BEFORE INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.require_google_invite();
--> statement-breakpoint
-- Anonymous callers only learn that the invitation guard is installed.
CREATE FUNCTION public.google_login_state() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN 'ready'
    WHEN EXISTS (SELECT 1 FROM public.profiles p WHERE p.id=auth.uid()) THEN 'member'
    WHEN EXISTS (SELECT 1 FROM public.invite_code_uses i WHERE i.user_id=auth.uid()) THEN 'redeemed'
    ELSE 'invite'
  END
$$;
REVOKE ALL ON FUNCTION public.google_login_state() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.google_login_state() TO anon, authenticated;
