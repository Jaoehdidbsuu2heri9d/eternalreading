ALTER POLICY site_event_themes_public_read ON public.site_event_themes
  USING (
    status IN ('active', 'scheduled')
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at > now())
  );

CREATE POLICY site_event_themes_owner_read ON public.site_event_themes
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'owner'::public.app_role)));

COMMENT ON POLICY site_event_themes_public_read ON public.site_event_themes IS
  'Only currently displayable event themes are public; drafts, archived, future and expired events remain owner-only.';