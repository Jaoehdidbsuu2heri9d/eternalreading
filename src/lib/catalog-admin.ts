import { compactPage } from "./compact-pages";
/** Funções da Administração para obras, capítulos e páginas. O banco confere o cargo em cada ação. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { signMediaUrls } from "@/lib/api";
import { CHAPTER_FORMATS, chapterImageType, IMAGE_MAX_BYTES } from "@/lib/chapter-images";
import { optimizeCatalogImage, uploadGroups } from "./catalog-images";
import type { MangaStatus, MangaType } from "@/lib/types";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export { IMAGE_MAX_BYTES };

export function validateImage(f: File): string | null {
  if (!IMAGE_TYPES.includes(f.type)) return "Use JPG, PNG ou WEBP.";
  if (f.size > IMAGE_MAX_BYTES) return "Imagem acima de 10 MB.";
  return null;
}

async function prepareImage(chapter: boolean, f: File) {
  const err = chapter ? null : validateImage(f);
  if (err) throw new Error(err);
  const type = chapter ? await chapterImageType(f) : f.type;
  const image = await optimizeCatalogImage(f, type);
  return image !== f || type === f.type ? image : new File([f], f.name, { type });
}

async function postImages(path: string, body: FormData | File, token?: string) {
  const access = token ?? (await supabase.auth.getSession()).data.session?.access_token;
  if (!access) {
    throw new Error("Sua sessão expirou. Entre novamente para enviar arquivos.");
  }

  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch("/api/public/media/" + path, {
        method: "POST",
        headers: { Authorization: `Bearer ${access}` },
        body,
        signal: AbortSignal.timeout?.(90000),
      });
      if (attempt >= 2 || ![408, 429, 500, 502, 504].includes(response.status)) return response;
      const delay = Number(response.headers.get("Retry-After"));
      if (delay > 30) return response;
      void response.body?.cancel().catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, Math.max(delay || 0, 2 ** attempt) * 1000));
    } catch {
      if (attempt >= 2 || globalThis.navigator?.onLine === false)
        throw new Error("Não foi possível conectar ao servidor de armazenamento. Tente novamente.");
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}

export async function uploadImage(folder: string, f: File): Promise<string> {
  const chapter = folder.startsWith("chapters/");
  const image = await prepareImage(chapter, f);
  const url = await sendImage(folder, image, chapter);
  recordUpload(supabase, f.size, image.size, 1);
  return url;
}

async function sendImage(folder: string, image: File, chapter: boolean, token?: string) {
  const form = new FormData();
  if (!chapter) {
    form.append("file", image);
    form.append("folder", folder);
    if (folder === "covers") {
      const thumb = await compactPage(image, new AbortController().signal, 240).catch(() => image);
      if (thumb !== image && thumb.type === "image/webp" && thumb.size <= 120 * 1024)
        form.append("thumb", thumb, "cover.webp");
    }
  }
  const response = chapter
    ? await postImages("upload?folder=" + encodeURIComponent(folder), image, token)
    : await postImages("upload", form, token);
  const result = (await response.json().catch(() => null)) as {
    url?: string;
    message?: string;
    error?: string;
  } | null;
  if (!response.ok || !result?.url) {
    if (response.status === 503 || result?.error === "cloudflare_r2_not_configured") {
      throw new Error(
        "O servidor não reconheceu a configuração do Cloudflare R2. Confira se os secrets estão disponíveis no ambiente publicado e se a aplicação foi republicada. Não envie as credenciais pelo chat.",
      );
    }
    if (response.status === 403)
      throw new Error("Sem acesso ao envio. Confira o responsável e a guilda desta obra.");
    if (response.status === 413)
      throw new Error(
        result?.message ??
          "O servidor recusou o tamanho deste arquivo. Reduza a imagem e tente novamente.",
      );
    if (response.status === 415)
      throw new Error(
        result?.message ?? (chapter ? CHAPTER_FORMATS : "Formato inválido. Use JPG, PNG ou WebP."),
      );
    throw new Error(result?.message ?? "Falha ao enviar imagem para o Cloudflare R2.");
  }
  return result.url;
}

function recordUpload(client: typeof supabase, original: number, stored: number, files: number) {
  if (!files) return;
  // An unavailable reporting RPC must never cause a second upload.
  void (client as SupabaseClient)
    .rpc("record_upload", { p_original: original, p_stored: stored, p_files: files })
    .then(
      () => undefined,
      () => undefined,
    );
}
type UploadResult = { url: string | null; error: string | null; stored?: number };
const failedUpload = (error: unknown): UploadResult => ({
  url: null,
  error: error instanceof Error ? error.message : "Falha ao enviar a imagem.",
});

async function sendGroup(
  folder: string,
  files: File[],
  indexes: number[],
  results: UploadResult[],
  token?: string,
) {
  const chapter = folder.startsWith("chapters/");
  const ready: { index: number; image: File }[] = [];
  for (const index of indexes) {
    try {
      ready.push({ index, image: await prepareImage(chapter, files[index]!) });
    } catch (error) {
      results[index] = failedUpload(error);
    }
  }
  if (ready.length > 1) {
    const form = new FormData();
    form.append("folder", folder);
    for (const { image } of ready) form.append("pages", image);
    try {
      const response = await postImages("upload-batch", form, token);
      // Only fall back when the server rejected the request before writing anything.
      if (![404, 411, 413].includes(response.status)) {
        if (response.status === 403)
          throw new Error("Sem acesso ao envio. Confira o responsável e a guilda desta obra.");
        if (response.status === 401) throw new Error("Sua sessão expirou. Entre novamente.");
        const data = (await response.json()) as { results?: UploadResult[] };
        if (!response.ok || !Array.isArray(data.results) || data.results.length !== ready.length)
          throw new Error("Falha ao enviar o grupo de páginas.");
        ready.forEach(({ index }, i) => {
          results[index] = { ...data.results![i]!, stored: ready[i]!.image.size };
        });
        return;
      }
    } catch (error) {
      for (const { index } of ready) results[index] = failedUpload(error);
      return;
    }
  }
  for (const { index, image } of ready) {
    try {
      results[index] = {
        url: await sendImage(folder, image, chapter, token),
        stored: image.size,
        error: null,
      };
    } catch (error) {
      results[index] = failedUpload(error);
    }
  }
}

export async function uploadImagesInParallel(
  folder: string,
  files: File[],
  onProgress?: (completed: number, total: number, uploaded: number) => void,
  concurrency = 4,
  background?: {
    client?: typeof supabase;
    token: () => string;
    checkpoint: (pages: { index: number; url: string }[]) => Promise<void>;
  },
): Promise<UploadResult[]> {
  const results = new Array<UploadResult>(files.length);
  let completed = 0;
  let uploaded = 0;
  const limit = Math.max(1, Math.min(4, Math.floor(concurrency)));
  const groups = uploadGroups(files, limit > 1 && folder.startsWith("chapters/"));
  const heavy = (group: number[]) => files[group[0]!]!.size > IMAGE_MAX_BYTES;
  let next = 0;
  while (next < groups.length) {
    // Isolate large pages but keep the remaining workers busy between them.
    let end = next + 1;
    if (!heavy(groups[next]!)) {
      while (end < groups.length && !heavy(groups[end]!)) end++;
    }
    const workers = groups.slice(next, end).some((group) => group.length > 1)
      ? Math.min(limit, 2)
      : limit;
    await Promise.all(
      Array.from({ length: Math.min(workers, end - next) }, async () => {
        while (next < end) {
          if (background && globalThis.navigator?.onLine === false) return;
          const group = groups[next++]!;
          await sendGroup(folder, files, group, results, background?.token());
          if (background) await background.checkpoint(group.flatMap(index=>{
            const url=results[index]!.url;
            return url ? [{index,url}] : [];
          }));
          completed += group.length;
          uploaded += group.filter((index) => results[index]!.url).length;
          onProgress?.(completed, files.length, uploaded);
        }
      }),
    );
  }
  if (completed < files.length) throw new Error("Conexão interrompida.");
  let original = 0,
    stored = 0,
    count = 0;
  results.forEach((r, i) => {
    if (r.url && r.stored) {
      original += files[i]!.size;
      stored += r.stored;
      count++;
    }
  });
  recordUpload(background?.client ?? supabase, original, stored, count);
  return results;
}

export function slugify(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
}

export type AdminWork = {
  id: string; slug: string; title: string; alt_title: string | null; synopsis: string | null;
  author: string | null; artist: string | null; cover_url: string | null; banner_url: string | null;
  status: MangaStatus; type: MangaType; scan_id: string | null; published: boolean; featured: boolean;
  year: number | null; age_rating: string | null; tags: string[]; created_at: string; updated_at: string;
  scan: { name: string } | null; chapters: { id: string; deleted_at: string | null }[];
  manga_genres: { genre_id: string }[];
};

export async function listWorks(): Promise<AdminWork[]> {
  const { data, error } = await supabase
    .from("manga")
    .select("*, scan:scans(name), chapters(id, deleted_at), manga_genres(genre_id)")
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as unknown as AdminWork[];
  const signed = await signMediaUrls(rows.flatMap((work) => [work.cover_url, work.banner_url]));
  return rows.map((work, index) => ({
    ...work,
    cover_url: signed[index * 2] ?? work.cover_url,
    banner_url: signed[index * 2 + 1] ?? work.banner_url,
  }));
}

export type WorkInput = Omit<AdminWork, "id" | "slug" | "created_at" | "updated_at" | "scan" | "chapters" | "manga_genres"> & { genre_ids: string[] };

export async function saveWork(id: string | null, w: WorkInput) {
  const { genre_ids, ...fields } = w;
  let workId = id;
  if (id) {
    const { error } = await supabase.from("manga").update(fields).eq("id", id);
    if (error) throw error;
  } else {
    const slug = `${slugify(w.title) || "obra"}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await supabase.from("manga").insert({ ...fields, slug }).select("id").single();
    if (error) throw error;
    workId = data.id;
  }
  await supabase.from("manga_genres").delete().eq("manga_id", workId!);
  if (genre_ids.length) {
    const { error } = await supabase.from("manga_genres").insert(genre_ids.map((g) => ({ manga_id: workId!, genre_id: g })));
    if (error) throw error;
  }
  return workId!;
}

/** Exclusão segura: a obra some do site, mas histórico e favoritos ficam preservados. */
export async function deleteWork(id: string) {
  const { error } = await supabase.from("manga").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export type AdminChapter = {
  id: string; manga_id: string; number: number; title: string | null; volume: string | null;
  scan_id: string | null; status: "draft" | "published"; published_at: string;
  chapter_pages: { count: number }[];
};

export async function listChapters(mangaId: string): Promise<AdminChapter[]> {
  const { data, error } = await supabase
    .from("chapters")
    .select("id, manga_id, number, title, volume, scan_id, status, published_at, chapter_pages(count)")
    .eq("manga_id", mangaId)
    .is("deleted_at", null)
    .order("number", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((c) => ({ ...c, number: Number(c.number) })) as AdminChapter[];
}

export type ChapterInput = { number: number; title: string | null; volume: string | null; scan_id: string | null; status: "draft" | "published"; published_at: string };

/** Include drafts and scheduled releases, even for series larger than the API row limit. */
export async function listChapterNumbers(mangaId: string, client = supabase) {
  const access = await (client as SupabaseClient).rpc("publication_desk",{op:"access",args:{work:mangaId}});
  if (access.error && access.error.code!=="PGRST202") throw access.error;
  if (access.data===false) throw Object.assign(new Error("Obra reservada a outro ADM ou guilda."),{code:"42501"});
  const chapters = new Map<number, { id: string; status: string }>();
  const pageSize = 500;
  let after: number | undefined;
  while (true) {
    let query = client.from("chapters").select("id, number, status")
      .eq("manga_id", mangaId).is("deleted_at", null)
      .order("number", { ascending: true }).limit(pageSize);
    if (after !== undefined) query = query.gt("number", after);
    const { data, error } = await query;
    if (error) throw error;
    for (const row of data) chapters.set(Number(row.number), row);
    if (data.length < pageSize) return chapters;
    after = Number(data[data.length - 1]!.number);
  }
}

export async function saveChapter(mangaId: string, id: string | null, c: ChapterInput, pageUrls: string[], resumeDraftId?: string, client = supabase, onDraft?: (id:string)=>Promise<void>) {
  let chapterId = id ?? resumeDraftId;
  try {
    if (id) {
      const { error } = await client.from("chapters").update(c).eq("id", id);
      if (error) throw error;
    } else if (resumeDraftId) {
      const { error } = await client.from("chapters").update({ ...c, status: "draft" })
        .eq("id", resumeDraftId).eq("manga_id", mangaId).eq("status", "draft")
        .is("deleted_at", null).select("id").single();
      if (error) throw error;
    } else {
      // A failed page write must never expose an empty chapter to readers.
      const { data, error } = await client.from("chapters").insert({ ...c, status: "draft", manga_id: mangaId }).select("id").single();
      if (error) throw error;
      chapterId = data.id;
      await onDraft?.(data.id);
    }
    // Store permanent media paths, never the editor's expiring preview signatures.
    const paths = pageUrls.map((url) => url.startsWith("/api/public/media/") ? url.split("?")[0]! : url);
    if (!id && c.status === "published") {
      // Only a missing RPC permits fallback. Never repeat a possibly committed publication.
      const result = await (client as SupabaseClient).rpc("admin_publish_draft", {
        p_work: mangaId, p_chapter: chapterId, p_urls: paths,
      });
      if (!result.error) return;
      if (result.error.code !== "PGRST202") throw result.error;
    }
    const { error } = await client.rpc("admin_set_chapter_pages", { p_chapter: chapterId!, p_urls: paths });
    if (error) throw error;
    const { error: mangaError } = await client.from("manga").update({ updated_at: new Date().toISOString() }).eq("id", mangaId);
    if (mangaError) throw mangaError;
    if (!id && c.status === "published") {
      const { error: publishError } = await client.from("chapters").update({ status: "published" })
        .eq("id", chapterId!).eq("manga_id", mangaId).eq("status", "draft")
        .is("deleted_at", null).select("id").single();
      if (publishError) throw publishError;
    }
  } catch (error) {
    // If a new chapter was inserted before a later step failed, preserve its ID so batch retries update it instead of creating a duplicate.
    if (!id && chapterId) {
      const source = error as { code?: string; message?: string; details?: string; hint?: string };
      throw Object.assign(new Error(source?.message ?? "Falha ao salvar capítulo."), {
        code: source?.code,
        details: source?.details,
        hint: source?.hint,
        chapterId,
      });
    }
    throw error;
  }
}

export async function deleteChapter(id: string) {
  const { error } = await supabase.from("chapters").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function setChapterStatus(id: string, status: "draft" | "published") {
  const { error } = await supabase.from("chapters").update({ status }).eq("id", id);
  if (error) throw error;
}
