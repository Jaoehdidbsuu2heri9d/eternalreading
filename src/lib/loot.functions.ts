import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { INVENTORY_PAGE_SIZE, lootDayStart } from "@/lib/loot-vault";

type LootDb = SupabaseClient;

async function requireAdmin(context: { supabase: SupabaseClient; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || !data) throw new Error("Acesso restrito à administração.");
}

const CrateIdInput = z.object({ crateId: z.string().uuid() });

export const getLootCenter = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((value) => z.object({ page: z.number().int().min(0).max(100000) }).parse(value))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const start = data.page * INVENTORY_PAGE_SIZE;
    const today = lootDayStart();
    const [settings, crates, owned, openings, wallet, rewards, daily] = await Promise.all([
      db.from("loot_settings").select("*").eq("id", 1).maybeSingle(),
      db.from("loot_crate_types").select("*").order("sort_order"),
      // PostgREST anti-join: filter opened crates before paginating, independently of history.
      db
        .from("user_loot_crates")
        .select("id, crate_type_id, source, source_chapter_id, created_at, loot_openings()", {
          count: "exact",
        })
        .eq("user_id", context.userId)
        .is("loot_openings", null)
        .order("created_at", { ascending: false })
        .order("id")
        .range(start, start + INVENTORY_PAGE_SIZE - 1),
      db
        .from("loot_openings")
        .select(
          "id, reward_name, reward_rarity, created_at, duplicate_converted, coins_awarded, user_loot_crates(crate_type_id)",
        )
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(100),
      db.from("coin_wallets").select("balance").eq("user_id", context.userId).maybeSingle(),
      db.from("loot_crate_rewards").select("id, crate_type_id, reward_type, cosmetic_id, coin_amount, weight")
        .eq("active", true),
      db
        .from("user_loot_crates")
        .select("id", { count: "exact", head: true })
        .eq("user_id", context.userId)
        .eq("source", "reading")
        .gte("created_at", today),
    ]);
    const results = [settings, crates, owned, openings, wallet, rewards, daily];
    const schemaNotReady = results.some((result) =>
      result.error && (result.error.code === "PGRST205" || result.error.code === "42P01"),
    );
    if (schemaNotReady) {
      return {
        settings: null,
        dailyDrops: 0,
        inventoryCount: 0,
        resetAt: null,
        crates: [],
        inventory: [],
        history: [],
        balance: wallet.data?.balance ?? 0,
        unavailable: true,
      };
    }
    for (const result of results) {
      // Another tab can empty the last inventory page between requests.
      if (result === owned && start > 0 && result.error?.code === "PGRST103") continue;
      if (result.error) throw result.error;
    }

    const cosmeticIds = [...new Set((rewards.data ?? [])
      .map((reward) => reward.cosmetic_id).filter((id): id is string => !!id))];
    const cosmeticResult = cosmeticIds.length
      ? await db
          .from("cosmetics")
          .select("id, slug, name, description, rarity, preview, kind, user_cosmetics(cosmetic_id)")
          .in("id", cosmeticIds)
          .eq("active", true)
          .eq("user_cosmetics.user_id", context.userId)
      : { data: [], error: null };
    if (cosmeticResult.error) throw cosmeticResult.error;

    const cosmetics = new Map(
      (cosmeticResult.data ?? []).map(({ user_cosmetics, ...item }) => [
        item.id,
        { ...item, owned: !!user_cosmetics?.length },
      ]),
    );
    const rewardRows = (rewards.data ?? [])
      .map((reward) => ({
        ...reward,
        cosmetic: reward.cosmetic_id ? cosmetics.get(reward.cosmetic_id) ?? null : null,
      }))
      .filter((reward) => reward.reward_type === "coins" || !!reward.cosmetic);
    const crateRows = (crates.data ?? []).map((crate) => ({
      ...crate,
      rewards: rewardRows.filter((reward) => reward.crate_type_id === crate.id),
    }));
    const crateMap = new Map(crateRows.map((crate) => [crate.id, crate]));
    const inventory = (owned.data ?? []).map((crate) => ({
      ...crate,
      crate: crateMap.get(crate.crate_type_id) ?? null,
    }));
    const history = (openings.data ?? []).map((opening) => ({
      ...opening,
      crate: crateMap.get(opening.user_loot_crates?.crate_type_id) ?? null,
    }));

    return {
      settings: settings.data,
      dailyDrops: daily.count ?? 0,
      inventoryCount: owned.count ?? inventory.length,
      resetAt: Date.parse(today) + 86_400_000,
      crates: crateRows,
      inventory,
      history,
      balance: wallet.data?.balance ?? 0,
      unavailable: false,
    };
  });

export const buyLootCrate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value) =>
    z
      .object({
        crateId: z.string().uuid(),
        requestId: z.string().uuid(),
        expectedPrice: z.number().int().positive(),
      })
      .parse(value),
  )
  .handler(async ({ data, context }) => {
    const { data: offer, error: offerError } = await context.supabase
      .from("loot_crate_types")
      .select("coin_price")
      .eq("id", data.crateId)
      .eq("active", true)
      .eq("in_shop", true)
      .maybeSingle();
    if (offerError) throw offerError;
    if (offer?.coin_price !== data.expectedPrice) throw new Error("crate price changed");
    const rpc = context.supabase.rpc.bind(context.supabase) as unknown as (
      name: string, args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data: crateId, error } = await rpc("buy_loot_crate", {
      p_crate: data.crateId, p_request: data.requestId,
    });
    if (error) throw new Error(error.message);
    return { crateId: z.string().uuid().parse(crateId) };
  });

export const openLootCrate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => CrateIdInput.parse(value))
  .handler(async ({ data, context }) => {
    const rpc = context.supabase.rpc.bind(context.supabase) as unknown as (
      name: string, args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data: reward, error } = await rpc("open_loot_crate", { p_crate: data.crateId });
    if (error) throw new Error(error.message);
    return reward as {
      opening_id: string;
      crate_name: string;
      crate_rarity: string;
      reward_type: "cosmetic" | "coins";
      original_reward_type: "cosmetic" | "coins";
      reward_name: string;
      reward_rarity: string;
      reward_description: string;
      reward_preview: string | null;
      reward_metadata: {
        kind?: string;
        animation?: string;
        media_url?: string | null;
        media_path?: string | null;
        media_type?: string;
        effect?: { style?: string; intensity?: number; speed?: number; size?: number } | null;
      };
      coins_awarded: number;
      duplicate_converted: boolean;
      cosmetic_id: string | null;
    };
  });

export const getAdminLootDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as LootDb;
    const [settings, crates, rewards, cosmetics, totalCrates, totalOpenings] = await Promise.all([
      db.from("loot_settings").select("*").eq("id", 1).single(),
      db.from("loot_crate_types").select("*").order("sort_order"),
      db.from("loot_crate_rewards").select("*").order("created_at", { ascending: false }),
      db.from("cosmetics").select("id, name, rarity, kind, active").eq("active", true).order("name"),
      db.from("user_loot_crates").select("id", { count: "exact", head: true }),
      db.from("loot_openings").select("id", { count: "exact", head: true }),
    ]);
    for (const result of [settings, crates, rewards, cosmetics, totalCrates, totalOpenings]) {
      if (result.error) throw result.error;
    }
    return {
      settings: settings.data,
      crates: crates.data ?? [],
      rewards: rewards.data ?? [],
      cosmetics: cosmetics.data ?? [],
      stats: { distributed: totalCrates.count ?? 0, opened: totalOpenings.count ?? 0 },
    };
  });

const AdminSettingsInput = z.object({
  enabled: z.boolean(),
  dropChance: z.number().min(0).max(100),
  dailyLimit: z.number().int().min(0).max(100),
  duplicateCoins: z.number().int().min(0).max(100000),
});
export const adminSaveLootSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => AdminSettingsInput.parse(value))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const rpc = context.supabase.rpc.bind(context.supabase) as unknown as (
      name: string, args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { error } = await rpc("admin_save_loot_settings", {
      p_enabled: data.enabled, p_drop_chance: data.dropChance,
      p_daily_limit: data.dailyLimit, p_duplicate_coins: data.duplicateCoins,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const AdminCrateInput = z.object({
  id: z.string().uuid().nullable(),
  slug: z.string().regex(/^[a-z0-9-]{3,40}$/),
  name: z.string().min(2).max(60),
  description: z.string().max(240),
  rarity: z.enum(["common", "rare", "epic", "legendary", "mythic"]),
  active: z.boolean(),
  inShop: z.boolean(),
  coinPrice: z.number().int().positive().nullable(),
  dropWeight: z.number().int().min(0).max(100000),
  sortOrder: z.number().int(),
});
export const adminSaveLootCrate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => AdminCrateInput.parse(value))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const rpc = context.supabase.rpc.bind(context.supabase) as unknown as (
      name: string, args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data: id, error } = await rpc("admin_save_loot_crate", {
      p_id: data.id, p_slug: data.slug, p_name: data.name,
      p_description: data.description, p_rarity: data.rarity,
      p_active: data.active, p_in_shop: data.inShop, p_coin_price: data.coinPrice,
      p_drop_weight: data.dropWeight, p_sort_order: data.sortOrder,
    });
    if (error) throw new Error(error.message);
    return { id: z.string().uuid().parse(id) };
  });

const AdminRewardInput = z.object({
  id: z.string().uuid().nullable(),
  crateTypeId: z.string().uuid(),
  rewardType: z.enum(["cosmetic", "coins"]),
  cosmeticId: z.string().uuid().nullable(),
  coinAmount: z.number().int().positive().nullable(),
  weight: z.number().int().min(1).max(100000),
  active: z.boolean(),
});
export const adminSaveLootReward = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => AdminRewardInput.parse(value))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const rpc = context.supabase.rpc.bind(context.supabase) as unknown as (
      name: string, args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data: id, error } = await rpc("admin_save_loot_reward", {
      p_id: data.id, p_crate_type_id: data.crateTypeId, p_reward_type: data.rewardType,
      p_cosmetic_id: data.cosmeticId, p_coin_amount: data.coinAmount,
      p_weight: data.weight, p_active: data.active,
    });
    if (error) throw new Error(error.message);
    return { id: z.string().uuid().parse(id) };
  });

export const adminIssueLootCrate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({
    username: z.string().min(3).max(24),
    crateId: z.string().uuid(),
    reason: z.string().trim().min(3).max(200),
  }).parse(value))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile, error: profileError } = await supabaseAdmin.from("profiles")
      .select("id").ilike("username", data.username).maybeSingle();
    if (profileError) throw profileError;
    if (!profile) throw new Error("Leitor não encontrado.");
    const rpc = context.supabase.rpc.bind(context.supabase) as unknown as (
      name: string, args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data: id, error } = await rpc("admin_issue_loot_crate", {
      p_user: profile.id, p_crate: data.crateId, p_reason: data.reason,
    });
    if (error) throw new Error(error.message);
    return { id: z.string().uuid().parse(id) };
  });
