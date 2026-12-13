import type { PlanTier } from "@/lib/types";

export type PremiumThemeId = "royal" | "sunshine" | "abyss" | "aurora" | "eclipse" | "celestial";
export type PremiumSkinId = "celestial" | "eclipse" | "royal" | "sunshine" | "arcana";
export type VisualPlan = Exclude<PlanTier, "free">;

export interface PremiumTheme {
  id: PremiumThemeId;
  name: string;
  description: string;
  plan: VisualPlan;
  background: string;
  surface: string;
  primary: string;
  accent: string;
  ornament: "crown" | "sun" | "moon" | "aurora" | "flame" | "bloom";
}

export const PREMIUM_THEMES: readonly PremiumTheme[] = [
  { id: "royal", name: "Eternal Royal", description: "Ametista, veludo e um toque de realeza.", plan: "eternal", background: "#100d1b", surface: "#201a31", primary: "#c5a8ff", accent: "#e6ce9b", ornament: "crown" },
  { id: "abyss", name: "Night Abyss", description: "Azul profundo para atravessar a madrugada.", plan: "eternal", background: "#0a141e", surface: "#142837", primary: "#8acfea", accent: "#b3bdf7", ornament: "moon" },
  { id: "aurora", name: "Aurora Dream", description: "Jade e violeta na luz do horizonte.", plan: "eternal", background: "#0b181a", surface: "#163034", primary: "#91dfcc", accent: "#cdb3f3", ornament: "aurora" },
  { id: "sunshine", name: "Sunshine Gold", description: "Âmbar, ouro e a luz de um novo capítulo.", plan: "eternal_sunshine", background: "#18130c", surface: "#302719", primary: "#edc879", accent: "#ffdcad", ornament: "sun" },
  { id: "eclipse", name: "Eclipse Flame", description: "Rubi e cobre para uma presença marcante.", plan: "eternal_sunshine", background: "#1a0e14", surface: "#321e29", primary: "#f6a597", accent: "#e8b4db", ornament: "flame" },
  { id: "celestial", name: "Celestial Bloom", description: "Flores estelares em tons de lilás e rosa.", plan: "eternal_sunshine", background: "#181120", surface: "#302138", primary: "#e1b0ec", accent: "#b8ccfb", ornament: "bloom" },
];

export interface DragonPalette { body: string; light: string; deep: string; wing: string; glow: string }
export interface PremiumSkin {
  id: PremiumSkinId;
  name: string;
  description: string;
  plan: VisualPlan;
  palette: DragonPalette;
}

export const PREMIUM_SKINS: readonly PremiumSkin[] = [
  { id: "celestial", name: "Fagulha Celestial", description: "Escamas de gelo e uma pequena constelação.", plan: "eternal", palette: { body: "#91d9fa", light: "#e3f7ff", deep: "#30668f", wing: "#bcc8fd", glow: "#91d9fa" } },
  { id: "royal", name: "Fagulha Royal", description: "Um manto de ametista com detalhes dourados.", plan: "eternal", palette: { body: "#b39aee", light: "#eee4ff", deep: "#634489", wing: "#e2c48d", glow: "#c9acf6" } },
  { id: "sunshine", name: "Fagulha Sunshine", description: "A companhia dourada dos seus melhores dias.", plan: "eternal_sunshine", palette: { body: "#f3bc62", light: "#fff0cf", deep: "#976329", wing: "#ffdd90", glow: "#ffd37d" } },
  { id: "eclipse", name: "Fagulha Eclipse", description: "Um guardião de rubi com asas da noite.", plan: "eternal_sunshine", palette: { body: "#c67e91", light: "#ffe0e9", deep: "#683951", wing: "#a29ad8", glow: "#f49ca7" } },
  { id: "arcana", name: "Fagulha Arcana", description: "Runas de jade e uma chama de magia antiga.", plan: "eternal_sunshine", palette: { body: "#84d7be", light: "#d6faee", deep: "#2d716b", wing: "#b6acfb", glow: "#8de8cd" } },
];

const PLAN_RANK: Record<PlanTier, number> = { free: 0, eternal: 1, eternal_sunshine: 2 };

/** Presentation only; every save/apply is independently authorized by the server. */
export function canUsePremiumVisual(plan: string, required: VisualPlan) {
  return (PLAN_RANK[plan as PlanTier] ?? 0) >= PLAN_RANK[required];
}

export function hasCurrentVisualEntitlement(available: boolean, plan: string, validUntil: string | null, now = Date.now()) {
  if (!available || !canUsePremiumVisual(plan, "eternal")) return false;
  return validUntil === null || Number.isFinite(Date.parse(validUntil)) && Date.parse(validUntil) > now;
}

export function resolvePremiumAppearance(input: {
  available: boolean;
  plan: string;
  validUntil: string | null;
  themeId: string | null;
  skinId: string | null;
}, now = Date.now()): { theme: PremiumTheme | null; skin: PremiumSkin | null } {
  if (!hasCurrentVisualEntitlement(input.available, input.plan, input.validUntil, now)) return { theme: null, skin: null };
  const theme = PREMIUM_THEMES.find((item) => item.id === input.themeId);
  const skin = PREMIUM_SKINS.find((item) => item.id === input.skinId);
  return {
    theme: theme && canUsePremiumVisual(input.plan, theme.plan) ? theme : null,
    skin: skin && canUsePremiumVisual(input.plan, skin.plan) ? skin : null,
  };
}
