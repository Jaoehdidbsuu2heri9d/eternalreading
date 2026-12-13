import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export interface PremiumRpcError { code?: string; message: string }
export function premiumSchemaUnavailable(error: PremiumRpcError | null) {
  return !!error && ["PGRST202", "PGRST205", "42883", "42P01"].includes(error.code ?? "");
}
export async function premiumRpc(db: SupabaseClient<Database>, name: string, args: Record<string, unknown> = {}) {
  // Narrow boundary while the generated Data API types wait for migration 0052.
  const rpc = db.rpc.bind(db) as unknown as (
    name: string, args: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: PremiumRpcError | null }>;
  return rpc(name, args);
}
export async function requirePremiumEntitlement(db: SupabaseClient<Database>) {
  const { data, error } = await premiumRpc(db, "premium_access");
  if (premiumSchemaUnavailable(error)) throw new Error("Os novos benefícios ainda estão em preparação.");
  if (error) throw new Error(error.message);
  const result = z.object({
    plan: z.enum(["free", "eternal", "eternal_sunshine"]),
    validUntil: z.string().nullable(),
  }).parse(data);
  if (result.plan === "free") throw new Error("Uma assinatura ativa é necessária para este benefício.");
  return result;
}
