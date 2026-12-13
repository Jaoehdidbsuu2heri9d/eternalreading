ALTER POLICY faction_seasons_read_authenticated ON public.faction_seasons
  TO authenticated
  USING (
    status IN ('active', 'completed')
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    OR (SELECT public.has_role((SELECT auth.uid()), 'owner'::public.app_role))
  );