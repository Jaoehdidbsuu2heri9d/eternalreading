import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { premiumRpc, premiumSchemaUnavailable } from "@/lib/premium/access.server";
import type { AdminPremiumDashboard, PremiumAvailability, PremiumHub, PremiumAppearanceState } from "@/lib/premium/types";

const unavailable: PremiumAvailability = {
  available: false,
  allowances: { eternal: { coins: 0, choices: 0, presets: 0 }, eternal_sunshine: { coins: 0, choices: 0, presets: 0 } },
};

export const getPremiumAvailability = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PremiumAvailability> => {
    const { data, error } = await premiumRpc(context.supabase, "premium_availability");
    if (premiumSchemaUnavailable(error)) return unavailable;
    if (error) throw new Error(error.message);
    return data as PremiumAvailability;
  });

/** Small read-only appearance request for the application shell; never locks accounts. */
export const getPremiumAppearance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PremiumAppearanceState> => {
    const { data, error } = await premiumRpc(context.supabase, "premium_appearance");
    if (premiumSchemaUnavailable(error)) return { available: false, plan: "free", validUntil: null, preferences: { themeId: null, skinId: null } };
    if (error) throw new Error(error.message);
    return data as PremiumAppearanceState;
  });

// POST: idempotently records already verified cycles and permanent loyalty badges.
// No transfer of Coins, external billing or subscription mutation happens here.
export const getPremiumHub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PremiumHub> => {
    const { data, error } = await premiumRpc(context.supabase, "premium_hub");
    if (premiumSchemaUnavailable(error)) return {
      ...unavailable, plan: "free", validUntil: null, subscription: null, cycle: null,
      balance: 0, collection: [], history: [], loyalty: { paidMonths: 0, milestones: [] },
      preferences: { themeId: null, skinId: null }, presets: [],
    };
    if (error) throw new Error(error.message);
    return data as PremiumHub;
  });

export const claimPremiumCoins = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({ cycleId: z.string().uuid() }).parse(value))
  .handler(async ({ data, context }) => {
    const result = await premiumRpc(context.supabase, "premium_claim_coins", { p_cycle: data.cycleId });
    if (result.error) throw new Error(result.error.message);
    return z.object({ claimed: z.boolean(), amount: z.number().int().nonnegative() }).parse(result.data);
  });

export const claimPremiumCosmetic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({ cycleId: z.string().uuid(), cosmeticId: z.string().uuid() }).parse(value))
  .handler(async ({ data, context }) => {
    const result = await premiumRpc(context.supabase, "premium_claim_cosmetic", { p_cycle: data.cycleId, p_cosmetic: data.cosmeticId });
    if (result.error) throw new Error(result.error.message);
    return z.object({ claimed: z.boolean(), claimId: z.string().uuid() }).parse(result.data);
  });

export const savePremiumPreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({
    themeId: z.enum(["royal", "sunshine", "abyss", "aurora", "eclipse", "celestial"]).nullable(),
    skinId: z.enum(["celestial", "eclipse", "royal", "sunshine", "arcana"]).nullable(),
  }).parse(value))
  .handler(async ({ data, context }) => {
    const result = await premiumRpc(context.supabase, "premium_save_preferences", { p_theme: data.themeId, p_skin: data.skinId });
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });

export const savePremiumPreset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({ name: z.string().trim().min(1).max(40) }).parse(value))
  .handler(async ({ data, context }) => {
    const result = await premiumRpc(context.supabase, "premium_save_preset", { p_name: data.name });
    if (result.error) throw new Error(result.error.message);
    return { id: z.string().uuid().parse(result.data) };
  });
const PresetInput = z.object({ presetId: z.string().uuid() });
export const applyPremiumPreset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator((value) => PresetInput.parse(value))
  .handler(async ({ data, context }) => {
    const result = await premiumRpc(context.supabase, "premium_apply_preset", { p_preset: data.presetId });
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });
export const deletePremiumPreset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator((value) => PresetInput.parse(value))
  .handler(async ({ data, context }) => {
    const result = await premiumRpc(context.supabase, "premium_delete_preset", { p_preset: data.presetId });
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });

export const getAdminPremiumDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminPremiumDashboard> => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Acesso restrito à administração.");
    const { data, error } = await premiumRpc(context.supabase, "admin_premium_dashboard");
    if (premiumSchemaUnavailable(error)) return { ...unavailable, enabled: false, catalog: [], cosmetics: [], stats: { paidCycles: 0, coinClaims: 0, cosmeticClaims: 0 } };
    if (error) throw new Error(error.message);
    return data as AdminPremiumDashboard;
  });
export const adminSavePremiumSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({
    enabled: z.boolean(), eternalCoins: z.number().int().min(0).max(100000), eternalChoices: z.number().int().min(0).max(10),
    sunshineCoins: z.number().int().min(0).max(100000), sunshineChoices: z.number().int().min(0).max(10),
  }).parse(value))
  .handler(async ({ data, context }) => {
    const result = await premiumRpc(context.supabase, "admin_save_premium_settings", {
      p_enabled: data.enabled, p_eternal_coins: data.eternalCoins, p_eternal_choices: data.eternalChoices,
      p_sunshine_coins: data.sunshineCoins, p_sunshine_choices: data.sunshineChoices,
    });
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });
export const adminSavePremiumCatalog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({
    cosmeticId: z.string().uuid(), requiredPlan: z.enum(["eternal", "eternal_sunshine"]), active: z.boolean(), sort: z.number().int().min(-100000).max(100000),
  }).parse(value))
  .handler(async ({ data, context }) => {
    const result = await premiumRpc(context.supabase, "admin_save_premium_catalog", {
      p_cosmetic: data.cosmeticId, p_plan: data.requiredPlan, p_active: data.active, p_sort: data.sort,
    });
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });
