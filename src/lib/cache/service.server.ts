import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { SharedReads } from "./reads.server";
import { Transport } from "./redis.server";
import type { AdminAction, SharedRequest } from "./policy";
import { loadPublished } from "./source.server";

type Db = SupabaseClient<Database>;
const instances = new Map<string, SharedReads>();
export function instance(host: string) {
  const env = process.env;
  const db = new URL(env["SUPABASE_URL"]!).hostname;
  const stage = env["UPSTASH_CACHE_ENV"] || host;
  const prefix = ["eternal", "v1", db, encodeURIComponent(stage)].join(":");
  let cache = instances.get(prefix);
  if (!cache) {
    if (instances.size >= 5) instances.delete(instances.keys().next().value!);
    cache = new SharedReads(new Transport(prefix, env));
    instances.set(prefix, cache);
  }
  return cache;
}
function versions(db: Db) {
  return async () => {
    const { data, error } = await (db as SupabaseClient)
      .rpc("shared_read_versions")
      .abortSignal(AbortSignal.timeout(1200));
    return error ? null : data;
  };
}
export async function serve(cache: SharedReads, db: Db, request: SharedRequest) {
  try {
    return {
      json: await cache.read(request, versions(db), () => loadPublished(db, request)),
      failed: false,
      code: null,
    };
  } catch (error) {
    // Preserve the existing single retry for transient reads, without sending
    // raw database errors or replaying a failed query through a second path.
    const code = (error as { code?: unknown } | null)?.code;
    return {
      json: null,
      failed: true,
      code:
        typeof code === "string" && /^(08\w{3}|53\w{3}|57P0[123]|57014|PGRST00[0-3])$/.test(code)
          ? code
          : null,
    };
  }
}
export async function manage(cache: SharedReads, db: Db, userId: string, action: AdminAction) {
  const { data, error } = await db.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || data !== true) throw new Error("Acesso restrito.");
  let message: string | null = null;
  if (action.action === "expire") {
    const result = await (db as SupabaseClient).rpc("admin_expire_reads", {
      p_scope: action.scope,
    });
    if (result.error) throw new Error("Falha ao invalidar. Confira a migração 0121.");
    cache.forget(action.scope);
    message = "Versão renovada. Outras instâncias reconhecem a mudança em até 10 s.";
  }
  if (action.action === "ping") {
    try {
      const pong = await cache.transport.run((redis) => redis.ping());
      message = pong === "PONG" ? "Redis respondeu ao teste." : "Resposta inesperada do Redis.";
    } catch {
      message = "Teste indisponível. Confira a configuração e o limite de comandos.";
    }
  }
  if (cache.transport.configured) await cache.revision(versions(db));
  return { ...cache.status(), message };
}
