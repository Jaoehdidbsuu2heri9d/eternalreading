import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { SharedRequest } from "./policy";

// Reuse the role query already used by the menu. This only chooses between two
// authenticated reads. It never grants any permission on the server.
let retryAfter = 0;
let browserQueries: QueryClient | undefined;
// The chapter upload worker imports media helpers, never the Start server runtime.
let getSharedRead: typeof import("./cache.functions").getSharedRead | undefined;
export function bindReadClient(client: QueryClient, reader: NonNullable<typeof getSharedRead>) {
  if (typeof window !== "undefined") {
    browserQueries = client;
    getSharedRead = reader;
  }
}
async function needsPreview() {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user.id;
  if (!user || !browserQueries) return true;
  const roles = await browserQueries.fetchQuery({
    queryKey: ["my-roles", user],
    staleTime: 60000,
    retry: false,
    queryFn: async () => {
      const result = await supabase.from("user_roles").select("role").eq("user_id", user);
      if (result.error) throw result.error;
      return result.data.map((r) => r.role as string);
    },
  });
  return roles.includes("admin") || roles.includes("owner");
}
export async function sharedRows<T>(
  request: SharedRequest,
  signal?: AbortSignal,
): Promise<T[] | null> {
  if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
  if (!getSharedRead || retryAfter > Date.now()) return null;
  let response;
  try {
    if (["work", "catalog", "chapters", "latest"].includes(request.kind) && (await needsPreview()))
      return null;
    response = await getSharedRead({ data: request, ...(signal ? { signal } : {}) });
  } catch {
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    retryAfter = Date.now() + 15000;
    return null; // Previous build, disabled endpoint or unreachable Start worker.
  }
  if (response?.failed) {
    throw Object.assign(new Error("Não foi possível carregar os dados."), { code: response.code });
  }
  // Missing migration or disabled service. Avoid an extra round trip on each page.
  if (response?.json === null) retryAfter = Date.now() + 30000;
  return response?.json ? (JSON.parse(response.json) as T[]) : null;
}
export async function sharedQuery<T>(
  request: SharedRequest,
  query: PromiseLike<{ data: T[] | null; error: unknown }>,
  signal?: AbortSignal,
) {
  const data = await sharedRows<T>(request, signal);
  return data ? { data, error: null } : await query;
}
