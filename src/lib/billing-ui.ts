/** Rótulos de assinatura/pagamento usados nas telas. */
export const SUB_STATUS_LABEL: Record<string, string> = {
  active: "Ativa", trialing: "Em teste", pending: "Aguardando pagamento", past_due: "Pagamento atrasado",
  canceled: "Cancelada (sem renovação)", expired: "Expirada", paused: "Pausada",
};
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: "Pendente", CONFIRMED: "Confirmado", RECEIVED: "Recebido", RECEIVED_IN_CASH: "Recebido",
  OVERDUE: "Atrasado", REFUNDED: "Estornado", REFUND_REQUESTED: "Estorno pedido", DELETED: "Removido",
  CHARGEBACK_REQUESTED: "Contestado",
};
export const METHOD_LABEL: Record<string, string> = { PIX: "PIX", CREDIT_CARD: "Cartão", BOLETO: "Boleto", UNDEFINED: "—" };
export const formatBRL = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });


type BillingEnvironment = "production" | "sandbox";
function hostedInvoiceUrl(raw: string | null | undefined, environment: BillingEnvironment): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const hosts = environment === "production" ? ["asaas.com", "www.asaas.com"] : ["sandbox.asaas.com", "www.sandbox.asaas.com"];
    return url.protocol === "https:" && hosts.includes(url.hostname) && !url.username && !url.password && !url.port &&
      url.pathname.startsWith("/i/") ? url.href : null;
  } catch { return null; }
}

/** A Pix response may not silently fall back to a hosted production invoice.
 * Explicit Sandbox responses retain the existing, clearly identified test flow.
 * Unknown/older server responses fail closed instead of opening a stale link. */
export function subscriptionCheckoutDestination(result: { kind?: string; url?: string | null; subscriptionId?: string | null }, method: "PIX" | "CREDIT_CARD") {
  if (method === "PIX" && result.kind === "pix" && result.subscriptionId && result.url === null) {
    return { kind: "pix" as const, subscriptionId: result.subscriptionId };
  }
  if (result.kind === "card" && method === "CREDIT_CARD") {
    const url = hostedInvoiceUrl(result.url, "production");
    if (url) return { kind: "hosted" as const, url, sandbox: false };
  }
  if (result.kind === "sandbox") {
    const url = hostedInvoiceUrl(result.url, "sandbox");
    if (url) return { kind: "hosted" as const, url, sandbox: true };
  }
  throw new Error("O pagamento não está disponível nesta versão. Atualize a página e consulte Minha assinatura. Não crie outra cobrança.");
}

type HistoryPayment = {
  subscription_id: string | null;
  external_id: string;
  provider: string;
  billing_type: string | null;
  status: string;
  paid_at: string | null;
  invoice_url: string | null;
};
type HistorySubscription = {
  id: string;
  provider: string;
  billing_type: string | null;
  status: string;
  cancel_at_period_end: boolean;
};

export function subscriptionInvoiceAction(payment: HistoryPayment, subscriptions: readonly HistorySubscription[]) {
  const none = { kind: "none" as const };
  if (payment.paid_at || !["PENDING", "OVERDUE"].includes(payment.status)) return none;
  const sub = subscriptions.find(row => row.id === payment.subscription_id && row.provider === payment.provider);
  if (!sub || sub.cancel_at_period_end || !["pending", "active", "past_due"].includes(sub.status)) return none;
  if (payment.provider === "asaas") {
    // Asaas can record a Pix-payable monthly invoice as BOLETO.
    if (sub.billing_type === "PIX") {
      if (["PIX", "BOLETO"].includes(payment.billing_type ?? "") && /^pay_[A-Za-z0-9_]+$/.test(payment.external_id)) {
        return { kind: "pix" as const, subscriptionId: sub.id, paymentId: payment.external_id };
      }
      return none;
    }
    if (sub.billing_type !== "CREDIT_CARD" || payment.billing_type !== "CREDIT_CARD") return none;
    const url = hostedInvoiceUrl(payment.invoice_url, "production");
    return url ? { kind: "hosted" as const, url, sandbox: false } : none;
  }
  if (payment.provider === "asaas_sandbox") {
    const url = hostedInvoiceUrl(payment.invoice_url, "sandbox");
    return url ? { kind: "hosted" as const, url, sandbox: true } : none;
  }
  return none;
}
