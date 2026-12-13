import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const identitySchema = z.object({
  user_id: z.string().uuid(), plan: z.enum(["free", "eternal", "eternal_sunshine"]),
  loyalty_name: z.string().nullable(), loyalty_months: z.number().int().nonnegative(),
});
export type PremiumIdentity = z.infer<typeof identitySchema>;

/** Narrow public decoration only. Missing new schema never prevents reading comments. */
export async function fetchPremiumIdentities(ids: string[]) {
  const identities = new Map<string, PremiumIdentity>();
  const unique = [...new Set(ids)].filter(id => z.string().uuid().safeParse(id).success);
  const rpc = supabase.rpc.bind(supabase) as unknown as (
    name: "premium_public_identity", args: { p_ids: string[] },
  ) => PromiseLike<{ data: unknown; error: unknown }>;
  for (let offset = 0; offset < unique.length; offset += 100) {
    const { data, error } = await rpc("premium_public_identity", { p_ids: unique.slice(offset, offset + 100) });
    if (error) return identities;
    const parsed = z.array(identitySchema).safeParse(data);
    if (!parsed.success) return identities;
    for (const row of parsed.data) identities.set(row.user_id, row);
  }
  return identities;
}

export function premiumNameClass(plan: string | undefined) {
  return plan === "eternal_sunshine" ? "text-amber-200 decoration-amber-200/50" : plan === "eternal" ? "text-violet-200 decoration-violet-200/50" : "";
}
