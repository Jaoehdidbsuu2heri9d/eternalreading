import { goldFor, type Gold } from "./supreme";
import type { SupabaseClient } from "@supabase/supabase-js";

export const COSMETIC_PRICE_FILTERS = [
  { value: "all", label: "Todos os preços" },
  { value: "low", label: "Até 600 Coins" },
  { value: "mid", label: "De 601 a 1.500 Coins" },
  { value: "high", label: "Acima de 1.500 Coins" },
] as const;

export function matchesCosmeticPrice(price: number | null, filter: string) {
  if (filter === "all") return true;
  if (price === null || !Number.isSafeInteger(price) || price < 0) return false;
  if (filter === "low") return price <= 600;
  if (filter === "mid") return price > 600 && price <= 1500;
  return filter === "high" && price > 1500;
}

export type CosmeticQuote = { id: string; price: number };

export function createCosmeticQuote(item: { id: string; coin_price: number | null }): CosmeticQuote {
  if (item.coin_price === null || !Number.isSafeInteger(item.coin_price) || item.coin_price < 0) {
    throw new Error("Este item não tem um preço disponível. Atualize a loja.");
  }
  return { id: item.id, price: item.coin_price };
}

export function assertCurrentCosmeticQuote(item: { id: string; coin_price: number | null; active: boolean; in_shop?: boolean } | undefined, quote: CosmeticQuote) {
  if (!item?.active || !item.in_shop || item.id !== quote.id) throw new Error("unavailable");
  if (item.coin_price !== quote.price) throw new Error("O preço mudou. Reabra o item e confira o valor atualizado antes de confirmar.");
}

export type GoldReceipt = { house: Gold; number: number };

/** Prefer the atomic quote check. Only an absent RPC permits rolling-deploy compatibility. */
export async function buyQuotedCosmetic(db: Pick<SupabaseClient, "rpc">, quote: CosmeticQuote, slug?: string): Promise<GoldReceipt | undefined> {
  if (!Number.isSafeInteger(quote.price) || quote.price < 0) throw new Error("Preço inválido. Atualize a loja.");
  const house = goldFor(slug);
  if (house) {
    const { data, error } = await db.rpc("buy_eternalgold_quoted", {
      p_cosmetic: quote.id,
      p_expected_price: quote.price,
    });
    if (error) throw error;
    return { house, number: data };
  }
  const { error } = await db.rpc("buy_cosmetic_quoted", { p_cosmetic: quote.id, p_expected_price: quote.price });
  if (!error) return;
  if (error.code === "PGRST202" && error.message.includes("buy_cosmetic_quoted")) {
    const legacy = await db.rpc("buy_cosmetic", { p_cosmetic: quote.id });
    if (legacy.error) throw legacy.error;
    return;
  }
  throw error;
}

export function isCosmeticQuoteError(error: { message?: string; code?: string }) {
  return error.code === "42501" || /price|preço|permission|denied/i.test(error.message ?? "");
}
