import { expect, test } from "bun:test";
import { ACHIEVEMENT_TIERS, achievementTier, achievementProgress, displayAchievement } from "../src/lib/achievement-art";
test("all seven rarity tiers have distinct shapes and known fallback", () => {
  expect(Object.keys(ACHIEVEMENT_TIERS)).toHaveLength(7);
  expect(new Set(Object.values(ACHIEVEMENT_TIERS).map(t => t.shape)).size).toBe(7);
  expect(achievementTier("unknown").key).toBe("comum");
  expect(achievementTier("constructor").key).toBe("comum");
  expect(achievementTier("mitico", true).key).toBe("secreto");
});
test("progress is bounded and a permanent unlock remains complete", () => {
  expect(achievementProgress(10,8,false)).toBe(80);
  expect(achievementProgress(10,-4,false)).toBe(0);
  expect(achievementProgress(10,99,false)).toBe(100);
  expect(achievementProgress(0,0,false)).toBe(0);
  expect(achievementProgress(10,0,true)).toBe(100);
  expect(achievementProgress(10,10,false,true)).toBe(0);
});
test("unrevealed secret never exposes name, icon, rewards or completion through display data", () => {
  const secret = { name: "Private title", description: "Private condition", icon: "crown", rarity: "mitico", category: "leitura", is_secret: true, unlocked_at: null, xp_reward: 500, coin_reward: 100, title_reward: "Private", cosmetic_name: "Private", extra_reward: "Private", unlock_text: "Private", goal: 20, progress: 19, featured: true, owners_pct: 4, hint: "Pista pública" };
  expect(displayAchievement(secret)).toMatchObject({ name: "Conquista Secreta", rarity: "secreto", icon: "lock", xp_reward: 0, coin_reward: 0, title_reward: null, cosmetic_name: null, extra_reward: null, progress: 0, goal: 0, featured: false, owners_pct: 0, hint: "Pista pública" });
  const earned = { ...secret, unlocked_at: "2026-12-12T00:00:00Z" };
  expect(displayAchievement(earned)).toEqual(earned);
});
