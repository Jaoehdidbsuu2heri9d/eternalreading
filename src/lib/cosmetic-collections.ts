import { useQuery, type QueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { CosmeticRow } from "./cosmetics";

export const COLLECTION_CATEGORIES = {
  original: "Original Eternal",
  anime: "Anime",
  manhwa: "Manhwa",
  manga: "Mangá",
  game: "Jogo",
  character: "Personagem",
};
const color = z.string().regex(/^#[\da-f]{6}$/i);
const schema = z.object({
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().min(1).max(220),
  category: z.enum(["original", "anime", "manhwa", "manga", "game", "character"]),
  accent: color,
  secondary: color,
  active: z.boolean(),
  sort: z.number().int().min(0).max(100000),
});
export type Collection = z.infer<typeof schema>;
// Keep the generated Supabase types intact until the migration reaches Cloud.
const db = supabase as SupabaseClient;
export function useCollections(admin = false, enabled = true) {
  return useQuery({
    queryKey: ["cosmetic-collections", admin ? "admin" : "shop"],
    enabled,
    staleTime: 60000,
    queryFn: async () => {
      const query = db.from("cosmetic_collections").select("*").order("sort").order("name");
      const { data, error } = await (admin ? query : query.eq("active", true));
      if (error?.code === "PGRST205" || error?.code === "42P01") return null;
      if (error) throw error;
      return schema.array().parse(data);
    },
  });
}
export async function writeCollection(form: Collection, editing: boolean) {
  const parsed = schema.safeParse(form);
  if (!parsed.success) throw new Error("Confira o nome, a descrição, o identificador e as cores.");
  const { slug, ...fields } = parsed.data;
  const table = db.from("cosmetic_collections");
  const { error } = await (
    editing ? table.update(fields).eq("slug", slug) : table.insert(parsed.data)
  )
    .select("slug")
    .single();
  if (error)
    throw new Error(
      error.code === "23505"
        ? "Este identificador já está em uso."
        : "Não foi possível salvar a coleção. Confira suas permissões.",
    );
}
export function refreshCosmetics(qc: QueryClient) {
  return Promise.all(
    [
      "cosmetics",
      "atelier",
      "atelier-sets",
      "equipped",
      "shop",
      "shop-frames",
      "profile",
      "profile-by-username",
      "admin-cosmetics",
      "admin-logs",
    ].map((key) => qc.invalidateQueries({ queryKey: [key] })),
  );
}
export async function saveOutfit(expected: string[], items: string[]) {
  const { error } = await db.rpc("save_cosmetic_outfit", { p_expected: expected, p_items: items });
  if (error)
    throw new Error(
      error.message.includes("outfit changed")
        ? "Seu visual mudou em outra janela. Reabra o editor para atualizar."
        : "Não foi possível salvar. Confira a disponibilidade e os requisitos das peças.",
    );
}
// A personal GIF takes precedence on the public profile. Switch it off atomically
// when a subscriber selects a shop banner, preserving the original upload.
export async function equipBanner(userId: string, item: CosmeticRow) {
  const { data, error } = await supabase
    .from("user_cosmetics")
    .select("cosmetic:cosmetics(id,kind,active)")
    .eq("user_id", userId)
    .eq("equipped", true);
  if (error) throw error;
  const current = data.flatMap(({ cosmetic }) => (cosmetic?.active ? [cosmetic] : []));
  await saveOutfit(
    current.map((c) => c.id),
    [...current.filter((c) => c.kind !== "banner").map((c) => c.id), item.id],
  );
}
export function collectionSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}
