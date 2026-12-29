-- Preferences stay private and survive a pause. The active entitlement is
-- checked on both paths, never derived from the cached profiles.plan.
ALTER TABLE public.premium_preferences
 ADD COLUMN member_frame text NOT NULL DEFAULT 'auto',
 ADD COLUMN member_nick text NOT NULL DEFAULT 'auto',
 ADD COLUMN member_emblem text NOT NULL DEFAULT 'auto';
--> statement-breakpoint
CREATE FUNCTION public.member_style_allowed(tier text, choice text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT coalesce(choice IN ('auto','off') OR
  (tier IN ('eternal','eternal_sunshine') AND choice IN ('royal','abyss','aurora')) OR
  (tier='eternal_sunshine' AND choice IN ('sunshine','eclipse','celestial')), false)
$$;
REVOKE ALL ON FUNCTION public.member_style_allowed(text,text) FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
CREATE FUNCTION public.save_member_signature(p_frame text,p_nick text,p_emblem text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); tier text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Perfil não encontrado.'; END IF;
 tier:=public.premium_access_for(u)->>'plan';
 IF tier IS NULL OR tier NOT IN ('eternal','eternal_sunshine') OR
    NOT public.member_style_allowed(tier,p_frame) OR
    NOT public.member_style_allowed(tier,p_nick) OR
    NOT public.member_style_allowed(tier,p_emblem)
 THEN RAISE EXCEPTION 'Visual indisponível para esta assinatura.'; END IF;
 INSERT INTO public.premium_preferences(user_id,member_frame,member_nick,member_emblem)
 VALUES (u,p_frame,p_nick,p_emblem)
 ON CONFLICT(user_id) DO UPDATE SET member_frame=excluded.member_frame,
   member_nick=excluded.member_nick,member_emblem=excluded.member_emblem,updated_at=now();
END $$;
REVOKE ALL ON FUNCTION public.save_member_signature(text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_member_signature(text,text,text) TO authenticated;
--> statement-breakpoint
-- Extend the existing batched identity lookup without exposing billing or
-- disclosing a former member's saved selections.
ALTER FUNCTION public.premium_public_identity(uuid[]) RENAME TO premium_identity_base;
REVOKE ALL ON FUNCTION public.premium_identity_base(uuid[]) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.premium_public_identity(p_ids uuid[])
RETURNS TABLE(user_id uuid,plan text,loyalty_name text,loyalty_months integer,
 member_frame text,member_nick text,member_emblem text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT b.*,
  CASE WHEN public.member_style_allowed(b.plan,p.member_frame) THEN p.member_frame ELSE 'auto' END,
  CASE WHEN public.member_style_allowed(b.plan,p.member_nick) THEN p.member_nick ELSE 'auto' END,
  CASE WHEN public.member_style_allowed(b.plan,p.member_emblem) THEN p.member_emblem ELSE 'auto' END
 FROM public.premium_identity_base(p_ids) b LEFT JOIN public.premium_preferences p
  ON p.user_id=b.user_id AND b.plan IN ('eternal','eternal_sunshine')
$$;
REVOKE ALL ON FUNCTION public.premium_public_identity(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.premium_public_identity(uuid[]) TO authenticated;
