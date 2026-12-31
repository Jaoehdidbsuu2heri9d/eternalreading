import { snapshot, recoverRead } from "@/lib/optimized-reads";
import { useQuery } from "@tanstack/react-query";
import { eternalSupabase as supabase } from "@/lib/eternal-database";
import { collectionNameSchema, librarySnapshotSchema, type LibraryStatus } from "@/lib/library";

export const libraryKey = (userId: string | undefined) => ["library", userId] as const;

export function useLibrary(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: libraryKey(userId),
    enabled: !!userId && enabled,
    queryFn: ({ signal }) => snapshot(async request => {
      const { data, error } = await supabase.rpc("library_snapshot", {}).abortSignal(request);
      if (error) throw error;
      return librarySnapshotSchema.parse(data);
    }, signal),
    staleTime: 60_000,
    ...recoverRead,
  });
}

export async function saveLibraryEntry(userId: string, mangaId: string, status: LibraryStatus | null, rating: number | null) {
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) throw new Error("Nota inválida.");
  if (status === null && rating === null) {
    const { error } = await supabase.from("library_entries").delete().eq("user_id", userId).eq("manga_id", mangaId);
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from("library_entries").upsert({
    user_id: userId, manga_id: mangaId, reading_status: status, rating, updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,manga_id" });
  if (error) throw error;
}

export async function createLibraryCollection(userId: string, name: string) {
  const { error } = await supabase.from("library_collections").insert({ user_id: userId, name: collectionNameSchema.parse(name) });
  if (error) throw error;
}
export async function renameLibraryCollection(userId: string, id: string, name: string) {
  const { error } = await supabase.from("library_collections").update({ name: collectionNameSchema.parse(name) })
    .eq("user_id", userId).eq("id", id).select("id").single();
  if (error) throw error;
}
export async function removeLibraryCollection(userId: string, id: string) {
  const { error } = await supabase.from("library_collections").delete().eq("user_id", userId).eq("id", id).select("id").single();
  if (error) throw error;
}
export async function setLibraryCollectionItem(userId: string, mangaId: string, collectionId: string, included: boolean) {
  const { error } = included
    ? await supabase.from("library_collection_items").upsert({ user_id: userId, manga_id: mangaId, collection_id: collectionId },
      { onConflict: "collection_id,manga_id", ignoreDuplicates: true })
    : await supabase.from("library_collection_items").delete().eq("user_id", userId).eq("collection_id", collectionId).eq("manga_id", mangaId);
  if (error) throw error;
}

export function libraryError(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  if (code === "23505") return "Já existe uma coleção com esse nome.";
  return "Não foi possível salvar. Confira sua conexão e tente novamente.";
}
