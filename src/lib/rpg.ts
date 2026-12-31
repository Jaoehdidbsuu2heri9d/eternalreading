import { Crown, WandSparkles, Swords, Shield, Skull } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
export const classes = {
  monarch: { name: "Monarca", tone: "#ffc763", art: "aureon", Icon: Crown },
  mage: { name: "Arquimago", tone: "#83e3ff", art: "lyra", Icon: WandSparkles },
  assassin: { name: "Assassino", tone: "#ff8986", art: "ronin", Icon: Swords },
  paladin: { name: "Paladino", tone: "#f9eca8", art: "seraphine", Icon: Shield },
  necromancer: { name: "Necromante", tone: "#ca99ff", art: "umbra", Icon: Skull },
};
export const honors = {
  secret: "Oráculo dos Cinco Mundos",
  weekly: "Peregrino das Estantes",
  boss: "Flagelo dos Titãs",
  raid: "Arauto da Invasão",
};
export const stages = ["Iniciado", "Desperto", "Ascendente", "Lendário"];
export const branches = [
  [
    ["sigil", "Brasão", "Recorte de cristal"],
    ["aura", "Aura", "Luz da classe"],
    ["halo", "Coroa", "Duplo anel"],
  ],
  [
    ["rune", "Runa", "Inscrição dourada"],
    ["shine", "Fulgor", "Brilho nas letras"],
    ["stars", "Constelação", "Estrelas laterais"],
  ],
  [
    ["spark", "Faísca", "+2 de dano ao alcançar 5 capítulos na semana"],
    ["rupture", "Ruptura", "+4 de dano ao alcançar 10 capítulos na semana"],
    ["meteor", "Meteoro", "+8 de dano ao alcançar 20 capítulos na semana"],
  ],
  [
    ["scout", "Vigia", "Bônus de 5% na investida"],
    ["breach", "Brecha", "Eleva o bônus da investida para 15%"],
    ["siege", "Conquista", "Eleva o bônus da investida para 30%"],
  ],
] as const;
export const levels = [10, 50, 200];
export type Hero = {
  role: keyof typeof classes;
  honor: keyof typeof honors | "";
  skills: string[];
  stage: number;
};
export type Hub = Omit<Hero, "stage" | "role"> & {
  role: Hero["role"] | null;
  total: number;
  points: number;
  today: number;
  week: number;
  world: number;
  bossBonus?: number;
  raidPct?: number;
  baseStrike?: number;
  variety: number;
  cycle: string;
  daily: boolean;
  weekly: boolean;
  secret: boolean;
  boss: boolean;
  titles: (keyof typeof honors)[];
  guild: string | null;
  opponent: string | null;
  opponentName: string | null;
  previous: { against: string; score: number; defense: number } | null;
  attack: number;
  defense: number;
  sent: number | null;
  strike: number;
};
export async function rpg<T>(name: string, params: Record<string, string>, signal?: AbortSignal) {
  const query = (supabase as SupabaseClient).rpc(name, params);
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error) throw error;
  return data as T;
}
