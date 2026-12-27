import { eternalSupabase } from "@/lib/eternal-database";
import type { Json } from "@/integrations/supabase/types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
export type Art = {
  id: string;
  hue: number;
  accent: number;
  motif: string;
  title: string;
  signature: string;
  speed: number;
  state: string;
  price: number;
  mine: boolean;
  owned: boolean;
};
export type Studio = {
  items: Art[];
  admin: boolean;
  visiting: boolean;
  balance: number;
  tickets: number;
  today: string;
  equipped: string | null;
};
export type House = {
  id: string;
  surname: string;
  color: number;
  crest: number;
  manor: number;
  heirloom: number | null;
};
export type Member = { uid: string; mentor: string | null; name: string; heirloom: number | null };
export type Family = {
  house: House | null;
  leader: string;
  members: Member[];
  log: { entry: string; created: string }[];
  invites: House[];
  duels: {
    id: string;
    surname: string;
    home: boolean;
    starts: string | null;
    ours: number;
    theirs: number;
  }[];
};
export type Ring = { serial: number; ring: number; sealed: string; names: string };
export type BondsData = {
  friends: {
    id: string;
    peer: string;
    name: string;
    since: string;
    couple: string | null;
    visible: boolean;
    bond: (Ring & { wedding: boolean; proposer: string }) | null;
    album: { moment: string; username: string; id: number; created: string }[];
  }[];
  guests: Ring[];
};
export type Stamp = {
  serial: number;
  finished: string;
  chapters: number;
  slug: string;
  title: string;
  rating: number | null;
};
export type Badge = {
  id: string;
  house: House | null;
  art: Art | null;
  bonds: (Ring & { peer: string; left: boolean; name: string; wedding: boolean })[];
};
export type Action = (op: string, args?: Record<string, Json>) => void;
export async function life<T>(op: string, args: Json = {}) {
  const { data, error } = await eternalSupabase.rpc("eternal_life", { op, args });
  if (error)
    throw new Error(
      error.code === "PGRST202"
        ? "Aguardando a instalação da Eternal Life (0089)."
        : error.code === "23505"
          ? "Este registro já existe."
          : error.message.includes("insufficient")
            ? "Saldo insuficiente."
            : error.code === "P0001"
              ? error.message
              : "Não foi possível salvar. Confira os dados.",
    );
  return data as T;
}
export function useLife<T>(uid: string, op: string, enabled = true) {
  return useQuery({
    queryKey: ["life", uid, op],
    queryFn: () => life<T>(op),
    enabled,
    retry: false,
    staleTime: 15000,
  });
}
export function useChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ op, args }: { op: string; args: Record<string, Json> }) =>
      life<boolean>(op, args),
    onSuccess: async (_, v) => {
      await Promise.all(
        [
          "life",
          "life-profile",
          "life-comments",
          ...(v.op === "buy" ? ["wallet", "coin-history"] : []),
        ].map((k) => qc.invalidateQueries({ queryKey: [k] })),
      );
    },
  });
}
export const motifs: Record<string, string> = {
  moon: "☾",
  rose: "✿",
  ice: "❄",
  star: "✧",
  flame: "♨",
  wave: "≋",
};
export const crests = ["♜", "♛", "☀", "✦", "⚜", "☽"];
export const rings = ["Opala", "Ouro solar", "Safira", "Rubi"];
export const date = (s: string) =>
  new Date(s).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
