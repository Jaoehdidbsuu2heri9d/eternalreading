import { readFileSync, readdirSync } from "node:fs";

const config = (path) => JSON.parse(readFileSync(path, "utf8"));
const expected = config("wrangler.json");
const worker = config(".output/server/wrangler.json");
const ref = readFileSync("supabase/config.toml", "utf8").match(
  /^project_id\s*=\s*"([a-z0-9]+)"/m,
)?.[1];
const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = expected.vars;
if (
  !ref ||
  url !== "https://" + ref + ".supabase.co" ||
  !key.startsWith("sb_publishable_") ||
  worker.name !== expected.name ||
  worker.vars?.SUPABASE_URL !== url ||
  worker.vars.SUPABASE_PUBLISHABLE_KEY !== key ||
  worker.vars.ETERNAL_MAINTENANCE !== expected.vars.ETERNAL_MAINTENANCE
)
  throw new Error("Configuração do Worker divergente. Confira o projeto e refaça o build.");

const assets = ".output/public/assets";
let client = false;
let publisher = false;
for (const name of readdirSync(assets)) {
  if (!name.endsWith(".js")) continue;
  const js = readFileSync(assets + "/" + name, "utf8");
  if (/sb_secret_[a-zA-Z0-9_-]{10,}|-prod\.lovable\.cloud/.test(js)) {
    throw new Error("Chave privada ou servidor antigo encontrado no código público.");
  }
  if (js.includes(url) && js.includes(key)) {
    if (name.startsWith("chapter-publisher.worker-")) publisher = true;
    else client = true;
  }
}
if (!client || !publisher)
  throw new Error("Confira o Supabase no app e no publicador de capítulos.");
console.log("Supabase confirmado no cliente, no publicador e no Worker.");
