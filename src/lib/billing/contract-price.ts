/** Integer BRL cents. Previously contracted amounts are independent of the catalog. */
const legacyPrices = { eternal: 500, eternal_sunshine: 1000 } as const;
const newPrices = { eternal: 800, eternal_sunshine: 1300 } as const;
type PaidPlan = keyof typeof legacyPrices;
function paidPlan(plan: string): PaidPlan {
  if (plan !== "eternal" && plan !== "eternal_sunshine") throw new Error("Plano pago inválido.");
  return plan;
}
export function catalogPrice(plan: string, amount: number | null): number {
  const key = paidPlan(plan);
  if (amount !== legacyPrices[key] && amount !== newPrices[key]) throw new Error("O preço do plano precisa ser verificado pela equipe.");
  return amount;
}
/** Supports publishing before migration 0051. Once the column exists, an
 * invalid snapshot fails closed. Never validate an old contract against the
 * mutable catalog. */
export function contractPrice(row: { plan: string; contract_price_cents?: number | null }): number {
  const plan = paidPlan(row.plan);
  if (!Object.prototype.hasOwnProperty.call(row, "contract_price_cents")) return legacyPrices[plan];
  return catalogPrice(plan, row.contract_price_cents ?? null);
}
export function quotedCatalogPrice(plan: string, amount: number | null, shown: number) {
  const price = catalogPrice(plan, amount);
  if (price !== shown) throw new Error("O preço do plano mudou. Atualize a página e confira o novo valor antes de contratar.");
  return price;
}
export function assertReservationPrice(row: Parameters<typeof contractPrice>[0], quoted: number) {
  if (contractPrice(row) !== quoted) throw new Error("O preço mudou durante a contratação. Nenhuma cobrança foi criada; atualize os planos.");
  return quoted;
}
