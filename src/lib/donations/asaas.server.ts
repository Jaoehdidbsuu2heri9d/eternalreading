import { z } from "zod";
import { asaasConnectionCall, assertLiveBillingReady, paymentSchema, safeAsaasInvoice } from "../billing/asaas-connection.server";
import { parsePixQr } from "../billing/pix-checkout.server";
import type { PixCheckout } from "../billing/pix-types";

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];
type Donation = { id: string; external_customer_id: string; amount_cents: number };
const paymentId = z.string().regex(/^pay_[A-Za-z0-9_]+$/).max(100);
const donationSchema = paymentSchema.extend({
  id: paymentId,
  externalReference: z.string().regex(/^donation:[0-9a-f-]{36}$/),
  deleted: z.boolean().optional(),
  refunds: z.array(z.object({ status: z.string() })).nullish(),
});

export function verifiedDonation(raw: unknown, expected?: Donation) {
  const payment = donationSchema.parse(raw);
  if (payment.subscription != null || payment.billingType !== "PIX" ||
      (expected && (payment.customer !== expected.external_customer_id ||
        payment.externalReference !== "donation:" + expected.id ||
        Math.round(payment.value * 100) !== expected.amount_cents ||
        Math.round((payment.originalValue ?? payment.value) * 100) !== expected.amount_cents))) {
    throw new Error("A cobrança não corresponde à contribuição.");
  }
  if (payment.invoiceUrl) safeAsaasInvoice(payment.invoiceUrl);
  const { refunds, ...snapshot } = payment;
  return { ...snapshot, partialRefund: !!refunds?.some(r => r.status === "DONE" || r.status === "PENDING") };
}

export async function createDonationCharge(donation: Donation) {
  assertLiveBillingReady();
  const dueDate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" })
    .format(new Date(Date.now() + 3 * 86400000));
  const raw = await asaasConnectionCall("payments", { method: "POST", body: {
    customer: donation.external_customer_id, billingType: "PIX", value: donation.amount_cents / 100,
    dueDate, description: "Contribuição única para a Eternal Reading", externalReference: "donation:" + donation.id,
  }});
  return verifiedDonation(raw, donation).id;
}

// Only called with a fresh production GET. The RPC checks the locked local reservation.
export async function reconcileDonation(db: Admin, raw: unknown, eventId?: string) {
  const payment = verifiedDonation(raw);
  const result = await db.rpc("apply_verified_donation", {
    p_event_id: eventId ?? ["check", payment.id, payment.status, !!payment.deleted, payment.partialRefund].join(":"),
    p_payment: payment,
  });
  if (result.error) throw result.error;
  return result.data;
}

export async function existingDonationPix(db: Admin, userId: string, id: string, checkOnly: boolean): Promise<PixCheckout> {
  const { data: row, error } = await db.from("donations").select("id,external_customer_id,external_id,status,amount_cents")
    .eq("id", id).eq("user_id", userId).eq("provider", "asaas_live").maybeSingle();
  if (error) throw error;
  if (!row || !row.external_customer_id) throw new Error("Contribuição indisponível. Confira o histórico em instantes.");
  if (row.status !== "pending") return { kind: "empty" };
  const expected = { ...row, external_customer_id: row.external_customer_id };
  let pid = row.external_id;
  if (!pid) {
    // A timeout after POST must never trigger another payment creation.
    const query = new URLSearchParams({ externalReference: "donation:" + id, customer: row.external_customer_id });
    const list = z.object({ data: z.array(z.object({ id: paymentId })), hasMore: z.boolean().optional(),
      totalCount: z.number().optional() }).parse(await asaasConnectionCall("payments?" + query));
    if (list.hasMore || list.data.length !== 1 || (list.totalCount ?? 1) !== 1) {
      throw new Error("Ainda não foi possível identificar uma única cobrança. Consulte o histórico ou procure o suporte.");
    }
    pid = list.data[0]!.id;
  }
  const raw = await asaasConnectionCall("payments/" + paymentId.parse(pid));
  const payment = verifiedDonation(raw, expected);
  if (payment.id !== pid) throw new Error("Identificação da cobrança inválida.");
  const status = await reconcileDonation(db, raw);
  if (checkOnly || status !== "pending" || payment.status !== "PENDING" || payment.deleted || payment.partialRefund) return { kind: "empty" };
  const qr = parsePixQr(await asaasConnectionCall("payments/" + pid + "/pixQrCode"));
  return { kind: "ready", charge: { paymentId: pid, amountCents: row.amount_cents, dueDate: payment.dueDate, ...qr } };
}
