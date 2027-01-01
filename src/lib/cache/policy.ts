import { z } from "zod";

export const scopes = [
  "catalog",
  "chapters",
  "latest",
  "readable",
  "rank",
  "guilds",
  "shop",
  "scans",
] as const;
export type Scope = (typeof scopes)[number];
export const labels: Record<Scope, string> = {
  catalog: "Início, catálogo, obras e gêneros",
  chapters: "Capítulos publicados",
  latest: "Lançamentos",
  readable: "Obras com páginas",
  rank: "Rankings de leitores",
  guilds: "Guildas",
  shop: "Coleções da loja",
  scans: "Scans parceiras",
};

export const requestSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("catalog"), sort: z.enum(["updated", "popular", "alpha"]) }).strict(),
  z.object({ kind: z.literal("work"), slug: z.string().regex(/^[a-z0-9-]{1,150}$/) }).strict(),
  z.object({ kind: z.literal("chapters"), id: z.string().uuid() }).strict(),
  z
    .object({
      kind: z.literal("latest"),
      limit: z.union([z.literal(8), z.literal(12), z.literal(40)]),
    })
    .strict(),
  ...(["home", "genres", "scans", "readable", "daily", "ranking", "guilds", "shop"] as const).map((kind) =>
    z.object({ kind: z.literal(kind) }).strict(),
  ),
]);
export type SharedRequest = z.infer<typeof requestSchema>;
export const actionSchema = z.union([
  z.object({ action: z.enum(["status", "ping"]) }).strict(),
  z.object({ action: z.literal("expire"), scope: z.enum(scopes) }).strict(),
]);
export type AdminAction = z.infer<typeof actionSchema>;

export function policy(request: SharedRequest, now: number) {
  const rule = (
    group: Scope,
    ttl: number,
    local: number,
    variant: string = request.kind,
    hotOnly = false,
  ) => ({ group, ttl, local, variant, hotOnly });
  switch (request.kind) {
    case "home":
      return rule("catalog", 60, 20);
    case "catalog":
      return rule("catalog", request.sort === "popular" ? 300 : 120, 30, "catalog:" + request.sort);
    case "work":
      return rule("catalog", 120, 25, "work:" + request.slug, true);
    case "chapters":
      return rule("chapters", 60, 15, "chapters:" + request.id, true);
    case "genres":
      return rule("catalog", 600, 60);
    case "scans":
      return rule("scans", 600, 60);
    case "latest":
      return rule("latest", 30, 12, "latest:" + request.limit);
    case "readable":
      return rule("readable", 60, 25);
    // Separate days even when a leader expires after midnight in São Paulo.
    case "daily":
      return rule("rank", 120, 40, "daily:" + new Date(now - 10800000).toISOString().slice(0, 10));
    case "ranking":
      return rule("rank", 300, 60);
    case "guilds":
      return rule("guilds", 300, 60);
    case "shop":
      return rule("shop", 600, 60);
  }
}
