/**
 * Test-only import boundary for the thin browser harness.
 * Production uses src/lib/loot.functions.ts through the TanStack Start build.
 * Crate rules remain covered by their dedicated tests.
 */
export async function getLootCenter() {
  return { unavailable: true };
}

export async function buyLootCrate(): Promise<never> {
  throw new Error("Crate purchases are not exercised by this UI harness.");
}

export async function openLootCrate(): Promise<never> {
  throw new Error("Crate opening is not exercised by this UI harness.");
}
