import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { CosmeticRow } from "@/lib/cosmetics";

export interface Drop {
  rarity: string;
  weight: number;
  amount: number;
  items: string[];
}
export interface Spec {
  start?: string;
  image?: string;
  path?: string;
  limit?: number;
  activity?: number;
  reads?: number;
  answer?: string;
  hint?: string;
  items?: string[];
  price?: number;
  amount?: number;
  token?: string;
  coupon?: number;
  options?: string[];
  drops?: Drop[];
  metric?: string;
  goal?: number;
}
export type Rule = {
  id: string;
  kind: string;
  name: string;
  body: string;
  day: number;
  active: boolean;
  spec: Spec;
};
export type Piece = CosmeticRow & { owned: boolean; equipped: boolean };
export interface Entry {
  ref: string;
  kind: string;
  label: string;
  amount: number;
  items: string[];
  token: string | null;
  result: string | null;
  stamp: string;
  username?: string;
}
export interface Home {
  active: boolean;
  admin: boolean;
  day: number;
  serverTime: string;
  start: string;
  introduced: boolean;
  rules: Rule[];
  log: Entry[];
  items: Piece[];
  metrics: Record<string, number>;
  mail: { letter: string; received: string; opened: string | null }[];
  votes: Record<string, Record<string, number>> | null;
}
export interface Receipt {
  amount?: number;
  items?: string[];
  result?: string;
  error?: string;
}
export type Run = (op: string, id?: string, payload?: object) => Promise<boolean>;
export type Controls = { home: Home; run: Run; busy: boolean; live: boolean; uid: string };
export const metricNames: Record<string, string> = {
  reads: "capítulos validados",
  works: "obras lidas",
  days: "presentes diários",
  riddles: "enigmas resolvidos",
  hunts: "visitantes encontrados",
  votes: "votos",
  items: "peças",
  activity: "atividades",
};
export const tickets: Record<string, string> = {
  spin: "1 giro",
  double: "2 giros",
  chest: "Baú surpresa",
  epic: "Baú épico",
  founder: "Baú dos Fundadores",
};
export const kinds: Record<string, string> = {
  day: "Presente",
  mission: "Missão",
  letter: "Carta",
  shop: "Produto",
  honor: "Premiação",
  riddle: "Enigma",
  hunt: "Caça",
  draw: "Sorteio",
  poll: "Votação",
  event: "Evento",
};
export function dateAt(start: string, day: number) {
  return new Date(Date.parse(start + "T12:00:00Z") + (day - 1) * 86400000).toLocaleDateString(
    "pt-BR",
    { day: "2-digit", month: "short", timeZone: "America/Sao_Paulo" },
  );
}
export function summary(home: Home, s: Spec) {
  return [
    s.amount ? `${s.amount} Cristais` : "",
    s.token ? tickets[s.token] : "",
    s.coupon ? `Cupom de ${s.coupon} Cristais` : "",
    ...(s.items?.map((id) => home.items.find((x) => x.slug === id)?.name) ?? []),
  ]
    .filter(Boolean)
    .join(" · ");
}
const db = supabase as SupabaseClient;
export async function view<T>(section: string, page = 0): Promise<T> {
  const { data, error } = await db.rpc("ball_view", { section, page_no: page });
  if (error) throw new Error("Não foi possível consultar o salão.");
  return data;
}
export async function action(op: string, id = "", payload: object = {}): Promise<Receipt> {
  const { data, error } = await db.rpc("ball_action", { op, key_id: id, payload });
  if (error)
    throw new Error(
      error.code === "P0001"
        ? error.message
        : "Não foi possível concluir. Verifique os dados e tente novamente.",
    );
  if (data.error) throw new Error(data.error);
  return data;
}
export type Brief = {
  serverTime?: string;
  introduced?: boolean;
  active: boolean;
  admin: boolean;
  start: string;
  image: string;
  day: number;
  hunt: { id: string; name: string; path: string; image: string }[] | null;
};
export function useBrief(uid?: string) {
  return useQuery({
    queryKey: ["ball", uid, "brief"],
    queryFn: () => view<Brief>("brief"),
    enabled: !!uid,
    staleTime: 60000,
    retry: false,
    refetchInterval: ({ state }) => {
      const data = state.data;
      if (!data?.active || data.day > 6) return 300000;
      const boundary =
        Date.parse(data.start + "T00:00:00-03:00") + Math.max(0, data.day) * 86400000;
      const now = data.serverTime
        ? Date.parse(data.serverTime) + Date.now() - state.dataUpdatedAt
        : Date.now();
      return Math.min(300000, Math.max(1500, boundary - now + 200));
    },
  });
}

export async function yearStory(year: number | null): Promise<import("./YearStory").Story> {
  const { data, error } = await db.rpc("eternal_year_story", { p_year: year });
  if (error || !data) throw new Error("Retrospectiva indisponível.");
  return data;
}
