-- Private reading organization, separate from favorites, history and reward ledgers.
CREATE TABLE public.library_entries (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  manga_id uuid NOT NULL REFERENCES public.manga(id) ON DELETE CASCADE,
  reading_status text CHECK (reading_status IN ('reading','planned','completed','paused','dropped')),
  rating integer CHECK (rating BETWEEN 1 AND 5),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, manga_id)
);
--> statement-breakpoint
CREATE TABLE public.library_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
--> statement-breakpoint
CREATE UNIQUE INDEX library_collections_owner_name_idx ON public.library_collections (user_id, lower(btrim(name)));
--> statement-breakpoint
CREATE TABLE public.library_collection_items (
  collection_id uuid NOT NULL,
  user_id uuid NOT NULL,
  manga_id uuid NOT NULL REFERENCES public.manga(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, manga_id),
  FOREIGN KEY (collection_id, user_id) REFERENCES public.library_collections(id, user_id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX library_collection_items_owner_idx ON public.library_collection_items(user_id, manga_id);
--> statement-breakpoint
ALTER TABLE public.library_entries ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.library_collections ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.library_collection_items ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE public.library_entries, public.library_collections, public.library_collection_items FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.library_entries, public.library_collections, public.library_collection_items TO authenticated;
--> statement-breakpoint
CREATE POLICY library_entries_own ON public.library_entries FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.manga m WHERE m.id = library_entries.manga_id AND m.published AND m.deleted_at IS NULL
  ));
--> statement-breakpoint
CREATE POLICY library_collections_own ON public.library_collections FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
--> statement-breakpoint
CREATE POLICY library_collection_items_own ON public.library_collection_items FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.manga m WHERE m.id = library_collection_items.manga_id AND m.published AND m.deleted_at IS NULL
  ));
--> statement-breakpoint
-- SECURITY INVOKER preserves existing RLS. No caller-supplied user id or reward writes.
CREATE OR REPLACE FUNCTION public.library_snapshot()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH me AS (SELECT auth.uid() AS uid),
  owned_works AS (
    SELECT manga_id FROM public.favorites WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.reading_history WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.chapter_reads WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.library_entries WHERE user_id = (SELECT uid FROM me)
    UNION SELECT manga_id FROM public.library_collection_items WHERE user_id = (SELECT uid FROM me)
  ),
  available_works AS (
    SELECT w.manga_id FROM owned_works w JOIN public.manga m ON m.id = w.manga_id
    WHERE m.published AND m.deleted_at IS NULL
  ),
  stats AS (
    SELECT w.manga_id,
      count(DISTINCT c.id)::integer AS total_chapters,
      count(DISTINCT r.chapter_id)::integer AS completed_chapters
    FROM available_works w
    LEFT JOIN public.chapters c ON c.manga_id = w.manga_id
      AND c.status = 'published' AND c.deleted_at IS NULL AND c.published_at <= now()
      AND EXISTS (SELECT 1 FROM public.chapter_pages p WHERE p.chapter_id = c.id)
    LEFT JOIN public.chapter_reads r ON r.chapter_id = c.id AND r.user_id = (SELECT uid FROM me)
    GROUP BY w.manga_id
  ),
  work_rows AS (
    SELECT s.manga_id, s.total_chapters, s.completed_chapters,
      EXISTS (SELECT 1 FROM public.favorites f WHERE f.user_id = (SELECT uid FROM me) AND f.manga_id = s.manga_id) AS favorite,
      h.read_at AS last_read_at, h.progress AS last_progress,
      c.number AS last_chapter_number,
      e.reading_status, e.rating
    FROM stats s
    LEFT JOIN public.reading_history h ON h.user_id = (SELECT uid FROM me) AND h.manga_id = s.manga_id
    LEFT JOIN public.chapters c ON c.id = h.chapter_id AND c.status = 'published' AND c.deleted_at IS NULL AND c.published_at <= now()
    LEFT JOIN public.library_entries e ON e.user_id = (SELECT uid FROM me) AND e.manga_id = s.manga_id
  )
  SELECT jsonb_build_object(
    'works', COALESCE((SELECT jsonb_agg(to_jsonb(w)) FROM work_rows w), '[]'::jsonb),
    'collections', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) ORDER BY c.created_at DESC)
       FROM public.library_collections c WHERE c.user_id = (SELECT uid FROM me)), '[]'::jsonb),
    'items', COALESCE((SELECT jsonb_agg(jsonb_build_object('collection_id', i.collection_id, 'manga_id', i.manga_id))
       FROM public.library_collection_items i WHERE i.user_id = (SELECT uid FROM me)
       AND EXISTS (SELECT 1 FROM available_works w WHERE w.manga_id = i.manga_id)), '[]'::jsonb)
  )
  WHERE (SELECT uid FROM me) IS NOT NULL;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.library_snapshot() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.library_snapshot() TO authenticated;
