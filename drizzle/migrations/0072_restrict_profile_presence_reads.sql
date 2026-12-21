ALTER POLICY presence_read ON public.profile_presence
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'owner'::public.app_role))
);

CREATE FUNCTION public.profile_presence_by_id(p_user uuid)
RETURNS TABLE(styles text[], palette text, melody text, favorite uuid, spotlight text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT pp.styles, pp.palette, pp.melody, pp.favorite, pp.spotlight
  FROM public.profile_presence pp
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND pp.user_id = p_user
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_user)
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.profile_presence_by_id(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.profile_presence_by_id(uuid) TO authenticated;
COMMENT ON FUNCTION public.profile_presence_by_id(uuid) IS 'Authenticated single-profile display choices; no bulk presence listing or user identifiers.';