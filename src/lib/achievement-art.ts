export const ACHIEVEMENT_TIERS = {
  comum: { label: "Comum", color: "#cbd5e1", metal: "#64748b", dark: "#1e293b", shape: "M40 6 66 17V43Q66 61 40 76Q14 61 14 43V17Z", rank: 0 },
  incomum: { label: "Incomum", color: "#86efac", metal: "#22c55e", dark: "#12382a", shape: "M40 4 66 17 73 43 58 66 40 77 22 66 7 43 14 17Z", rank: 1 },
  raro: { label: "Rara", color: "#93c5fd", metal: "#3b82f6", dark: "#142b56", shape: "M40 3 72 25 65 57 40 77 15 57 8 25Z", rank: 2 },
  epico: { label: "Épica", color: "#d8b4fe", metal: "#a855f7", dark: "#3b1b59", shape: "M40 3 52 13 68 13 68 29 78 40 68 51 68 65 52 65 40 78 28 65 12 65 12 51 2 40 12 29 12 13 28 13Z", rank: 3 },
  lendario: { label: "Lendária", color: "#fde68a", metal: "#d97706", dark: "#493015", shape: "M40 3 51 16 70 9 65 32 76 43 65 57 57 72 40 78 23 72 15 57 4 43 15 32 10 9 29 16Z", rank: 4 },
  mitico: { label: "Mítica", color: "#fda4af", metal: "#f43f5e", dark: "#4c152d", shape: "M40 1 51 17 68 10 63 29 79 40 63 51 68 70 51 63 40 79 29 63 12 70 17 51 1 40 17 29 12 10 29 17Z", rank: 5 },
  secreto: { label: "Secreta", color: "#b4a5ef", metal: "#71648e", dark: "#221b35", shape: "M40 4 65 14 76 40 65 66 40 76 15 66 4 40 15 14Z", rank: 6 },
} as const;
export type AchievementTierKey = keyof typeof ACHIEVEMENT_TIERS;
export function achievementTier(rarity: string, hidden = false) {
  const key: AchievementTierKey = hidden ? "secreto" : Object.prototype.hasOwnProperty.call(ACHIEVEMENT_TIERS, rarity) ? rarity as AchievementTierKey : "comum";
  return { key, ...ACHIEVEMENT_TIERS[key] };
}
export function achievementProgress(goal: number, progress: number, unlocked: boolean, hidden = false) {
  if (hidden) return 0;
  if (unlocked) return 100;
  return Number.isFinite(goal) && Number.isFinite(progress) && goal > 0 ? Math.max(0, Math.min(100, Math.round(progress / goal * 100))) : 0;
}
export function displayAchievement<T extends { name: string; description: string; icon: string | null; rarity: string; category: string; is_secret: boolean; unlocked_at: string | null; xp_reward: number; coin_reward: number; title_reward: string | null; cosmetic_name: string | null; extra_reward: string | null; unlock_text: string | null; goal: number; progress: number; featured: boolean; owners_pct: number }>(a: T): T {
  if (!a.is_secret || a.unlocked_at) return a;
  return { ...a, name: "Conquista Secreta", description: "Algumas histórias só aparecem para quem procura.", icon: "lock", rarity: "secreto", category: "secreta", xp_reward: 0, coin_reward: 0, title_reward: null, cosmetic_name: null, extra_reward: null, unlock_text: null, goal: 0, progress: 0, featured: false, owners_pct: 0 };
}
