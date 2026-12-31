import { eternalSupabase } from "@/lib/eternal-database";

export type Realm = {
  name: string;
  domain: string;
  stage: number;
  alignment: string;
  lineage: string | null;
  relic: string | null;
  victories: number;
};
export type Artifact = {
  label: string;
  rarity: string;
  technique: string;
  power: number;
  period: number;
};
export type Listing = {
  label: string;
  price: number;
  art?: string | null;
  artifact?: Artifact | null;
  stat?: number;
  boost?: number;
};
export type LivingState = {
  accountDays?: number;
  readingDays?: number;
  listings?: number;
  arts?:
    | { id: string; label: string; level: number; stat: number; boost: number; equipped: boolean }[]
    | null;
  inventoryOffset?: number;
  offersOffset?: number;
  balance: number;
  role: keyof typeof import("@/lib/rpg").classes | null;
  path: import("./Sovereignty").Reign & {
    steps: number;
    studies: Record<string, number>;
    fate: string;
    goal: number;
    fulfilled: boolean;
    contracts: number;
    mission: string | null;
    objective: string | null;
    deadline: string | null;
    progress: number;
    slain: number;
    foe: number;
    health: number;
    visitors: boolean;
    voice: string | null;
    reply: string | null;
    journal: string[];
    encounters: number;
    exhibit: string | null;
    eclipse: boolean;
  };
  total: number;
  bonus: number;
  realm: Realm;
  visit: Realm | null;
  day: string;
  eclipse: boolean;
  edict: string;
  news: { name: string; feat: string }[] | null;
  crowns: { name: string; owner: string | null; until: string; mine: boolean }[];
  vote: string | null;
  votes: Record<string, number> | null;
  trade: boolean;
  items: (Listing & { id: string; offer: string | null; acquired: string })[] | null;
  market: (Listing & { offer: string; seller: string })[] | null;
  friends: { id: string; name: string; open: boolean; invited: boolean }[] | null;
  duels:
    | {
        week: string;
        opponent: string;
        name: string;
        pending: boolean;
        score: number;
        other: number | null;
        current_week: boolean;
        settled: boolean;
      }[]
    | null;
};
export async function living(op = "hub", arg?: string) {
  const { data, error } = await eternalSupabase.rpc(
    "living_system",
    arg === undefined ? { op } : { op, arg },
  );
  if (error || !data)
    throw new Error(
      error?.message === "insufficient coins"
        ? "Saldo de EC insuficiente."
        : error?.code === "P0001"
          ? error.message
          : "O Sistema não respondeu. Atualize e tente novamente.",
    );
  return {
    ...(data as unknown as LivingState),
    inventoryOffset: op === "inventory" ? Number(arg) : 0,
    offersOffset: op === "offers" ? Number(arg) : 0,
  };
}
