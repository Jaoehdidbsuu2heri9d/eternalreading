export const SHINOBI_PROFILE_STYLES = ["storm", "chakra", "kitsune", "crimson"] as const;
export const MANHWA_PROFILE_STYLES = ["shadow-army", "monarch", "dungeon", "dragon"] as const;
export type ShinobiProfileStyle = (typeof SHINOBI_PROFILE_STYLES)[number];
export type ManhwaProfileStyle = (typeof MANHWA_PROFILE_STYLES)[number];
export const ANIME_PROFILE_STYLES = [...SHINOBI_PROFILE_STYLES, ...MANHWA_PROFILE_STYLES] as const;
export const PROFILE_EFFECT_STYLES = [
  "aurora",
  "starfall",
  "eclipse",
  "embers",
  "prism",
  "sakura",
  "butterflies",
  ...ANIME_PROFILE_STYLES,
] as const;
export type ProfileEffectStyle = (typeof PROFILE_EFFECT_STYLES)[number];
export const PROFILE_EFFECT_LABEL: Record<ProfileEffectStyle, string> = {
  aurora: "Véu da Aurora",
  starfall: "Chuva Astral",
  eclipse: "Eclipse Soberano",
  embers: "Brasas do Monarca",
  prism: "Prisma Arcano",
  sakura: "Jardim de Sakura",
  butterflies: "Valsa das borboletas",
  storm: "Raio Shinobi",
  chakra: "Espiral de Chakra",
  kitsune: "Manto da Raposa",
  crimson: "Olho Carmesim",
  "shadow-army": "Exército das Sombras",
  monarch: "Despertar do Monarca",
  dungeon: "Portal da Masmorra",
  dragon: "Alma do Dragão",
};
export const PROFILE_EFFECT_COLOR: Record<ProfileEffectStyle, string> = {
  aurora: "linear-gradient(120deg,#66d9cb,#a99bd4,#e0b5db)",
  starfall: "linear-gradient(120deg,#6c8fd6,#b8cbef,#e3d0f5)",
  eclipse: "linear-gradient(120deg,#ad6886,#e6bb78,#f5dec0)",
  embers: "linear-gradient(120deg,#ac4058,#e79d65,#f7d299)",
  prism: "linear-gradient(120deg,#87dce0,#a5a5e5,#e4b5de)",
  butterflies: "linear-gradient(135deg,#7248ce,#bc94ff,#fff0bd)",
  sakura: "linear-gradient(120deg,#ad6c91,#e0afc1,#f3d5df)",
  storm: "linear-gradient(135deg,#2776d9,#51cfff,#c9f5ff)",
  chakra: "linear-gradient(135deg,#3669ed,#53bfff,#a8f5ff)",
  kitsune: "linear-gradient(135deg,#ff742f,#ffbc50,#ffdba1)",
  crimson: "linear-gradient(135deg,#4d1428,#e6455f,#ff8a8f)",
  "shadow-army": "linear-gradient(135deg,#2d163f,#8744ff,#b58aff)",
  monarch: "linear-gradient(135deg,#4b306e,#8b7cff,#b2e4ff)",
  dungeon: "linear-gradient(135deg,#172740,#428bff,#ad83ff)",
  dragon: "linear-gradient(135deg,#15445e,#57ddb9,#9feef0)",
};

export function isShinobiProfileStyle(value: string): value is ShinobiProfileStyle {
  return SHINOBI_PROFILE_STYLES.includes(value as ShinobiProfileStyle);
}

export function isManhwaProfileStyle(value: string): value is ManhwaProfileStyle {
  return MANHWA_PROFILE_STYLES.includes(value as ManhwaProfileStyle);
}

export function isAnimeProfileStyle(
  value: string | undefined,
): value is ShinobiProfileStyle | ManhwaProfileStyle {
  return !!value && (isShinobiProfileStyle(value) || isManhwaProfileStyle(value));
}

/** Existing admin effect names remain usable; unknown strings never become CSS. */
export function profileEffectStyle(value: string | null | undefined): ProfileEffectStyle | null {
  if (PROFILE_EFFECT_STYLES.includes(value as ProfileEffectStyle))
    return value as ProfileEffectStyle;
  const legacy: Record<string, ProfileEffectStyle> = {
    aura: "aurora",
    magic: "aurora",
    orbit: "starfall",
    galaxy: "starfall",
    dark: "eclipse",
    fire: "embers",
    neon: "prism",
    electric: "prism",
    lightning: "prism",
    ice: "prism",
  };
  return value && Object.hasOwn(legacy, value) ? legacy[value]! : null;
}
