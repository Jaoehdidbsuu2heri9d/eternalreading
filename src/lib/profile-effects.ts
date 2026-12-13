export const PROFILE_EFFECT_STYLES = ["aurora", "starfall", "eclipse", "embers", "prism", "sakura"] as const;
export type ProfileEffectStyle = typeof PROFILE_EFFECT_STYLES[number];
export const PROFILE_EFFECT_LABEL: Record<ProfileEffectStyle, string> = {
  aurora: "Véu da Aurora", starfall: "Chuva Astral", eclipse: "Eclipse Soberano",
  embers: "Brasas do Monarca", prism: "Prisma Arcano", sakura: "Jardim de Sakura",
};
export const PROFILE_EFFECT_COLOR: Record<ProfileEffectStyle, string> = {
  aurora: "linear-gradient(120deg,#66d9cb,#a99bd4,#e0b5db)",
  starfall: "linear-gradient(120deg,#6c8fd6,#b8cbef,#e3d0f5)",
  eclipse: "linear-gradient(120deg,#ad6886,#e6bb78,#f5dec0)",
  embers: "linear-gradient(120deg,#ac4058,#e79d65,#f7d299)",
  prism: "linear-gradient(120deg,#87dce0,#a5a5e5,#e4b5de)",
  sakura: "linear-gradient(120deg,#ad6c91,#e0afc1,#f3d5df)",
};

/** Existing admin effect names remain usable; unknown strings never become CSS. */
export function profileEffectStyle(value: string | null | undefined): ProfileEffectStyle | null {
  if (PROFILE_EFFECT_STYLES.includes(value as ProfileEffectStyle)) return value as ProfileEffectStyle;
  const legacy: Record<string, ProfileEffectStyle> = {
    aura: "aurora", magic: "aurora", orbit: "starfall", galaxy: "starfall", dark: "eclipse",
    fire: "embers", neon: "prism", electric: "prism", lightning: "prism", ice: "prism",
  };
  return value && Object.hasOwn(legacy, value) ? legacy[value]! : null;
}
