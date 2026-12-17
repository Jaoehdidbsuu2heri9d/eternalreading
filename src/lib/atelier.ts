import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { setStatus, evolves, progression, type Tuning } from "./frame-style";
import type { CosmeticRow } from "./cosmetics";

export const atelierDb = supabase as SupabaseClient;
const tuning = z
  .object({
    speed: z.number().min(0.5).max(2),
    stage: z.number().int().min(0).max(5).optional(),
    intensity: z.number().min(0).max(1.5),
    color: z
      .string()
      .regex(/^#[\da-f]{6}$/i)
      .nullable(),
  })
  .nullable();
const workspace = z.object({
  thresholds: z.array(z.number().int().nonnegative()).length(6).optional(),
  unlisted: z.array(z.string()).optional(),
  reads: z.number().nonnegative(),
  wishes: z.array(z.string()),
  presets: z.array(z.object({ name: z.string(), items: z.array(z.string()), tuning })),
  frames: z.record(z.object({ number: z.number().nullable(), tuning })),
});
const sets = z.array(
  z.object({
    name: z.string(),
    slug: z.string(),
    accent: z.string().regex(/^#[\da-f]{6}$/i),
    kinds: z.array(z.string()),
  }),
);
export type Atelier = z.infer<typeof workspace>;
export function useAtelier(userId?: string) {
  return useQuery({
    queryKey: ["atelier", userId],
    enabled: !!userId,
    staleTime: 30000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await atelierDb.rpc("my_frame_atelier");
      if (error?.code === "PGRST202") return null;
      if (error) throw error;
      // A catalog may be deployed before the editor migration.
      return data && !Array.isArray(data) ? workspace.parse(data) : null;
    },
  });
}
export function useAtelierSets(enabled: boolean) {
  return useQuery({
    queryKey: ["atelier-sets"],
    enabled,
    staleTime: 60000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await atelierDb.rpc("atelier_sets");
      if (error?.code === "PGRST202") return [];
      if (error) throw error;
      return sets.parse(data);
    },
  });
}
export function styled(item: CosmeticRow, a: Atelier, chosen: Tuning | null) {
  const tuning =
    a.thresholds && chosen
      ? { ...chosen, speed: Math.min(1.5, chosen.speed), intensity: Math.min(1, chosen.intensity) }
      : chosen;
  return {
    ...item,
    frame_tuning: tuning,
    aura_thresholds: a.thresholds,
    ...(evolves(item.slug)
      ? { stage: progression(item.slug, a.reads, a.thresholds, tuning?.stage).active }
      : {}),
  };
}
export function withFrameData(item: CosmeticRow, a: Atelier | null | undefined) {
  if (!a || item.kind !== "frame") return item;
  return {
    ...styled(item, a, a.frames[item.id]?.tuning ?? null),
    edition_no: a.frames[item.id]?.number ?? null,
  };
}
export function useWishes(uid?: string) {
  const qc = useQueryClient();
  const entry = useAtelier(uid);
  const mutation = useMutation({
    retry: false,
    mutationFn: async ({ id, remove }: { id: string; remove: boolean }) => {
      const table = atelierDb.from("frame_wishes");
      const { error } = await (remove
        ? table.delete().eq("cosmetic_id", id).eq("user_id", uid!)
        : table.insert({ cosmetic_id: id }));
      if (error && error.code !== "23505")
        throw new Error("Não foi possível atualizar os desejos. Tente novamente.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["atelier", uid] }),
  });
  return { entry, mutation };
}
export async function applyStyledOutfit(
  expected: string[],
  items: string[],
  frame: string,
  tuning: Tuning | null,
  ascended = false,
) {
  const { error } = ascended
    ? await atelierDb.rpc("apply_aura_outfit", {
        p_expected: expected,
        p_items: items,
        p_tuning: tuning,
      })
    : await atelierDb.rpc("apply_styled_outfit", {
        p_expected: expected,
        p_items: items,
        p_frame: frame,
        p_tuning: tuning,
      });
  if (error)
    throw new Error(
      error.message.includes("outfit changed")
        ? "O visual mudou em outra janela. Reabra o editor."
        : error.message.includes("unavailable")
          ? "Uma peça deixou de estar disponível. Confira o plano e o nível e ajuste o visual."
          : "Confira as peças e os ajustes antes de tentar novamente.",
    );
}
export async function editPreset(
  input:
    | { old: string; name: string; copy: boolean; items?: string[]; tuning?: Tuning | null }
    | { name: string; items: string[]; tuning: Tuning | null }
    | { deleteName: string; uid: string },
) {
  const { error } =
    "deleteName" in input
      ? await atelierDb
          .from("outfit_presets")
          .delete()
          .eq("user_id", input.uid)
          .eq("name", input.deleteName)
      : "old" in input
        ? await atelierDb.rpc("edit_aura_preset", {
            p_old: input.old,
            p_name: input.name,
            p_copy: input.copy,
            p_items: input.items ?? null,
            p_tuning: input.tuning ?? null,
          })
        : await atelierDb.rpc("store_outfit_preset", {
            p_name: input.name,
            p_items: input.items,
            p_tuning: input.tuning,
          });
  if (error)
    throw new Error(
      error.code === "23505"
        ? "Esse nome já existe. Escolha outro."
        : error.message.includes("preset limit")
          ? "Você atingiu o limite de visuais. Exclua um para salvar outro."
          : "Não foi possível atualizar seus visuais. Confira as peças e tente novamente.",
    );
}

type Piece = { kind: string; collection_slug?: string | null | undefined };
export function useSetStatus(pieces: Piece[]) {
  const catalog = useAtelierSets(pieces.some((piece) => piece.collection_slug));
  return setStatus(catalog.data ?? [], pieces);
}

// Keep other readers' generated frames out of the catalog payload. A LEFT embed
// filters the nested work, not ownership of banners and other unrelated items.
export async function loadAtelierCatalog(reader: string, framesOnly = false) {
  async function query(installed: boolean) {
    let browse = atelierDb.from("cosmetics").select("*").eq("active", true);
    if (framesOnly) browse = browse.eq("kind", "frame");
    if (installed) browse = browse.is("frame_work_id", null);
    let mine = atelierDb
      .from("user_cosmetics")
      .select(installed ? "cosmetic_id,equipped,work:cosmetics(*)" : "cosmetic_id,equipped")
      .eq("user_id", reader);
    if (installed) mine = mine.not("work.frame_work_id", "is", null).eq("work.active", true);
    return Promise.all([browse.order("sort").order("required_level"), mine]);
  }
  let [items, mine] = await query(true);
  if ([items.error, mine.error].some((e) => e?.code === "42703" || e?.code === "PGRST204"))
    [items, mine] = await query(false);
  if (items.error) throw items.error;
  if (mine.error) throw mine.error;
  const rows = (mine.data ?? []) as unknown as {
    cosmetic_id: string;
    equipped: boolean;
    work?: CosmeticRow | null;
  }[];
  const all = (items.data ?? []) as unknown as CosmeticRow[];
  for (const row of rows)
    if (row.work?.frame_work_id && row.work.active && row.work.kind === "frame") all.push(row.work);
  return {
    all,
    owned: new Set(rows.map((row) => row.cosmetic_id)),
    equipped: new Set(rows.filter((row) => row.equipped).map((row) => row.cosmetic_id)),
  };
}
