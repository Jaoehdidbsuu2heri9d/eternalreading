import { sharedRows } from "@/lib/cache/client";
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
  work_id: z.string().uuid().nullable().optional(),
  required_slots: z.array(z.string()).min(2).nullable().optional(),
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
      const cached = admin ? null : await sharedRows<Collection>({ kind: "shop" });
      if (cached) return schema.array().parse(cached);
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
      "collection-works",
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
  return equipPieces(userId, [item]);
}

export async function claimAnniversary() {
  const { data, error } = await db.rpc("claim_clube_eterno_3");
  if (error || data !== 8)
    throw new Error("Não foi possível resgatar o presente. Tente novamente.");
}

export async function equipPieces(userId: string, pieces: CosmeticRow[]) {
  const slots = new Set(pieces.map((piece) => piece.kind));
  const { data, error } = await supabase
    .from("user_cosmetics")
    .select("cosmetic:cosmetics(id,kind,active)")
    .eq("user_id", userId)
    .eq("equipped", true);
  if (error) throw error;
  const current = data.flatMap(({ cosmetic }) => (cosmetic?.active ? [cosmetic] : []));
  await saveOutfit(
    current.map((c) => c.id),
    [
      ...current.filter((c) => !slots.has(c.kind)).map((c) => c.id),
      ...pieces.map((piece) => piece.id),
    ],
  );
}
export function collectionSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function useLinkedWorks(ids: (string | null | undefined)[]) {
  const workIds = Array.from(new Set(ids.filter((id): id is string => !!id))).sort();
  return useQuery({
    queryKey: ["collection-works", workIds],
    enabled: workIds.length > 0,
    staleTime: 60000,
    retry: false,
    queryFn: async () => {
      const result = new Map<string, { slug: string; title: string }>();
      for (let i = 0; i < workIds.length; i += 80) {
        const { data, error } = await db
          .from("manga")
          .select("id,title,slug")
          .in("id", workIds.slice(i, i + 80))
          .eq("published", true)
          .is("deleted_at", null);
        if (error) throw error;
        for (const item of data ?? []) result.set(item.id, item);
      }
      return result;
    },
  });
}
