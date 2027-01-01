// No URL, user ID or query parameters leave the current tab. The admin can
// explicitly save aggregate navigation times on this device as a baseline.
const sections: Record<string, string> = {
  inicio: "Início",
  ler: "Leitor",
  obra: "Obra",
  perfil: "Perfil",
  ranking: "Ranking",
  loja: "Loja",
  favoritos: "Biblioteca",
  rpg: "RPG",
  explorar: "Explorar",
  atualizacoes: "Lançamentos",
};
type Sample = { total: number; count: number };
const samples = new Map<string, Sample>();
export function recordNavigation(path: string, ms: number) {
  const key = path.split("/")[1] ?? "";
  if (!Object.hasOwn(sections, key) || !Number.isFinite(ms) || ms <= 0) return;
  const item = samples.get(key) ?? { count: 0, total: 0 };
  samples.set(key, { total: item.total + ms, count: item.count + 1 });
}
const storageKey = "eternal:v5:nav-reference";
export function markBaseline() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ at: Date.now(), values: Object.fromEntries(samples) }),
    );
    samples.clear();
    return true;
  } catch {
    return false;
  }
}
export function navigationReport() {
  let previous: { at: number; values: Record<string, Sample> } | null = null;
  try {
    previous = JSON.parse(localStorage.getItem(storageKey) ?? "null");
  } catch {
    /* optional */
  }
  const mean = (sample: Sample | undefined) =>
    sample && Number.isFinite(sample.total) && Number.isInteger(sample.count) && sample.count > 0
      ? Math.round(sample.total / sample.count)
      : null;
  return {
    at: Number.isFinite(previous?.at) ? Number(previous?.at) : null,
    rows: Object.entries(sections)
      .map(([key, name]) => ({
        name,
        current: mean(samples.get(key)),
        count: samples.get(key)?.count ?? 0,
        previous: mean(previous?.values?.[key]),
      }))
      .filter((row) => row.current !== null || row.previous !== null),
  };
}
