-- Reading activity is private unless the reader explicitly opts in.
-- Optional editorial assets. Only the backend can publish them.
CREATE TABLE public.home_features (
  manga_id uuid PRIMARY KEY REFERENCES public.manga(id) ON DELETE CASCADE,
  trailer text CHECK (trailer ~ '^https://(www[.])?(youtube[.]com/|youtu[.]be/|vimeo[.]com/)'),
  art text CHECK (art ~ '^/api/public/media/'),
  exclusive boolean NOT NULL DEFAULT false
);
ALTER TABLE public.home_features ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.home_features FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.home_features TO service_role;
CREATE TABLE public.home_sharing (
  reader uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  since timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.home_sharing ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.home_sharing FROM PUBLIC, anon, authenticated;
CREATE INDEX home_recent_reads ON public.chapter_reads(read_at, manga_id);
CREATE FUNCTION public.home_share(enabled boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL OR enabled IS NULL THEN RAISE EXCEPTION 'invalid request'; END IF;
  IF enabled THEN
    INSERT INTO public.home_sharing(reader) VALUES(auth.uid()) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.home_sharing WHERE reader=auth.uid();
  END IF;
  RETURN enabled;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.home_overview() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
WITH me AS (SELECT auth.uid() AS uid),
visible AS MATERIALIZED (
 SELECT c.id,c.manga_id,c.number,c.published_at
 FROM public.chapters c JOIN public.manga m ON m.id=c.manga_id
 WHERE m.published AND m.deleted_at IS NULL AND c.status='published'
   AND c.published_at<=now() AND c.deleted_at IS NULL
   AND EXISTS(SELECT 1 FROM public.chapter_pages p WHERE p.chapter_id=c.id)
), growth AS (
 SELECT v.manga_id, count(*) FILTER(WHERE r.read_at>=now()-interval '24 hours')
   -count(*) FILTER(WHERE r.read_at<now()-interval '24 hours') AS gain
 FROM public.chapter_reads r JOIN visible v ON v.id=r.chapter_id
 WHERE r.read_at>=now()-interval '48 hours' AND r.read_at<=now() GROUP BY v.manga_id
), last_read AS (
 SELECT DISTINCT ON (h.manga_id) h.manga_id,h.read_at,v.number
 FROM public.reading_history h JOIN visible v ON v.id=h.chapter_id
 WHERE h.user_id=(SELECT uid FROM me) ORDER BY h.manga_id,h.read_at DESC
), ratings AS (
 SELECT manga_id,round(avg(rating),2) AS score FROM public.library_entries
 WHERE rating IS NOT NULL GROUP BY manga_id HAVING count(*)>=3
), friends AS (
 SELECT s.reader,greatest(s.since,l.friends_since,now()-interval '7 days') AS start_at
 FROM public.peer_links l CROSS JOIN me JOIN public.home_sharing s ON true
 WHERE me.uid IN(l.a,l.b) AND s.reader=CASE WHEN l.a=me.uid THEN l.b ELSE l.a END
 AND l.thread IS NOT NULL AND l.friends_since IS NOT NULL AND NOT l.block_a AND NOT l.block_b
)
SELECT jsonb_build_object(
 'sharing',EXISTS(SELECT FROM public.home_sharing WHERE reader=me.uid),
 'crates',(SELECT count(*) FROM public.user_loot_crates c WHERE c.user_id=me.uid
   AND NOT EXISTS(SELECT FROM public.loot_openings o WHERE o.crate_id=c.id)),
 'works',(SELECT coalesce(jsonb_object_agg(x.manga_id,to_jsonb(x)-'manga_id'),'{}') FROM (
   SELECT v.manga_id,max(a.art) AS art,max(a.trailer) AS trailer,coalesce(bool_or(a.exclusive),false) AS exclusive,count(*) AS total,min(v.number) AS first,
    min(v.number) FILTER(WHERE v.number>h.number) AS next,
    count(*) FILTER(WHERE v.published_at>h.read_at AND v.number>h.number) AS fresh,
    min(v.published_at) AS debut,coalesce(max(g.gain),0) AS gain,max(t.score) AS score
   FROM visible v LEFT JOIN public.home_features a USING(manga_id) LEFT JOIN last_read h USING(manga_id) LEFT JOIN growth g USING(manga_id)
    LEFT JOIN ratings t USING(manga_id) GROUP BY v.manga_id
 ) x),
 'friends',(SELECT coalesce(jsonb_agg(x),'[]') FROM (
   SELECT p.username,latest.manga_id FROM friends f JOIN public.profiles p ON p.id=f.reader
   CROSS JOIN LATERAL (SELECT v.manga_id,r.read_at FROM public.chapter_reads r JOIN visible v ON v.id=r.chapter_id
     WHERE r.user_id=f.reader AND r.read_at>=f.start_at AND r.read_at<=now()
     ORDER BY r.read_at DESC LIMIT 1) latest
   ORDER BY latest.read_at DESC LIMIT 12
 ) x)
) FROM me WHERE me.uid IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.home_share(boolean),public.home_overview() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.home_share(boolean),public.home_overview() TO authenticated;
