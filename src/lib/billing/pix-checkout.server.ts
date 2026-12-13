import { z } from "zod";
import { asaasConnectionCall, assertVerifiedPayment, confirmConnectionPayment, paymentSchema, resolveConnectionCancellation, verifyRemoteSubscription } from "./asaas-connection.server";
import type { PixCheckout } from "./pix-types";

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];
const paymentIdSchema = z.string().regex(/^pay_[A-Za-z0-9_]+$/).max(100);
const paymentDetailsSchema = paymentSchema.extend({ deleted: z.boolean().optional() });
const paymentListSchema = z.object({
  data: z.array(z.object({ id: paymentIdSchema, status: z.string(), dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), deleted: z.boolean().optional() })),
  totalCount: z.number().int().nonnegative().optional(),
  hasMore: z.boolean().optional(),
});
const qrSchema = z.object({
  encodedImage: z.string().min(24).max(500_000).regex(/^[A-Za-z0-9+/]+={0,2}$/),
  payload: z.string().min(25).max(2048).refine(value => value.startsWith("000201") && !/[\x00-\x1f\x7f]/.test(value)),
  expirationDate: z.string().min(10).max(40),
});

export function parsePixQr(raw: unknown, now = Date.now()) {
  const qr = qrSchema.parse(raw);
  const image = Buffer.from(qr.encodedImage, "base64");
  if (image.length < 24 || image.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("Imagem Pix inválida.");
  // Asaas returns a Brazilian local timestamp without an offset in some responses.
  const stamp = qr.expirationDate.replace(" ", "T");
  const zoned = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(stamp) ? stamp + "-03:00" : stamp;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(zoned)) throw new Error("Validade do Pix inválida.");
  const expiry = Date.parse(zoned);
  if (!Number.isFinite(expiry) || expiry <= now) throw new Error("O código Pix expirou. Atualize a cobrança.");
  return { encodedImage: qr.encodedImage, payload: qr.payload, expiresAt: new Date(expiry).toISOString() };
}

type Identity = { subscriptionId: string; customerId: string; priceCents: number; billingType: "PIX" };

export function assertOpenPixPayment(payment: z.infer<typeof paymentDetailsSchema>, expectedId: string, expected: Identity) {
  if (payment.id !== expectedId || payment.deleted || !["PENDING", "OVERDUE"].includes(payment.status)) throw new Error("Esta cobrança não está disponível para pagamento.");
  assertVerifiedPayment(payment, expected);
  const original = Math.round((payment.originalValue ?? payment.value) * 100);
  const amountCents = Math.round(payment.value * 100);
  if (!Number.isInteger(expected.priceCents) || expected.priceCents <= 0 || original !== expected.priceCents || amountCents < expected.priceCents) {
    throw new Error("O valor da cobrança não corresponde ao plano.");
  }
  return amountCents;
}

async function ownedPix(db: Admin, userId: string, subscriptionId: string, forPayment: boolean) {
  const result = await db.from("subscriptions").select("id, plan, status, external_id, external_customer_id, cancel_at_period_end")
    .eq("id", subscriptionId).eq("user_id", userId).eq("provider", "asaas").eq("billing_type", "PIX").maybeSingle();
  if (result.error) throw result.error;
  const sub = result.data;
  if (!sub || !sub.external_customer_id) throw new Error("Assinatura Pix não localizada. Retome a contratação em Planos.");
  if (forPayment && (sub.cancel_at_period_end || !["pending", "active", "past_due"].includes(sub.status))) throw new Error("Esta assinatura não aceita novas cobranças.");
  if (!forPayment && !["pending", "active", "past_due", "paused", "canceled", "expired"].includes(sub.status)) throw new Error("Assinatura Pix indisponível.");
  const plan = await db.from("subscription_plans").select("price_cents").eq("id", sub.plan).single();
  if (plan.error) throw plan.error;
  const priceCents = plan.data.price_cents;
  if (priceCents == null || priceCents !== (sub.plan === "eternal" ? 500 : sub.plan === "eternal_sunshine" ? 1000 : -1)) throw new Error("O preço do plano precisa ser verificado.");
  let externalId = sub.external_id;
  // A retry can recover an older reservation without a new provider POST.
  if (!externalId) {
    const target = await resolveConnectionCancellation({ referenceId: sub.id, customerId: sub.external_customer_id, externalId: null });
    if (target.deleted) throw new Error("Esta assinatura foi encerrada no Asaas.");
    externalId = target.id;
  }
  // Existing canceled subscriptions can be checked for already-received payments,
  // but must not be offered another QR. The linked ID is trusted only with owner filters.
  if (forPayment || !sub.external_id) {
    await verifyRemoteSubscription(externalId, sub.id, sub.external_customer_id, priceCents, "PIX");
  }
  if (!sub.external_id) {
    const linked = await db.from("subscriptions").update({ external_id: externalId })
      .eq("id", sub.id).eq("user_id", userId).eq("provider", "asaas")
      .eq("external_customer_id", sub.external_customer_id).eq("cancel_at_period_end", false).is("external_id", null);
    if (linked.error) throw linked.error;
    const current = await db.from("subscriptions").select("external_id, external_customer_id, cancel_at_period_end")
      .eq("id", sub.id).eq("user_id", userId).eq("provider", "asaas").single();
    if (current.error) throw current.error;
    if (current.data.external_id !== externalId || current.data.external_customer_id !== sub.external_customer_id || current.data.cancel_at_period_end) throw new Error("A assinatura mudou durante a consulta.");
  }
  return { subscriptionId: externalId, customerId: sub.external_customer_id, priceCents, billingType: "PIX" as const };
}

async function listPayments(identity: Identity) {
  const list = paymentListSchema.parse(await asaasConnectionCall(`subscriptions/${encodeURIComponent(identity.subscriptionId)}/payments?limit=100`));
  if (list.hasMore || (list.totalCount !== undefined && list.totalCount !== list.data.length)) throw new Error("A lista de cobranças precisa ser conciliada.");
  return list.data;
}

/** No POST to Asaas: read and display the oldest outstanding invoice only. */
export async function getExistingSubscriptionPix(db: Admin, userId: string, subscriptionId: string, requestedPaymentId?: string): Promise<PixCheckout> {
  const identity = await ownedPix(db, userId, subscriptionId, true);
  const list = await listPayments(identity);
  const open = list.filter(payment => !payment.deleted && ["PENDING", "OVERDUE"].includes(payment.status));
  // A history row refers to one exact invoice. Never silently substitute another.
  const payable = requestedPaymentId
    ? open.find(payment => payment.id === paymentIdSchema.parse(requestedPaymentId))
    : open.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id))[0];
  if (requestedPaymentId && !payable) throw new Error("Esta cobrança não está em aberto nesta assinatura.");
  if (!payable) return { kind: "empty" };
  const payment = paymentDetailsSchema.parse(await asaasConnectionCall(`payments/${encodeURIComponent(payable.id)}`));
  const amountCents = assertOpenPixPayment(payment, payable.id, identity);
  let qr;
  try {
    qr = parsePixQr(await asaasConnectionCall(`payments/${encodeURIComponent(payment.id)}/pixQrCode`));
  } catch {
    throw new Error("O Asaas não disponibilizou um QR Code válido para esta cobrança. Atualize o Pix ou confira se há uma chave Pix cadastrada no Asaas. Nenhuma nova cobrança foi criada.");
  }
  return { kind: "ready", charge: { paymentId: payment.id, amountCents, dueDate: payment.dueDate, ...qr } };
}

/** Explicit check only. Ownership is checked before the provider call;
 * the selected payment must be part of that subscription's own invoice list. */
export async function checkExistingSubscriptionPix(db: Admin, userId: string, subscriptionId: string, paymentId: string) {
  const identity = await ownedPix(db, userId, subscriptionId, false);
  const list = await listPayments(identity);
  const item = list.find(row => row.id === paymentId);
  if (!item || item.deleted) throw new Error("Cobrança Pix não localizada nesta assinatura.");
  const payment = paymentDetailsSchema.parse(await asaasConnectionCall(`payments/${encodeURIComponent(item.id)}`));
  if (payment.id !== item.id || payment.deleted) throw new Error("Cobrança indisponível.");
  assertVerifiedPayment(payment, identity);
  if (["RECEIVED", "CONFIRMED", "REFUNDED", "CHARGEBACK_REQUESTED", "CHARGEBACK_DISPUTE", "OVERDUE"].includes(payment.status)) {
    await confirmConnectionPayment(db, payment.id);
  }
  // The browser reads verified local status after this call; it never grants benefits.
  return { ok: true };
}
