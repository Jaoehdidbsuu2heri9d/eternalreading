import { expect, test } from "bun:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { assertCurrentCosmeticQuote, buyQuotedCosmetic, createCosmeticQuote, isCosmeticQuoteError, matchesCosmeticPrice } from "../src/lib/cosmetic-shop";

const item = { id: "10000000-0000-4000-8000-000000000001", coin_price: 1400, in_shop: true, active: true };
const quote = createCosmeticQuote(item);

test("shop price bands include each boundary once and exclude absent/invalid prices", () => {
  for (const [price, band] of [[0, "low"], [600, "low"], [601, "mid"], [1500, "mid"], [1501, "high"]] as const) {
    expect(["low", "mid", "high"].filter(filter => matchesCosmeticPrice(price, filter))).toEqual([band]);
  }
  for (const price of [null, -1, NaN, Infinity, 15.5]) {
    expect(["low", "mid", "high"].some(filter => matchesCosmeticPrice(price, filter))).toBe(false);
  }
  expect(matchesCosmeticPrice(null, "all")).toBe(true);
});

test("a quote keeps the catalog price and refuses stale, removed or inactive rows", () => {
  expect(quote).toEqual({ id: item.id, price: 1400 });
  expect(() => assertCurrentCosmeticQuote(item, quote)).not.toThrow();
  expect(() => assertCurrentCosmeticQuote({ ...item, coin_price: 1500 }, quote)).toThrow("O preço mudou");
  expect(() => assertCurrentCosmeticQuote({ ...item, active: false }, quote)).toThrow("unavailable");
  expect(() => assertCurrentCosmeticQuote({ ...item, in_shop: false }, quote)).toThrow("unavailable");
  expect(() => assertCurrentCosmeticQuote(undefined, quote)).toThrow("unavailable");
  for (const coin_price of [null, NaN, -1, 14.5]) expect(() => createCosmeticQuote({ ...item, coin_price })).toThrow();
});

function fakeClient(errors: ({ code: string; message: string } | null)[]) {
  const calls: { name: string; args: unknown }[] = [];
  return {
    calls,
    db: { rpc: async (name: string, args: unknown) => { calls.push({ name, args }); return { error: errors[calls.length - 1] ?? null }; } } as unknown as Pick<SupabaseClient, "rpc">,
  };
}

test("purchase sends the explicit price once to the atomic RPC", async () => {
  const { db, calls } = fakeClient([null]);
  await buyQuotedCosmetic(db, quote);
  expect(calls).toEqual([{ name: "buy_cosmetic_quoted", args: { p_cosmetic: item.id, p_expected_price: 1400 } }]);
});

test("only the exact missing quoted RPC allows pre-migration compatibility", async () => {
  const { db, calls } = fakeClient([{ code: "PGRST202", message: "Could not find public.buy_cosmetic_quoted" }, null]);
  await buyQuotedCosmetic(db, quote);
  expect(calls.map(call => call.name)).toEqual(["buy_cosmetic_quoted", "buy_cosmetic"]);
  expect(calls[1]?.args).toEqual({ p_cosmetic: item.id });
});

test("price, permission, ownership and unrelated missing-function errors never retry or fall back", async () => {
  for (const error of [
    { code: "P0001", message: "price changed" },
    { code: "42501", message: "permission denied for buy_cosmetic_quoted" },
    { code: "P0001", message: "already owned" },
    { code: "PGRST202", message: "Could not find public.another_function" },
    { code: "PGRST203", message: "buy_cosmetic_quoted is ambiguous" },
  ]) {
    const { db, calls } = fakeClient([error]);
    await expect(buyQuotedCosmetic(db, quote)).rejects.toEqual(error);
    expect(calls).toHaveLength(1);
  }
  expect(isCosmeticQuoteError({ code: "42501" })).toBe(true);
  expect(isCosmeticQuoteError({ message: "price changed" })).toBe(true);
  expect(isCosmeticQuoteError({ message: "insufficient coins" })).toBe(false);
});
