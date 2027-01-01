import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { CHAPTER_SELECT, PUBLISHED_LATEST, MANGA_SELECT } from "./columns";
import type { SharedRequest } from "./policy";

type Db = SupabaseClient<Database>;
async function rows(query: PromiseLike<{ data: unknown[] | null; error: unknown }>) {
  const result = await query;
  if (result.error) throw result.error;
  if (!result.data) throw new Error("shared read failed");
  return result.data;
}

// The caller's JWT and RLS are always used. Apply publication filters even if the
// caller happens to be an administrator. No client-supplied field lists or RPC names.
export async function loadPublished(db: Db, input: SharedRequest) {
  const now = new Date().toISOString();
  switch (input.kind) {
    case "home": {
      const result = await (db as SupabaseClient).rpc("home_public_v5");
      if (result.error || !result.data) throw result.error ?? new Error("Home indisponível");
      // Only the common projection may cross session boundaries.
      const { works, trending } = result.data;
      return [{ works, trending }];
    }
    case "catalog":
    case "work": {
      const query = db
        .from("manga")
        .select(MANGA_SELECT)
        .eq("published", true)
        .is("deleted_at", null);
      if (input.kind === "work") return rows(query.eq("slug", input.slug).limit(1));
      const column = { updated: "updated_at", popular: "views", alpha: "title" }[input.sort];
      return rows(query.order(column, { ascending: input.sort === "alpha" }));
    }
    case "latest":
      return rows(
        db
          .from("chapters")
          .select(PUBLISHED_LATEST)
          .eq("status", "published")
          .lte("published_at", now)
          .is("deleted_at", null)
          .eq("manga.published", true)
          .is("manga.deleted_at", null)
          .order("published_at", { ascending: false })
          .limit(input.limit),
      );
    case "chapters": {
      const result = await db
        .from("chapters")
        .select(`${CHAPTER_SELECT},manga!inner(id)`)
        .eq("manga_id", input.id)
        .eq("status", "published")
        .is("deleted_at", null)
        .lte("published_at", now)
        .eq("manga.published", true)
        .is("manga.deleted_at", null)
        .order("number", { ascending: false });
      if (result.error) throw result.error;
      return result.data.map(({ manga, ...chapter }) => chapter);
    }
    case "genres":
      return rows(db.from("genres").select("id,slug,name").order("name"));
    case "scans":
      return rows(
        db
          .from("scans")
          .select("id,name,slug,description,logo_url,banner_url,community_url")
          .eq("approved", true)
          .order("name"),
      );
    case "shop":
      return rows(
        db
          .from("cosmetic_collections")
          .select(
            "slug,name,description,accent,secondary,active,category,sort,work_id,required_slots",
          )
          .eq("active", true)
          .order("sort")
          .order("name"),
      );
    case "guilds":
      return rows(db.rpc("faction_roster_overview"));
    case "daily":
      return rows(db.rpc("daily_reading_leaders"));
    case "ranking":
      return rows(db.rpc("reading_leaderboard", { p_limit: 100 }));
    case "readable": {
      const ids: string[] = [];
      for (let start = 0; ; start += 100) {
        const result = await db
          .from("manga")
          .select("id, chapters!inner(id, chapter_pages!inner(id))")
          .eq("published", true)
          .is("deleted_at", null)
          .eq("chapters.status", "published")
          .is("chapters.deleted_at", null)
          .lte("chapters.published_at", now)
          .limit(1, { referencedTable: "chapters" })
          .limit(1, { referencedTable: "chapters.chapter_pages" })
          .order("id")
          .range(start, start + 99);
        if (result.error) throw result.error;
        ids.push(...result.data.map((r) => r.id));
        if (result.data.length < 100) return ids;
      }
    }
  }
}
