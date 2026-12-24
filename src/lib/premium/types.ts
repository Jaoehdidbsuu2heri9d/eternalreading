import type { CosmeticRow } from "@/lib/cosmetics";

export type PremiumPlan = "free" | "eternal" | "eternal_sunshine";
export type PaidPremiumPlan = Exclude<PremiumPlan, "free">;
export interface PremiumAllowance { coins: number; choices: number; presets: number; talents?: number }
export interface PremiumAvailability {
  available: boolean;
  allowances: Record<PaidPremiumPlan, PremiumAllowance>;
}
export interface PremiumSubscription {
  id: string;
  provider: string;
  status: string;
  currentPeriodEnd: string | null;
  renewalCanceled: boolean;
}
export interface PremiumCycle {
  id: string;
  plan: PaidPremiumPlan;
  startsAt: string;
  endsAt: string;
  coins: number;
  coinsClaimed: boolean;
  coinsAlreadyGranted: number;
  coinsToClaim: number;
  choices: number;
  choicesUsed: number;
  available: boolean;
}
export interface PremiumCosmetic extends CosmeticRow {
  requiredPlan: PaidPremiumPlan;
  owned: boolean;
}
export interface PremiumClaim {
  id: string;
  kind: "coins" | "cosmetic";
  name: string;
  amount: number | null;
  createdAt: string;
}
export interface PremiumPreset {
  id: string;
  name: string;
  cosmeticIds: string[];
  createdAt: string;
  updatedAt: string;
}
export interface PremiumPreferences { themeId: string | null; skinId: string | null }
export interface PremiumAppearanceState {
  available: boolean;
  plan: PremiumPlan;
  validUntil: string | null;
  preferences: PremiumPreferences;
}
export interface PremiumHub extends PremiumAvailability {
  plan: PremiumPlan;
  validUntil: string | null;
  subscription: PremiumSubscription | null;
  cycle: PremiumCycle | null;
  balance: number;
  collection: PremiumCosmetic[];
  history: PremiumClaim[];
  loyalty: { paidMonths: number; milestones: { months: number; title: string; earned: boolean; cosmeticId: string }[] };
  preferences: PremiumPreferences;
  presets: PremiumPreset[];
}
export interface AdminPremiumCatalogEntry {
  cosmeticId: string;
  name: string;
  kind: string;
  rarity: string;
  requiredPlan: PaidPremiumPlan;
  active: boolean;
  sort: number;
}
export interface AdminPremiumDashboard extends PremiumAvailability {
  enabled: boolean;
  catalog: AdminPremiumCatalogEntry[];
  cosmetics: { id: string; name: string; kind: string; rarity: string }[];
  stats: { paidCycles: number; coinClaims: number; cosmeticClaims: number };
}
