import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

import type { PaymentProvider } from "./provider.server";

const paymentSchema = z.object({
  id: z.string().min(1), subscription: z.string().nullish(), status: z.string(),
  value: z.number().nonnegative(), originalValue: z.number().nullish(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), billingType: z.string().nullish(),
  invoiceUrl: z.string().url().nullish(),
});

export async function asaasConnectionCall<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const key = process.env["ASAAS_CONNECTION_KEY"], token = process.env["LOVABLE_API_KEY"];
  if (!key || !token) throw new Error("Asaas não está conectado ao site.");
  const response = await fetch(`https://connector-gateway.lovable.dev/asaas/${path}`, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${token}`, "X-Connection-Api-Key": key, "Content-Type": "application/json" },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    const body = await response.text();
    console.error(`Asaas [${response.status}]: ${body}`);
    throw new Error(`Asaas recusou a solicitação (${response.status}). Nenhuma nova tentativa de cobrança será feita automaticamente.`);
  }
  return await response.json() as T;
}

export function safeAsaasInvoice(value: string | null | undefined) {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== "https:" || !(url.hostname === "asaas.com" || url.hostname.endsWith(".asaas.com"))) {
    throw new Error("Endereço de pagamento inválido.");
  }
  return url.href;
}

export function assertLiveBillingReady() {
  if (process.env["ASAAS_LIVE_BILLING_ENABLED"] !== "true") {
    throw new Error("As assinaturas reais estão em preparação. Nenhuma cobrança foi criada.");
  }
  if (!process.env["ASAAS_CONNECTION_KEY"] || !process.env["LOVABLE_API_KEY"] || !process.env["ASAAS_CONNECTION_WEBHOOK_TOKEN"]) {
    throw new Error("A confirmação dos pagamentos ainda não está configurada. Nenhuma cobrança foi criada.");
  }
}

export function verifyConnectionWebhook(request: Request) {
  const expected = process.env["ASAAS_CONNECTION_WEBHOOK_TOKEN"] ?? "";
  const received = request.headers.get("asaas-access-token") ?? "";
  const a = Buffer.from(expected), b = Buffer.from(received);
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

export function asaasConnectionProvider(): PaymentProvider {
  return {
    name: "asaas",
    async createCustomer({ name, email, cpf }) {
      const digits = cpf.replace(/\D/g, "");
      const existing = await asaasConnectionCall<{ data: { id: string }[] }>(`customers?cpfCnpj=${encodeURIComponent(digits)}`);
      if (existing.data[0]) {
        await asaasConnectionCall(`customers/${existing.data[0].id}`, { method: "PUT", body: { notificationDisabled: false } });
        return existing.data[0].id;
      }
      const customer = await asaasConnectionCall<{ id: string }>("customers", { method: "POST", body: { name, email, cpfCnpj: digits, notificationDisabled: false } });
      return customer.id;
    },
    async createSubscription({ customerId, amountCents, method, description, referenceId }) {
      if (!referenceId || !Number.isInteger(amountCents) || amountCents < 500) throw new Error("Assinatura inválida.");
      const existing = await asaasConnectionCall<{ data: { id: string }[] }>(`subscriptions?externalReference=${referenceId}`);
      if (existing.data[0]) return { externalId: existing.data[0].id };
      const subscription = await asaasConnectionCall<{ id: string }>("subscriptions", { method: "POST", body: {
        customer: customerId, value: amountCents / 100, billingType: method, cycle: "MONTHLY",
        nextDueDate: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()),
        description, externalReference: referenceId,
      } });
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

/** Fetches the provider's current state, never trusts a browser or webhook amount/status. */
export async function confirmConnectionPayment(db: Admin, paymentId: string, eventId?: string) {
  const payment = paymentSchema.parse(await asaasConnectionCall(`payments/${encodeURIComponent(paymentId)}`));
  if (!payment.subscription) return "ignored";
  const result = await db.from("subscriptions").select("id, user_id, external_id")
    .eq("provider", "asaas").eq("external_id", payment.subscription).maybeSingle();
  if (result.error) throw result.error;
  let sub = result.data;
  if (!sub) {
    const remote = await asaasConnectionCall<{ externalReference?: string }>(`subscriptions/${encodeURIComponent(payment.subscription)}`);
    if (!remote.externalReference || !z.string().uuid().safeParse(remote.externalReference).success) return "ignored";
    const pending = await db.from("subscriptions").select("id, user_id, external_id").eq("id", remote.externalReference).eq("provider", "asaas").maybeSingle();
    if (pending.error) throw pending.error;
    sub = pending.data;
    if (!sub || (sub.external_id && sub.external_id !== payment.subscription)) return "ignored";
    const update = await db.from("subscriptions").update({ external_id: payment.subscription }).eq("id", sub.id).is("external_id", null);
    if (update.error) throw update.error;
  }
  const apply = await db.rpc("apply_verified_asaas_payment", {
    p_subscription: sub.id, p_event_id: eventId ?? `check:${payment.id}:${payment.status}`,
    p_payment: payment,
  });
  if (apply.error) throw apply.error;
  return apply.data;
}