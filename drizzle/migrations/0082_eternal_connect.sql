-- Only reader invitations carry a sponsor. Administrative codes stay independent.
ALTER TABLE public.invite_codes ADD COLUMN connect_owner uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX connect_uses_by_code ON public.invite_code_uses(invite_code_id);
CREATE INDEX connect_read_time ON public.chapter_reads(user_id,read_at);

INSERT INTO public.cosmetic_collections(slug,name,description,category,accent,secondary,active,sort,required_slots)
VALUES ('connect-orbit','Órbita Celeste','Relíquias exclusivas de quem apresenta a Eternal a novos leitores.',
 'original','#78f2ef','#6844dd',true,3,ARRAY['title','frame','banner','effect']);
INSERT INTO public.cosmetics(slug,collection_slug,name,description,kind,rarity,preview,animation,frame_category,
 coin_price,effect,sort,required_level,required_plan,active,in_shop,availability,after_event,keep_after_plan)
SELECT 'connect-orbit-'||slot,'connect-orbit',label,'Eternal Connect · '||goal||' indicações ativas',
 slot,tier,paint,motion,CASE WHEN slot='frame' THEN 'fantasia' END,NULL,
 CASE WHEN slot='effect' THEN '{"style":"starfall","speed":1,"intensity":0.8,"size":1}'::jsonb ELSE '{}'::jsonb END,
 1030+goal,1,'free',true,false,'exclusive','keep',true
FROM (VALUES
 (1,'title','Guia das Estrelas','rare','#89ffed','shimmer'),
 (3,'frame','Órbita Gêmea','epic','#74f9ee','spin'),
 (5,'banner','Ponte de Andrômeda','legendary','linear-gradient(135deg,#070c24,#553dba,#168792)','drift'),
 (10,'effect','Chuva de Perseidas','mythic','linear-gradient(135deg,#79ffec,#a378ff)','drift')
) AS prizes(goal,slot,label,tier,paint,motion);

-- Do not persist copies of login addresses. Normalize common aliases only inside the ranking.
CREATE FUNCTION public.connect_identity(address text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
 SELECT CASE WHEN host IN ('gmail.com','googlemail.com') THEN replace(localpart,'.','')||'@gmail.com'
             ELSE localpart||'@'||host END
 FROM (SELECT split_part(split_part(lower(address),'@',1),'+',1) localpart,
              split_part(lower(address),'@',2) host) s
$$;
REVOKE ALL ON FUNCTION public.connect_identity(text) FROM PUBLIC,anon,authenticated;

-- The existing redemption is unique per account. Read only completed chapters after redemption.
-- Limit both index scans per guest, without adding a trigger to the reading path.
CREATE FUNCTION public.connect_scores() RETURNS TABLE(owner_id uuid,active_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH qualified AS (
   SELECT DISTINCT ON (public.connect_identity(g.email)) c.connect_owner
   FROM public.invite_codes c
   JOIN public.invite_code_uses i ON i.invite_code_id=c.id
   JOIN auth.users g ON g.id=i.user_id
   JOIN auth.users s ON s.id=c.connect_owner
   JOIN public.profiles p ON p.id=g.id
   WHERE c.connect_owner IS NOT NULL AND c.active AND s.id<>g.id
    AND g.created_at>=c.created_at AND i.used_at BETWEEN g.created_at AND g.created_at+interval '48 hours'
    AND g.created_at<=now()-interval '48 hours'
    AND g.email_confirmed_at IS NOT NULL AND s.email_confirmed_at IS NOT NULL
    AND (g.banned_until IS NULL OR g.banned_until<=now()) AND (s.banned_until IS NULL OR s.banned_until<=now())
    AND public.connect_identity(g.email)<>public.connect_identity(s.email)
    AND EXISTS (SELECT FROM public.chapter_reads r WHERE r.user_id=g.id AND r.read_at>=i.used_at LIMIT 1 OFFSET 4)
    AND EXISTS (SELECT DISTINCT r.read_on FROM public.chapter_reads r WHERE r.user_id=g.id
         AND r.read_at>=i.used_at ORDER BY r.read_on LIMIT 1 OFFSET 2)
   ORDER BY public.connect_identity(g.email),i.used_at,g.id
 )
 SELECT connect_owner,count(*) FROM qualified GROUP BY connect_owner
$$;
REVOKE ALL ON FUNCTION public.connect_scores() FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.eternal_connect(milestone integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 u uuid:=auth.uid(); invitation public.invite_codes; total bigint; board jsonb; rewards jsonb;
 prize record; receipt text:='connect-v1:'||u::text||':';
BEGIN
 IF u IS NULL OR NOT EXISTS(SELECT FROM public.profiles WHERE id=u) THEN RAISE EXCEPTION 'Perfil obrigatório.';END IF;
 IF NOT EXISTS(SELECT FROM auth.users WHERE id=u AND email_confirmed_at IS NOT NULL
    AND email IS NOT NULL AND (banned_until IS NULL OR banned_until<=now())) THEN
   RAISE EXCEPTION 'Confirme seu e-mail para participar.';
 END IF;
 IF milestone IS NULL OR milestone NOT IN (0,1,3,5,10) THEN RAISE EXCEPTION 'Meta inválida.';END IF;
 SELECT * INTO invitation FROM public.invite_codes WHERE connect_owner=u;
 IF NOT FOUND THEN
   INSERT INTO public.invite_codes(code,max_uses,created_by,connect_owner)
    VALUES ('EC-'||upper(left(replace(gen_random_uuid()::text,'-',''),12)),1000,u,u)
    ON CONFLICT (connect_owner) DO NOTHING;
   SELECT * INTO STRICT invitation FROM public.invite_codes WHERE connect_owner=u;
 END IF;
 WITH scores AS MATERIALIZED (SELECT * FROM public.connect_scores()),
 leaders AS (SELECT p.username,s.active_count FROM scores s JOIN public.profiles p ON p.id=s.owner_id
             ORDER BY s.active_count DESC,p.username LIMIT 20)
 SELECT coalesce((SELECT active_count FROM scores WHERE owner_id=u),0),
        coalesce((SELECT jsonb_agg(l ORDER BY l.active_count DESC,l.username) FROM leaders l),'[]'::jsonb)
 INTO total,board;

 FOR prize IN SELECT * FROM (VALUES (1,5,'title'),(3,15,'frame'),(5,25,'banner'),(10,50,'effect')) p(goal,amount,slot)
 LOOP
   IF milestone=prize.goal THEN
     PERFORM FROM public.profiles WHERE id=u FOR UPDATE;
     IF total<milestone THEN RAISE EXCEPTION 'Meta ainda não atingida.';END IF;
     IF EXISTS(SELECT FROM public.coin_transactions WHERE ref=receipt||milestone) THEN RAISE EXCEPTION 'Meta já resgatada.';END IF;
     INSERT INTO public.user_cosmetics(user_id,cosmetic_id,equipped,source)
      SELECT u,id,false,'eternal_connect' FROM public.cosmetics
       WHERE slug='connect-orbit-'||prize.slot AND collection_slug='connect-orbit' AND kind=prize.slot
         AND active AND availability='exclusive' AND NOT in_shop AND coin_price IS NULL
      ON CONFLICT(user_id,cosmetic_id) DO NOTHING;
     IF NOT FOUND AND NOT EXISTS(SELECT FROM public.user_cosmetics a JOIN public.cosmetics c ON c.id=a.cosmetic_id
        WHERE a.user_id=u AND c.slug='connect-orbit-'||prize.slot) THEN RAISE EXCEPTION 'Item indisponível.';END IF;
     PERFORM public.coins_apply(u,prize.amount,'event','Eternal Connect · '||milestone,receipt||milestone,NULL,NULL);
   END IF;
   rewards:=coalesce(rewards,'[]'::jsonb)||jsonb_build_object('goal',prize.goal,'coins',prize.amount,
      'name',(SELECT name FROM public.cosmetics WHERE slug='connect-orbit-'||prize.slot),
      'claimed',EXISTS(SELECT FROM public.coin_transactions WHERE ref=receipt||prize.goal));
 END LOOP;
 RETURN jsonb_build_object('code',invitation.code,'enabled',invitation.active AND invitation.uses<invitation.max_uses
    AND (invitation.expires_at IS NULL OR invitation.expires_at>now()),'invited',invitation.uses,
    'active',total,'leaders',board,'rewards',rewards);
END $$;
REVOKE ALL ON FUNCTION public.eternal_connect(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.eternal_connect(integer) TO authenticated;
