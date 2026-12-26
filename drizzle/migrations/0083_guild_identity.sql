ALTER TABLE public.factions ADD COLUMN guild_style jsonb NOT NULL DEFAULT '{}'::jsonb;
--> statement-breakpoint
-- Reuse the existing membership, moderation and creation checks in the same transaction.
CREATE FUNCTION public.guild_design(p_action text,p_slug text,p_data jsonb DEFAULT '{}')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  result text;
  slogan text := btrim(coalesce(p_data->>'motto',''));
BEGIN
  IF coalesce(p_action,'') NOT IN ('create','edit')
    OR coalesce(p_data->>'icon','') NOT IN ('flame','moon','portal','raven','crown','sword','snow','cat','ghost','gem','feather','skull','sun','zap','eye','mountain','paw','leaf')
    OR coalesce(p_data->>'shape','') NOT IN ('shield','diamond','circle','hex')
    OR coalesce(p_data->>'font','') NOT IN ('royal','modern','mono')
    OR coalesce(p_data->>'finish','') NOT IN ('glass','foil','ink')
    OR coalesce(p_data->>'pattern','') NOT IN ('plain','stars','rays','weave')
    OR coalesce(p_data->>'secondary','') !~ '^#[0-9a-fA-F]{6}$'
    OR length(slogan)>70 OR slogan ~ '[[:cntrl:]]'
  THEN RAISE EXCEPTION 'Confira o brasão, as cores e o lema da guilda.'; END IF;

  result := public.guild_action(p_action,p_slug,p_data);
  UPDATE public.factions f SET
    guild_style=jsonb_build_object('icon',p_data->>'icon','shape',p_data->>'shape',
      'font',p_data->>'font','finish',p_data->>'finish','pattern',p_data->>'pattern',
      'secondary',p_data->>'secondary'),
    motto=coalesce(nullif(slogan,''),'['||f.guild_tag||'] · '||f.name)
  FROM public.user_factions u
  WHERE u.user_id=auth.uid() AND u.guild_role IN ('founder','deputy')
    AND f.slug=u.faction_slug AND NOT f.official AND f.active
    AND (p_action='create' OR f.slug=p_slug);
  IF NOT FOUND THEN RAISE EXCEPTION 'Sem permissão para personalizar esta guilda.'; END IF;
  RETURN result;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.guild_design(text,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_design(text,text,jsonb) TO authenticated;
--> statement-breakpoint
DROP FUNCTION public.guild_badges(uuid[]);
CREATE FUNCTION public.guild_badges(p_users uuid[])
RETURNS TABLE(person uuid,tag text,color text,role_name text,lvl integer,emblem text,guild_style jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT u.user_id,f.guild_tag,f.accent_color,u.guild_role,least(50,1+f.guild_xp/500)::integer,
    f.emblem,f.guild_style
  FROM public.user_factions u JOIN public.factions f ON f.slug=u.faction_slug
  WHERE auth.uid() IS NOT NULL AND f.active AND u.user_id=ANY(p_users[1:200])
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.guild_badges(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guild_badges(uuid[]) TO authenticated;
