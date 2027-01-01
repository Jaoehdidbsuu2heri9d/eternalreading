import type { Manga } from "./types";
import { z } from "zod";

export type WorkStats = {
  trailer: string | null;
  art: string | null;
  exclusive: boolean;
  total: number;
  first: number;
  next: number | null;
  fresh: number;
  debut: string;
  gain: number;
  score: number | null;
};
export type Overview = {
  trending?: { manga_id: string; reads: number }[];
  works: Record<string, WorkStats>;
  sharing: boolean;
  crates: number;
  friends: { username: string; manga_id: string }[];
};
export const sections = {
  resume: "Continue lendo",
  hero: "Destaque",
  readers: "Leitores do dia",
  links: "Atalhos",
  news: "Lançamentos e tendências",
  shelves: "Estantes",
  discover: "Recomendações",
  events: "RPG e eventos",
  journey: "Seu universo",
};
export const colors = {
  auto: "Por obra",
  violet: "Violeta",
  ocean: "Azul",
  gold: "Ouro",
  rose: "Rosa",
};
export type Section = keyof typeof sections;
const ids = Object.keys(sections) as Section[];
const schema = z.object({
  order: z
    .array(z.string())
    .transform((ks) => {
      const order = [...new Set([...ks.filter((k) => ids.includes(k as Section)), ...ids])] as Section[];
      if (!ks.includes("readers")) {
        order.splice(order.indexOf("readers"), 1);
        order.splice(order.indexOf("hero") + 1, 0, "readers");
      }
      return order;
    }),
  hidden: z.array(z.string()),
  genres: z.array(z.string()),
  dismissed: z.array(z.string()),
  compact: z.boolean(),
  save: z.boolean(),
  color: z.enum(["auto", "violet", "ocean", "gold", "rose"]),
});
export type Layout = z.infer<typeof schema>;
export const defaults: Layout = {
  order: ids,
  hidden: [],
  genres: [],
  dismissed: [],
  compact: false,
  save: false,
  color: "auto",
};
export function loadLayout(key: string) {
  try {
    return schema.parse(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return defaults;
  }
}
export function tone(m: Manga | undefined, choice: Layout["color"]) {
  const tones = { violet: "#bb9aff", ocean: "#65dffd", gold: "#fdc164", rose: "#ff90af" };
  if (choice !== "auto") return tones[choice];
  const genres = m?.genres?.map((g) => g.slug).join(" ") ?? "";
  if (/romance|drama/.test(genres)) return tones.rose;
  if (/acao|aventura/.test(genres)) return tones.gold;
  if (/fantasia|magia/.test(genres)) return tones.violet;
  return tones.ocean;
}
export function shelves(
  catalog: Manga[],
  overview: Overview | undefined,
  last: Manga | undefined,
  omit: string[],
  night: boolean,
  genres: string[],
) {
  const stats = overview?.works ?? {};
  const taken = new Set(omit);
  const rows: { id: string; title: string; items: Manga[] }[] = [];
  function add(id: string, title: string, items: Manga[], limit = 8) {
    const fresh = items.filter((m) => !taken.has(m.id)).slice(0, limit);
    if (fresh.length) rows.push({ id, title, items: fresh });
    fresh.forEach((m) => taken.add(m.id));
  }
  const rated = catalog.filter((m) => stats[m.id]);
  const sort = (score: (s: WorkStats) => number) =>
    [...rated].sort((a, b) => score(stats[b.id]!) - score(stats[a.id]!));
  const top = [...catalog]
    .sort((a, b) => b.views - a.views || a.id.localeCompare(b.id))
    .slice(0, 10);
  if (top.length) rows.push({ id: "top", title: "Top 10 Eternal", items: top });
  // Top 10 is an independent chart. Don't let it consume the entire discovery pool.
  const quota = Math.max(2, Math.min(8, Math.floor(catalog.length / 8)));
  add(
    "hot",
    "Explodindo agora",
    sort((s) => s.gain).filter((m) => stats[m.id]!.gain > 0),
    quota,
  );
  if (last)
    add(
      "like",
      "Porque você leu " + last.title,
      catalog.filter(
        (m) =>
          m.id !== last.id && m.genres?.some((g) => last.genres?.some((l) => l.slug === g.slug)),
      ),
      quota,
    );
  if (genres.length)
    add(
      "genres",
      "Seus gêneros favoritos",
      catalog.filter((m) => m.genres?.some((g) => genres.includes(g.slug))),
      quota,
    );
  if (night)
    add(
      "night",
      "Leitura da madrugada",
      catalog.filter((m) =>
        m.genres?.some((g) => /terror|misterio|suspense|sobrenatural/.test(g.slug)),
      ),
      quota,
    );
  add(
    "gems",
    "Pérolas escondidas",
    rated.filter((m) => (stats[m.id]?.score ?? 0) >= 4).sort((a, b) => a.views - b.views),
    quota,
  );
  add(
    "long",
    "Maratona garantida",
    sort((s) => s.total).filter((m) => stats[m.id]!.total > 100),
    quota,
  );
  add(
    "done",
    "Finalizadas",
    catalog.filter((m) => m.status === "completed"),
    quota,
  );
  add(
    "new",
    "Recém-chegadas",
    sort((s) => Date.parse(s.debut)).filter(
      (m) => Date.parse(stats[m.id]!.debut) > Date.now() - 30 * 86400000,
    ),
    quota,
  );
  return rows;
}
