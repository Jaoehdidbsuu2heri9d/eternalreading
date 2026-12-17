import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

import type { PaymentProvider } from "./provider.server";
import { contractPrice } from "./contract-price";

export const paymentSchema = z.object({
  id: z.string().min(1), customer: z.string().min(1), subscription: z.string().nullish(), status: z.string(),
  value: z.number().nonnegative(), originalValue: z.number().nullish(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), billingType: z.string().nullish(),
  invoiceUrl: z.string().url().nullish(),
});

export async function asaasConnectionCall<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (process.env["ASAAS_CONNECTION_ENV"] !== "production") throw new Error("Confirme a conexão Asaas de produção antes de usar assinaturas reais.");
  const key = process.env["ASAAS_CONNECTION_KEY"], token = process.env["LOVABLE_API_KEY"];
  if (!key || !token) throw new Error("Asaas não está conectado ao site.");
  const response = await fetch(`https://connector-gateway.lovable.dev/asaas/${path}`, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${token}`, "X-Connection-Api-Key": key, "Content-Type": "application/json" },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
    signal: AbortSignal.timeout(20_000),
    // Older Cloudflare compatibility dates support manual, but reject "error"
    // before sending the request. Never follow a redirect carrying credentials.
    redirect: "manual",
  });
  if (response.type === "opaqueredirect" || response.redirected || (response.status >= 300 && response.status < 400)) {
    console.error("Asaas gateway returned an unexpected redirect");
    throw new Error("O Asaas retornou um redirecionamento inesperado. Nenhuma nova tentativa de cobrança será feita automaticamente.");
  }
  if (!response.ok) {
    // Responses can contain CPF, email or payment details. Log only the status.
    console.error("Asaas connection request failed", response.status);
    throw new Error(`Asaas recusou a solicitação (${response.status}). Nenhuma nova tentativa de cobrança será feita automaticamente.`);
  }
  return await response.json() as T;
}

export function safeAsaasInvoice(value: string | null | undefined) {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== "https:" || !["asaas.com", "www.asaas.com"].includes(url.hostname) || url.username || url.password || url.port || !url.pathname.startsWith("/i/")) {
    throw new Error("Endereço de pagamento não pertence ao Asaas de produção.");
  }
  return url.href;
}

export function validConnectionWebhookToken(token: string | undefined) {
  return !!token && token.length >= 32 && token.length <= 255 && !/\s/.test(token) && !token.startsWith("$aact_");
}

export function assertLiveBillingReady() {
  if (process.env["ASAAS_LIVE_BILLING_ENABLED"] !== "true") {
    throw new Error("Os pagamentos reais estão em preparação. Nenhuma cobrança foi criada.");
  }
  if (process.env["ASAAS_CONNECTION_ENV"] !== "production" || !process.env["ASAAS_CONNECTION_KEY"] || !process.env["LOVABLE_API_KEY"] || !validConnectionWebhookToken(process.env["ASAAS_CONNECTION_WEBHOOK_TOKEN"])) {
    throw new Error("A confirmação dos pagamentos ainda não está configurada. Nenhuma cobrança foi criada.");
  }
}

export function verifyConnectionWebhook(request: Request) {
  const expected = process.env["ASAAS_CONNECTION_WEBHOOK_TOKEN"] ?? "";
  if (process.env["ASAAS_CONNECTION_ENV"] !== "production" || !validConnectionWebhookToken(expected)) return false;
  const received = request.headers.get("asaas-access-token") ?? "";
  const a = Buffer.from(expected), b = Buffer.from(received);
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

const customerSchema = z.object({ id: z.string().min(1), externalReference: z.string().nullish(), cpfCnpj: z.string(), deleted: z.boolean().optional() });
type ConnectionCustomer = z.infer<typeof customerSchema>;

export function assertCustomerOwner(customer: ConnectionCustomer, userId: string, cpf: string) {
  if (customer.deleted || customer.externalReference !== userId || customer.cpfCnpj.replace(/\D/g, "") !== cpf.replace(/\D/g, "")) {
    throw new Error("O cadastro do pagador precisa ser conferido pela equipe.");
  }
}

export async function verifyConnectionCustomer(customerId: string, userId: string, cpf: string) {
  const customer = customerSchema.parse(await asaasConnectionCall(`customers/${encodeURIComponent(customerId)}`));
  if (customer.id !== customerId) throw new Error("Identificação do pagador inválida.");
  assertCustomerOwner(customer, userId, cpf);
}

const remoteSubscriptionSchema = z.object({
  id: z.string().min(1), customer: z.string().min(1), externalReference: z.string().nullish(),
  value: z.number().nonnegative(), billingType: z.string(), cycle: z.string(),
  deleted: z.boolean().optional(),
});

/**
 * Asaas can represent conventional monthly Pix as a boleto invoice with a
 * Pix QR code. Preserve the user's requested method locally; this documented
 * compatibility is not permission to accept unrelated payment methods.
 */
export function matchesSubscriptionBillingType(requested: string | null, actual: string | null | undefined) {
  if (requested === "PIX") return actual === "PIX" || actual === "BOLETO";
  if (requested === "CREDIT_CARD") return actual === "CREDIT_CARD";
  return false;
}

export function assertRemoteSubscription(remote: z.infer<typeof remoteSubscriptionSchema>, externalId: string, referenceId: string, customerId: string, amountCents: number, method: string | null) {
  const mismatches: string[] = [];
  if (remote.id !== externalId) mismatches.push("identificador");
  if (remote.deleted) mismatches.push("excluída");
  if (remote.externalReference !== referenceId) mismatches.push("referência");
  if (remote.customer !== customerId) mismatches.push("cliente");
  if (!Number.isInteger(amountCents) || amountCents <= 0 || Math.round(remote.value * 100) !== amountCents) mismatches.push("valor");
  if (!matchesSubscriptionBillingType(method, remote.billingType)) mismatches.push("forma de pagamento");
  if (remote.cycle !== "MONTHLY") mismatches.push("periodicidade");
  if (mismatches.length) {
    // Only field labels, never actual provider IDs, CPF, email or values.
    throw new Error("A assinatura no Asaas não corresponde ao cadastro da Eternal: " + mismatches.join(", ") + ".");
  }
}

export async function verifyRemoteSubscription(externalId: string, referenceId: string, customerId: string, amountCents: number, method: string | null) {
  const remote = remoteSubscriptionSchema.parse(await asaasConnectionCall(`subscriptions/${encodeURIComponent(externalId)}`));
  assertRemoteSubscription(remote, externalId, referenceId, customerId, amountCents, method);
}

// Cancellation verifies ownership and identity, not price or method: an
// incorrect charge must still be cancellable by its rightful account owner.
const cancellationIdentitySchema = z.object({
  id: z.string().min(1), customer: z.string().min(1),
  externalReference: z.string().nullish(), deleted: z.boolean().optional(),
});
const cancellationListSchema = z.object({
  data: z.array(cancellationIdentitySchema), hasMore: z.boolean().optional(),
  totalCount: z.number().int().nonnegative().optional(),
});

export async function resolveConnectionCancellation(input: {
  referenceId: string; customerId: string; externalId: string | null;
}) {
  const { referenceId, customerId, externalId } = input;
  if (!referenceId || !customerId) throw new Error("Não foi possível identificar a assinatura com segurança.");
  const params = new URLSearchParams({
    externalReference: referenceId, customer: customerId, includeDeleted: "true", limit: "100",
  });
  const list = cancellationListSchema.parse(await asaasConnectionCall(`subscriptions?${params.toString()}`));
  if (list.hasMore || (list.totalCount !== undefined && list.totalCount !== list.data.length) || list.data.length !== 1) {
    throw new Error("Não foi possível localizar uma única assinatura no Asaas. Não foi feito cancelamento; procure a equipe.");
  }
  const candidate = list.data[0]!;
  const sameOwner = (row: z.infer<typeof cancellationIdentitySchema>) =>
    row.id === candidate.id && row.customer === customerId && row.externalReference === referenceId;
  if (!sameOwner(candidate) || (externalId && candidate.id !== externalId)) {
    throw new Error("O vínculo da assinatura não corresponde ao seu cadastro. Nenhuma cobrança foi cancelada.");
  }
  if (candidate.deleted === true) return { id: candidate.id, deleted: true };
  const remote = cancellationIdentitySchema.parse(await asaasConnectionCall(`subscriptions/${encodeURIComponent(candidate.id)}`));
  if (!sameOwner(remote)) throw new Error("Não foi possível confirmar o vínculo da assinatura.");
  return { id: remote.id, deleted: remote.deleted === true };
}

export function asaasConnectionProvider(): PaymentProvider {
  return {
    name: "asaas",
    async createCustomer({ name, email, cpf, userId }) {
      const digits = cpf.replace(/\D/g, "");
      // Never attach a different Eternal account to a customer just because CPF matches.
      const existing = z.object({ data: z.array(customerSchema) }).parse(await asaasConnectionCall(`customers?externalReference=${encodeURIComponent(userId)}`));
      if (existing.data.length > 1) throw new Error("Há mais de um cadastro de pagador. A equipe precisa verificar.");
      if (existing.data[0]) {
        const customer = existing.data[0];
        assertCustomerOwner(customer, userId, digits);
        await asaasConnectionCall(`customers/${encodeURIComponent(customer.id)}`, { method: "PUT", body: { notificationDisabled: false } });
        return customer.id;
      }
      const customer = customerSchema.parse(await asaasConnectionCall("customers", { method: "POST", body: { name, email, cpfCnpj: digits, externalReference: userId, notificationDisabled: false } }));
      assertCustomerOwner(customer, userId, digits);
      return customer.id;
    },
    async createSubscription({ customerId, amountCents, method, description, referenceId }) {
      if (!referenceId || !Number.isInteger(amountCents) || amountCents < 500) throw new Error("Assinatura inválida.");
      const existing = await asaasConnectionCall<{ data: { id: string }[] }>(`subscriptions?externalReference=${referenceId}`);
      if (existing.data.length > 1) throw new Error("Mais de uma assinatura encontrada; verificação manual necessária.");
      if (existing.data[0]) {
        await verifyRemoteSubscription(existing.data[0].id, referenceId, customerId, amountCents, method);
        return { externalId: existing.data[0].id };
      }
      const subscription = await asaasConnectionCall<{ id: string }>("subscriptions", { method: "POST", body: {
        customer: customerId, value: amountCents / 100, billingType: method, cycle: "MONTHLY",
        nextDueDate: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()),
        description, externalReference: referenceId,
      } });
      await verifyRemoteSubscription(subscription.id, referenceId, customerId, amountCents, method);
      return { externalId: subscription.id };
    },
    async firstInvoiceUrl(id) {
      const list = await asaasConnectionCall<{ data: { invoiceUrl?: string }[] }>(`subscriptions/${encodeURIComponent(id)}/payments`);
      return safeAsaasInvoice(list.data[0]?.invoiceUrl);
    },
    async cancelSubscription(id) {
      await asaasConnectionCall(`subscriptions/${encodeURIComponent(id)}`, { method: "DELETE" });
    },
    parseWebhook() { return null; }, // Connection webhooks have their own authenticated handler.
  };
}

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

/** Verify the immutable local association and the amount before calling the privileged RPC. */
export function assertVerifiedPayment(payment: z.infer<typeof paymentSchema>, expected: { subscriptionId: string; customerId: string; priceCents: number; billingType: string | null }) {
  if (payment.subscription !== expected.subscriptionId || payment.customer !== expected.customerId ||
      !matchesSubscriptionBillingType(expected.billingType, payment.billingType)) throw new Error("A cobrança não corresponde à assinatura.");
  if (payment.invoiceUrl) safeAsaasInvoice(payment.invoiceUrl);
  if (payment.status === "RECEIVED" || payment.status === "CONFIRMED") {
    // The original value excludes overdue interest; a discounted/underpaid charge cannot activate a plan.
    const original = Math.round((payment.originalValue ?? payment.value) * 100);
    const charged = Math.round(payment.value * 100);
    if (!payment.invoiceUrl || original !== expected.priceCents || charged < expected.priceCents || expected.priceCents <= 0) {
      throw new Error("Valor ou endereço da cobrança real não corresponde ao plano.");
    }
  }
}

/** Fetch current provider state; never trust a browser or webhook amount/status. */
export async function confirmConnectionPayment(db: Admin, paymentId: string, eventId?: string) {
  const raw = await asaasConnectionCall<{ externalReference?: unknown }>(`payments/${encodeURIComponent(paymentId)}`);
  const payment = paymentSchema.parse(raw);
  if (payment.id !== paymentId) return "ignored";
  if (!payment.subscription) {
    if (typeof raw.externalReference !== "string" || !raw.externalReference.startsWith("donation:")) return "ignored";
    const { reconcileDonation } = await import("../donations/asaas.server");
    return reconcileDonation(db, raw, eventId);
  }
  // The existing RPC also recognizes manual cash and chargeback reversal states.
  // Neither is evidence of a newly paid subscription for this hosted checkout.
  if (["RECEIVED_IN_CASH", "AWAITING_CHARGEBACK_REVERSAL"].includes(payment.status)) return "ignored";
  const columns = "*";
  const result = await db.from("subscriptions").select(columns)
    .eq("provider", "asaas").eq("external_id", payment.subscription).maybeSingle();
  if (result.error) throw result.error;
  let sub = result.data;
  if (!sub) {
    const remote = remoteSubscriptionSchema.parse(await asaasConnectionCall(`subscriptions/${encodeURIComponent(payment.subscription)}`));
    if (remote.id !== payment.subscription || !remote.externalReference || !z.string().uuid().safeParse(remote.externalReference).success) return "ignored";
    const pending = await db.from("subscriptions").select(columns).eq("id", remote.externalReference).eq("provider", "asaas").maybeSingle();
    if (pending.error) throw pending.error;
    sub = pending.data;
    if (!sub || (sub.external_id && sub.external_id !== payment.subscription) || remote.customer !== sub.external_customer_id) return "ignored";
  }
  if (!sub.external_customer_id) throw new Error("Cadastro do pagador ainda não conciliado.");
  const priceCents = contractPrice(sub);
  assertVerifiedPayment(payment, { subscriptionId: payment.subscription, customerId: sub.external_customer_id, priceCents, billingType: sub.billing_type });
  if (!sub.external_id) {
    await verifyRemoteSubscription(payment.subscription, sub.id, sub.external_customer_id, priceCents, sub.billing_type);
    const update = await db.from("subscriptions").update({ external_id: payment.subscription }).eq("id", sub.id).is("external_id", null);
    if (update.error) throw update.error;
    const linked = await db.from("subscriptions").select("external_id").eq("id", sub.id).single();
    if (linked.error) throw linked.error;
    if (linked.data.external_id !== payment.subscription) throw new Error("Assinatura alterada durante a conciliação.");
  }
  const apply = await db.rpc("apply_verified_asaas_payment", {
    p_subscription: sub.id, p_event_id: eventId ?? `check:${payment.id}:${payment.status}`,
    p_payment: payment,
  });
  if (apply.error) throw apply.error;
  return apply.data;
}
