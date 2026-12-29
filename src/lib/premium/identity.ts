import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const memberChoice = z.enum([
  "auto",
  "off",
  "royal",
  "abyss",
  "aurora",
  "sunshine",
  "eclipse",
  "celestial",
]);
export type MemberChoice = z.infer<typeof memberChoice>;
export type MemberStyle = Exclude<MemberChoice, "auto" | "off">;

const identitySchema = z.object({
  user_id: z.string().uuid(),
  plan: z.enum(["free", "eternal", "eternal_sunshine"]),
  member_frame: memberChoice.optional(),
  member_nick: memberChoice.optional(),
  member_emblem: memberChoice.optional(),
  loyalty_name: z.string().nullable(),
  loyalty_months: z.number().int().nonnegative(),
});
export type PremiumIdentity = z.infer<typeof identitySchema>;

/** Narrow public decoration only. Missing new schema never prevents reading comments. */
export async function fetchPremiumIdentities(ids: string[]) {
  const identities = new Map<string, PremiumIdentity>();
  const unique = [...new Set(ids)].filter((id) => z.string().uuid().safeParse(id).success);
  const rpc = supabase.rpc.bind(supabase) as unknown as (
    name: "premium_public_identity",
    args: { p_ids: string[] },
  ) => PromiseLike<{ data: unknown; error: unknown }>;
  for (let offset = 0; offset < unique.length; offset += 100) {
    const { data, error } = await rpc("premium_public_identity", {
      p_ids: unique.slice(offset, offset + 100),
    });
    if (error) return identities;
    const parsed = z.array(identitySchema).safeParse(data);
    if (!parsed.success) return identities;
    for (const row of parsed.data) identities.set(row.user_id, row);
  }
  return identities;
}

export function premiumNameClass(plan: string | undefined) {
  return plan === "eternal_sunshine"
    ? "text-amber-200 decoration-amber-200/50"
    : plan === "eternal"
      ? "text-violet-200 decoration-violet-200/50"
      : "";
}

export function memberStyle(
  identity: PremiumIdentity | null | undefined,
  part: "member_frame" | "member_nick" | "member_emblem",
): MemberStyle | null {
  if (!identity || identity.plan === "free") return null;
  const choice = identity[part];
  if (choice === "off") return null;
  if (!choice || choice === "auto")
    return identity.plan === "eternal_sunshine" ? "sunshine" : "royal";
  if (identity.plan === "eternal" && !["royal", "abyss", "aurora"].includes(choice)) return null;
  return choice;
}
