-- Keep the existing private bucket and the ownership rules for static photos.
UPDATE storage.buckets SET allowed_mime_types = array_append(allowed_mime_types, 'image/gif')
WHERE id = 'avatars' AND allowed_mime_types IS NOT NULL AND NOT ('image/gif' = ANY(allowed_mime_types));
--> statement-breakpoint
ALTER POLICY "avatars insert own" ON storage.objects WITH CHECK (
  bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND (
    (lower(storage.extension(name)) IN ('jpg','jpeg','png','webp')
      AND lower(coalesce(metadata->>'mimetype','')) <> 'image/gif')
    OR (storage.extension(name) = 'gif' AND coalesce(metadata->>'mimetype','image/gif') = 'image/gif'
      AND coalesce((metadata->>'size')::bigint,0) <= 2097152
      AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.plan IN ('eternal','eternal_sunshine')))
  )
);
--> statement-breakpoint
ALTER POLICY "avatars update own" ON storage.objects WITH CHECK (
  bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND (
    (lower(storage.extension(name)) IN ('jpg','jpeg','png','webp')
      AND lower(coalesce(metadata->>'mimetype','')) <> 'image/gif')
    OR (storage.extension(name) = 'gif' AND metadata->>'mimetype' = 'image/gif'
      AND (metadata->>'size')::bigint BETWEEN 1 AND 2097152
      AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.plan IN ('eternal','eternal_sunshine')))
  )
);
--> statement-breakpoint
-- Runs after profiles_protect so that plan and owner have their authoritative values.
CREATE FUNCTION public.guard_gif_avatar() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.avatar_path IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.avatar_path IS NOT DISTINCT FROM OLD.avatar_path THEN
    IF OLD.plan IN ('eternal','eternal_sunshine') AND NEW.plan = 'free' AND NEW.avatar_path ~ '[.]gif$' THEN
      NEW.avatar_path := NEW.avatar_path || '.png';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.avatar_path !~* '[.]gif$' THEN
    IF NEW.avatar_path !~* '[.](png|jpe?g|webp)$' OR NEW.avatar_path LIKE '%..%' OR NEW.avatar_path ~ '[%?#]' THEN
      RAISE EXCEPTION 'invalid avatar path';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.plan IS NULL OR NEW.plan NOT IN ('eternal','eternal_sunshine') THEN
    RAISE EXCEPTION 'plan required';
  END IF;
  IF NEW.avatar_path !~ ('^' || NEW.id::text || '/[0-9]+[.]gif$')
    OR NOT EXISTS (SELECT FROM storage.objects WHERE bucket_id = 'avatars' AND name = NEW.avatar_path
      AND metadata->>'mimetype' = 'image/gif' AND (metadata->>'size')::bigint BETWEEN 1 AND 2097152)
    OR NOT EXISTS (SELECT FROM storage.objects WHERE bucket_id = 'avatars' AND name = NEW.avatar_path || '.png'
      AND metadata->>'mimetype' = 'image/png' AND (metadata->>'size')::bigint BETWEEN 1 AND 2097152)
  THEN RAISE EXCEPTION 'invalid GIF or missing preview'; END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.guard_gif_avatar() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TRIGGER zz_avatar_guard BEFORE INSERT OR UPDATE OF avatar_path, plan ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_gif_avatar();
