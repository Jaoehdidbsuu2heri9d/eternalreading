import { houseFor, type House } from "./supreme";

export const auraKinds = ["shadow", "ruby", "divine", "void", "phoenix", "swords"] as const;
export type Aura = (typeof auraKinds)[number];
export function auraFor(slug?: string | null) {
  return auraKinds.find((k) => slug === "aura-" + k);
}
export const relicKinds = [
  "cat",
  "bunny",
  "berry",
  "jelly",
  "sakura",
  "heart",
  "koi",
  "moth",
  "bolt",
  "frost",
  "oni",
  "eclipse",
  "raven",
  "kraken",
  "rose",
  "time",
] as const;
export type Relic = (typeof relicKinds)[number];
export type Entrance = Aura | Relic | House;
export function relicFor(slug?: string | null) {
  return slug?.startsWith("relic-") ? relicKinds.find((key) => slug === "relic-" + key) : undefined;
}
export function entranceFor(slug?: string | null) {
  return houseFor(slug, "frame") ?? relicFor(slug) ?? auraFor(slug);
}
export const auraNames = [
  "Latente",
  "Despertar",
  "Ascensão",
  "Soberano",
  "Monarca",
  "Divindade",
] as const;
export type Tuning = {
  stage?: number | undefined;
  speed: number;
  intensity: number;
  color: string | null;
};
export const normalTuning: Tuning = { speed: 1, intensity: 1, color: null };
export const milestones = [0, 10, 100, 500, 1000] as const;
export const stageNames = ["Ovo", "Filhote", "Guardião", "Ascendente", "Lendário"] as const;
export function stageFor(reads: number) {
  return milestones.reduce<number>((level, min, i) => (reads >= min ? i : level), 0);
}
export function evolves(slug?: string | null) {
  return !!auraFor(slug) || slug === "ascensao-dragon" || slug === "ascensao-phoenix";
}
export function styleFor(tuning?: Tuning | null): Tuning {
  const t = tuning ?? normalTuning;
  return {
    ...(t.stage === undefined ? {} : { stage: t.stage }),
    speed: t.speed >= 0.5 && t.speed <= 2 ? t.speed : 1,
    intensity: t.intensity >= 0 && t.intensity <= 1.5 ? t.intensity : 1,
    color: t.color && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : null,
  };
}
export type SetInfo = { slug: string; name: string; accent: string; kinds: string[] };
type Piece = { kind: string; collection_slug?: string | null | undefined };
export function setStatus(sets: SetInfo[], pieces: Piece[]) {
  const choices = sets
    .map((set) => {
      const missing = set.kinds.filter(
        (kind) => !pieces.some((p) => p.kind === kind && p.collection_slug === set.slug),
      );
      return { ...set, missing, count: set.kinds.length - missing.length };
    })
    .filter((set) => set.count > 0);
  return choices.sort(
    (a, b) =>
      Number(!b.missing.length) - Number(!a.missing.length) ||
      b.count - a.count ||
      a.slug.localeCompare(b.slug),
  )[0];
}
export function serial(n: number, size: number) {
  return "Nº " + String(n).padStart(String(size).length, "0") + " / " + size;
}

export function progression(slug: string, reads: number, thresholds?: number[], choice?: number) {
  const aura = !!auraFor(slug);
  const levels = aura ? (thresholds ?? [0]) : milestones;
  const names = aura ? auraNames : stageNames;
  const unlocked = levels.reduce<number>((n, limit, i) => (reads >= limit ? i : n), 0);
  const active = choice !== undefined && choice >= 0 && choice <= unlocked ? choice : unlocked;
  return { levels, names, unlocked, active, next: levels[unlocked + 1] };
}
