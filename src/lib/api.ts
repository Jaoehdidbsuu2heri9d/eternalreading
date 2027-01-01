/**
 * Camada de acesso a dados.
 * Todas as leituras passam pelas regras de segurança do banco (RLS):
 * apenas usuários autenticados enxergam catálogo e capítulos.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Chapter, Genre, Manga, MangaStatus, MangaType } from "@/lib/types";

import { CHAPTER_SELECT, LATEST_SELECT, MANGA_SELECT } from "./cache/columns";
import { sharedQuery, sharedRows } from "./cache/client";

type RawManga = Record<string, unknown>;

const MEDIA_URL_PREFIX = "/api/public/media/";

function mediaKeyFromUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const path = value.split("?")[0] ?? "";
  if (!path.startsWith(MEDIA_URL_PREFIX)) return null;
  const key = path.slice(MEDIA_URL_PREFIX.length);
  return key && !key.includes("..") ? key : null;
}

// Keep catalog artwork URLs stable across the home, profile and discovery queries.
// Never share them across sessions or cache individual reader pages here.
type CoverLink = { url: string; until: number };
let artwork: { token: string; links: Map<string, CoverLink> } | undefined;

/**
 * Issue short-lived URLs only after the authenticated session reaches the
 * server-side signer. Never place a Supabase access token in an image URL.
 */
export async function signMediaUrls(values: Array<string | null | undefined>): Promise<Array<string | null | undefined>> {
  const keys = [...new Set(values.map(mediaKeyFromUrl).filter((key): key is string => !!key))];
  if (!keys.length) return values;

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Faça login novamente para carregar as imagens protegidas.");

  if (typeof window !== "undefined" && artwork?.token !== token) {
    artwork = { token, links: new Map() };
  }
  const links = artwork?.links;
  const signedByKey = new Map<string, string>();
  const missing = keys.filter((key) => {
    const cached = links?.get(key);
    if (!cached || cached.until <= Date.now()) return true;
    signedByKey.set(key, cached.url);
    return false;
  });

  async function signBatch(batch: string[]) {
    const response = await fetch("/api/public/media/sign", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ paths: batch }),
      cache: "no-store",
    });
    const result = await response.json().catch(() => null) as
      | { signed?: Array<{ key: string; url: string }>; error?: string; expiresAt?: string }
      | null;
    if (!response.ok || !result?.signed) {
      throw new Error(result?.error === "membership_required"
        ? "A conta precisa estar ativa para acessar as obras."
        : "Não foi possível autorizar o acesso às imagens. Atualize sua sessão e tente novamente.");
    }
    const until = Math.min(Date.now() + 300_000, Date.parse(result.expiresAt ?? "") - 60_000);
    for (const item of result.signed) {
      signedByKey.set(item.key, item.url);
      if (links && until > Date.now() && /^(?:r2\/)?(?:covers|banners)\//.test(item.key)) {
        links.set(item.key, { url: item.url, until });
        if (links.size > 1200) links.delete(links.keys().next().value!);
      }
    }
  }

  let cursor = 0;
  async function worker() {
    while (cursor < missing.length) {
      const start = cursor;
      cursor += 100;
      await signBatch(missing.slice(start, cursor));
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, Math.ceil(missing.length / 100)) }, worker));

  return values.map((value) => {
    const key = mediaKeyFromUrl(value);
    if (!key) return value;
    const signed = signedByKey.get(key);
    if (!signed) throw new Error("O servidor não autorizou uma das imagens solicitadas.");
    return signed;
  });
}

async function signMangaImages<T extends { cover_url?: string | null; banner_url?: string | null }>(manga: T): Promise<T> {
  const [cover, banner] = await signMediaUrls([manga.cover_url, manga.banner_url]);
  return { ...manga, cover_url: cover ?? null, banner_url: banner ?? null };
}

async function signMangaList<T extends { cover_url?: string | null; banner_url?: string | null }>(manga: T[]): Promise<T[]> {
  const urls = manga.flatMap((item) => [item.cover_url, item.banner_url]);
  const signed = await signMediaUrls(urls);
  return manga.map((item, index) => ({
    ...item,
    cover_url: signed[index * 2] ?? null,
    banner_url: signed[index * 2 + 1] ?? null,
  }));
}

function mapManga(row: RawManga): Manga {
  const relations = (row["manga_genres"] as { genres: Genre }[] | null) ?? [];
  const { manga_genres: _ignored, ...rest } = row as Record<string, unknown> & {
    manga_genres?: unknown;
  };
  return {
    ...(rest as unknown as Manga),
    genres: relations.map((r) => r.genres).filter(Boolean),
  };
}

export interface CatalogFilters {
  search?: string;
  genre?: string;
  status?: string;
  type?: string;
  scan?: string;
  sort?: "updated" | "popular" | "alpha";
}

export async function fetchCatalog(filters: CatalogFilters = {}, deferArtwork = false): Promise<Manga[]> {
  let query = supabase.from("manga").select(MANGA_SELECT).is("deleted_at", null);

  if (filters.search) query = query.ilike("title", `%${filters.search}%`);
  if (filters.status) query = query.eq("status", filters.status as MangaStatus);
  if (filters.type) query = query.eq("type", filters.type as MangaType);

  if (filters.sort === "popular") query = query.order("views", { ascending: false });
  else if (filters.sort === "alpha") query = query.order("title", { ascending: true });
  else query = query.order("updated_at", { ascending: false });

  const { data, error } =
    filters.search || filters.status || filters.type
      ? await query
      : await sharedQuery({ kind: "catalog", sort: filters.sort ?? "updated" }, query);
  if (error) throw error;

  let list = (data ?? []).map(mapManga);
  // Filtros de relacionamento aplicados no cliente (listas pequenas por página).
  if (filters.genre) list = list.filter((m) => m.genres?.some((g) => g.slug === filters.genre));
  if (filters.scan) list = list.filter((m) => m.scan?.slug === filters.scan);
  return deferArtwork ? list : signMangaList(list);
}

export async function fetchMangaBySlug(slug: string): Promise<Manga | null> {
  const rows = /^[a-z0-9-]{1,150}$/.test(slug)
    ? await sharedRows<RawManga>({ kind: "work", slug })
    : null;
  if (rows) return rows[0] ? signMangaImages(mapManga(rows[0])) : null;
  const { data, error } = await supabase
    .from("manga")
    .select(MANGA_SELECT)
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data ? signMangaImages(mapManga(data)) : null;
}

export async function fetchChapters(mangaId: string): Promise<Chapter[]> {
  const { data, error } = await sharedQuery(
    { kind: "chapters", id: mangaId },
    supabase
      .from("chapters")
      .select(CHAPTER_SELECT)
      .eq("manga_id", mangaId)
      .is("deleted_at", null)
      .order("number", { ascending: false }),
  );
  if (error) throw error;
  return (data ?? []).map((c) => ({ ...c, number: Number(c.number) })) as Chapter[];
}

export async function fetchChapterPages(chapterId: string) {
  const { data, error } = await supabase
    .from("chapter_pages")
    .select("id, page_number, image_url")
    .eq("chapter_id", chapterId)
    .order("page_number", { ascending: true });
  if (error) throw error;
  const rows = data ?? [];
  const signed = await signMediaUrls(rows.map((row) => row.image_url));
  return rows.map((row, index) => ({ ...row, image_url: signed[index] ?? row.image_url }));
}

export async function fetchGenres(): Promise<Genre[]> {
  const { data, error } = await sharedQuery(
    { kind: "genres" },
    supabase.from("genres").select("*").order("name"),
  );
  if (error) throw error;
  return (data ?? []) as Genre[];
}

export async function fetchScans() {
  const { data, error } = await sharedQuery(
    { kind: "scans" },
    supabase
      .from("scans")
      .select("id,name,slug,description,logo_url,banner_url,community_url")
      .order("name"),
  );
  if (error) throw error;
  const rows = data ?? [];
  const signed = await signMediaUrls(rows.flatMap((scan) => [scan.logo_url ?? null, scan.banner_url ?? null]));
  return rows.map((scan, index) => ({
    ...scan,
    logo_url: signed[index * 2] ?? scan.logo_url,
    banner_url: signed[index * 2 + 1] ?? scan.banner_url,
  }));
}

/** Últimas atualizações: capítulos publicados recentemente com a obra. */
export async function fetchLatestUpdates(limit = 12) {
  const query = supabase
    .from("chapters")
    .select(LATEST_SELECT)
    .is("deleted_at", null)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(limit);
  const { data, error } =
    limit === 8 || limit === 12 || limit === 40
      ? await sharedQuery({ kind: "latest", limit }, query)
      : await query;
  if (error) throw error;
  const rows = data ?? [];
  const covers = rows.map((row) => row.manga?.cover_url ?? null);
  const signed = await signMediaUrls(covers);
  return rows.map((row, index) => row.manga
    ? { ...row, manga: { ...row.manga, cover_url: signed[index] ?? row.manga.cover_url } }
    : row);
}

/** Fetch only visible works referenced by the private library, in bounded batches. */
export type LibraryTitle = Pick<Manga, "id" | "slug" | "title" | "alt_title" | "cover_url" | "status" | "updated_at">;

export async function fetchLibraryWorks(ids: string[]): Promise<LibraryTitle[]> {
  const works: LibraryTitle[] = [];
  for (let from = 0; from < ids.length; from += 100) {
    const { data, error } = await supabase.from("manga").select("id,slug,title,alt_title,cover_url,status,updated_at")
      .in("id", ids.slice(from, from + 100)).eq("published", true).is("deleted_at", null);
    if (error) throw error;
    works.push(...(data ?? []) as LibraryTitle[]);
  }
  return works;
}

export async function fetchFavorites(userId: string) {
  const { data, error } = await supabase
    .from("favorites")
    .select(`manga:manga ( ${MANGA_SELECT} ), created_at`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const favorites = (data ?? [])
    .map((row) => (row.manga ? mapManga(row.manga as RawManga) : null))
    .filter((m): m is Manga => m !== null);
  return signMangaList(favorites);
}

export async function fetchPublicFavorites(userId: string) {
  const { data, error } = await supabase.rpc("public_profile_favorites", { p_user: userId });
  if (error) throw error;
  const payload = data as { total?: number; items?: RawManga[] } | null;
  const favorites = (payload?.items ?? []).map((row) => mapManga(row));
  return {
    // Only the visible profile grid needs cover URLs. The editor uses IDs and titles.
    items: favorites,
    total: Number(payload?.total ?? favorites.length),
  };
}

export async function isFavorite(userId: string, mangaId: string) {
  const { data, error } = await supabase
    .from("favorites")
    .select("manga_id")
    .eq("user_id", userId)
    .eq("manga_id", mangaId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function toggleFavorite(userId: string, mangaId: string, favorited: boolean) {
  if (favorited) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", userId)
      .eq("manga_id", mangaId);
    if (error) throw error;
    return false;
  }
  const { error } = await supabase.from("favorites").insert({ user_id: userId, manga_id: mangaId });
  if (error) throw error;
  // O gatilho do banco avalia conquistas de favoritos; XP não vem do cliente.
  return true;
}

export async function fetchHistory(userId: string, deferArtwork = false) {
  const { data, error } = await supabase
    .from("reading_history")
    .select(
      `read_at, progress,
       manga:manga (
         id, slug, title, cover_url, updated_at,
         manga_genres ( genres ( id, slug, name ) )
       ),
       chapter:chapters ( id, number, title )`,
    )
    .eq("user_id", userId)
    .order("read_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []).map((row) => {
    const manga = row.manga as (Record<string, unknown> & { manga_genres?: { genres: Genre }[]; cover_url?: string | null }) | null;
    if (!manga) return row;
    const relations = manga.manga_genres ?? [];
    const { manga_genres: _ignored, ...rest } = manga;
    return { ...row, manga: { ...rest, genres: relations.map((r) => r.genres).filter(Boolean) } };
  });
  if (deferArtwork) return rows;
  const covers = rows.map((row) => (row.manga as { cover_url?: string | null } | null)?.cover_url ?? null);
  const signed = await signMediaUrls(covers);
  return rows.map((row, index) => {
    const manga = row.manga as (Record<string, unknown> & { cover_url?: string | null }) | null;
    return manga ? { ...row, manga: { ...manga, cover_url: signed[index] ?? manga.cover_url } } : row;
  });
}

/** Consult only this work's saved chapter, without signing all history covers. */
export async function fetchWorkReadingHistory(userId: string, mangaId: string) {
  const { data, error } = await supabase.from("reading_history")
    .select("read_at, progress, chapter:chapters(id, number)")
    .eq("user_id", userId).eq("manga_id", mangaId).maybeSingle();
  if (error) throw error;
  return data;
}

/** Posição privada do leitor, sem baixar capas ou histórico completo. */
let legacyCheckpointUntil=0;
function unsupportedColumn(code:string) {
 if(code!=="42703" && code!=="PGRST204") return false;
 legacyCheckpointUntil=Date.now()+300000;
 return true;
}
export async function fetchReadingCheckpoint(userId: string, mangaId: string, chapterId: string) {
  if(Date.now()>=legacyCheckpointUntil){
    const exact=await supabase.from("reading_history").select("chapter_id, progress, read_at, page_anchor, page_offset")
      .eq("user_id",userId).eq("manga_id",mangaId).eq("chapter_id",chapterId).maybeSingle();
    if(!exact.error)return exact.data;
    if(!unsupportedColumn(exact.error.code))throw exact.error;
  }
  const { data, error } = await supabase.from("reading_history")
    .select("chapter_id, progress, read_at")
    .eq("user_id", userId).eq("manga_id", mangaId).eq("chapter_id", chapterId).maybeSingle();
  if (error) throw error;
  return data;
}

/** Leituras validadas pelo servidor; não confundir com o progresso parcial. */
export async function fetchCompletedChapterIds(userId: string, mangaId: string): Promise<string[]> {
  const ids: string[] = [];
  const pageSize = 500;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from("chapter_reads").select("chapter_id")
      .eq("user_id", userId).eq("manga_id", mangaId)
      .order("chapter_id").range(from, from + pageSize - 1);
    if (error) throw error;
    ids.push(...(data ?? []).map((row) => row.chapter_id));
    if (!data || data.length < pageSize) return ids;
  }
}

// Serializa as gravações por conta/obra nesta aba, inclusive durante a troca de capítulos.
const progressWrites = new Map<string, Promise<void>>();

/** Salva apenas a posição. XP, ranking e recompensas continuam nas RPCs do servidor. */
export function saveProgress(
  userId: string,
  mangaId: string,
  chapterId: string,
  progress: number,
  readAt = new Date().toISOString(),
  point?:{pageId:string;offset:number},
): Promise<void> {
  const key = userId + ":" + mangaId;
  const previous = progressWrites.get(key) ?? Promise.resolve();
  const write = previous.catch(() => undefined).then(async () => {
    const row={user_id:userId,manga_id:mangaId,chapter_id:chapterId,progress:Math.max(0,Math.min(100,Math.round(progress))),read_at:readAt};
    const opts={onConflict:"user_id,manga_id"};
    if(Date.now()>=legacyCheckpointUntil && point){
      const exact=await supabase.from("reading_history").upsert({...row,page_anchor:point.pageId,page_offset:point.offset},opts);
      if(!exact.error)return;
      if(!unsupportedColumn(exact.error.code))throw exact.error;
    }
    const {error}=await supabase.from("reading_history").upsert(row,opts);
    if (error) throw error;
  });
  progressWrites.set(key, write);
  const release = () => { if (progressWrites.get(key) === write) progressWrites.delete(key); };
  void write.then(release, release);
  return write;
}

