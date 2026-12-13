import type { BillingMethod, PlanId } from "./provider.server";
import { assertReservationPrice, contractPrice, quotedCatalogPrice } from "./contract-price";
import { asaasConnectionCall, asaasConnectionProvider, assertLiveBillingReady, verifyConnectionCustomer, verifyRemoteSubscription } from "./asaas-connection.server";

const UNBOUND_RESERVATION_GRACE_MS = 5 * 60_000;

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

export async function productionCheckout(db: Admin, userId: string, email: string, input: { plan: PlanId; method: BillingMethod; cpf: string; expectedPriceCents: number }) {
  assertLiveBillingReady();
  const provider = asaasConnectionProvider();
  const plan = await db.from("subscription_plans").select("id, name, price_cents").eq("id", input.plan).single();
  if (plan.error) throw plan.error;
  const quoted = quotedCatalogPrice(input.plan, plan.data.price_cents, input.expectedPriceCents);
  const active = await db.from("subscriptions").select("*")
    .eq("user_id", userId).eq("provider", "asaas").in("status", ["active", "pending", "past_due", "paused"]);
  if (active.error) throw active.error;
  if (active.data.some(s => s.status !== "pending")) throw new Error("Gerencie ou cancele a assinatura atual antes de iniciar outra.");
  let pending = active.data.find(s => s.status === "pending");
  if (pending && !pending.external_id && !pending.external_customer_id) {
    // A failed checkout from an older build can leave a local reservation.
    // No provider subscription request is allowed before binding the customer.
    // Only reclaim a stale, still-unbound reservation on an explicit checkout.
    const cutoff = new Date(Date.now() - UNBOUND_RESERVATION_GRACE_MS).toISOString();
    if (pending.created_at >= cutoff) throw new Error("Uma tentativa ainda está sendo preparada. Aguarde alguns minutos ou cancele a tentativa pendente em Minha assinatura.");
    const released = await db.from("subscriptions").update({ status: "expired" })
      .eq("id", pending.id).eq("user_id", userId).eq("provider", "asaas")
      .eq("status", "pending").is("external_id", null).is("external_customer_id", null)
      .lt("created_at", cutoff).select("id").maybeSingle();
    if (released.error) throw released.error;
    if (!released.data) throw new Error("A tentativa anterior mudou de estado. Consulte Minha assinatura antes de tentar novamente.");
    pending = undefined;
  }
  if (pending) {
    if (pending.plan !== input.plan || pending.billing_type !== input.method) throw new Error("Você já tem uma assinatura aguardando pagamento. Gerencie-a em Minha assinatura.");
    if (!pending.external_customer_id) throw new Error("Cadastro pendente ainda não conciliado. Procure a equipe antes de tentar novamente.");
    const pendingPrice = contractPrice(pending);
    await verifyConnectionCustomer(pending.external_customer_id, userId, input.cpf);
    let externalId = pending.external_id;
    if (!externalId) {
      const remote = await asaasConnectionCall<{ data: { id: string }[] }>(`subscriptions?externalReference=${pending.id}`);
      if (remote.data.length > 1) throw new Error("Assinaturas duplicadas precisam ser verificadas pela equipe.");
      externalId = remote.data[0]?.id ?? null;
      if (!externalId) throw new Error("A tentativa anterior ainda precisa ser verificada. Nenhuma nova cobrança foi criada; procure a equipe.");
      await verifyRemoteSubscription(externalId, pending.id, pending.external_customer_id, pendingPrice, input.method);
      const update = await db.from("subscriptions").update({ external_id: externalId }).eq("id", pending.id).eq("user_id", userId).eq("provider", "asaas").eq("external_customer_id", pending.external_customer_id).is("external_id", null);
      if (update.error) throw update.error;
      const linked = await db.from("subscriptions").select("external_id, external_customer_id").eq("id", pending.id).eq("user_id", userId).eq("provider", "asaas").single();
      if (linked.error) throw linked.error;
      if (linked.data.external_id !== externalId || linked.data.external_customer_id !== pending.external_customer_id) {
        throw new Error("Assinatura alterada durante a conciliação. Consulte Minha assinatura.");
      }
    }
    await verifyRemoteSubscription(externalId, pending.id, pending.external_customer_id, pendingPrice, input.method);
    if (input.method === "PIX") return { kind: "pix" as const, url: null, subscriptionId: pending.id };
    const url = await provider.firstInvoiceUrl(externalId);
    if (!url) throw new Error("A cobrança ainda não está disponível. Tente consultar novamente.");
    return { kind: "card" as const, url, subscriptionId: pending.id };
  }
  // The partial unique index makes exactly one concurrent request the creator.
  const reserved = await db.from("subscriptions").insert({ user_id: userId, plan: input.plan, provider: "asaas", status: "pending", billing_type: input.method }).select("*").single();
  if (reserved.error) {
    if (reserved.error.code === "23505") throw new Error("Uma assinatura já está sendo preparada. Consulte Minha assinatura.");
    throw reserved.error;
  }
  let customerId: string;
  try {
    // Do not call Asaas if the catalog changed during reservation.
    assertReservationPrice(reserved.data, quoted);
    const profile = await db.from("profiles").select("username, display_name").eq("id", userId).single();
    if (profile.error) throw profile.error;
    const stored = await db.from("billing_customers").select("external_customer_id").eq("user_id", userId).eq("provider", "asaas").maybeSingle();
    if (stored.error) throw stored.error;
    customerId = stored.data?.external_customer_id ?? await provider.createCustomer({ name: profile.data.display_name || profile.data.username, email, cpf: input.cpf, userId });
    // Pix customers must receive the new payment link every cycle.
    if (stored.data) {
      await verifyConnectionCustomer(customerId, userId, input.cpf);
      await asaasConnectionCall(`customers/${encodeURIComponent(customerId)}`, { method: "PUT", body: { notificationDisabled: false } });
    }
    const customer = await db.from("billing_customers").upsert({ user_id: userId, provider: "asaas", external_customer_id: customerId });
    if (customer.error) throw customer.error;
    // Persist the verified customer before making the non-idempotent provider request.
    const bound = await db.from("subscriptions").update({ external_customer_id: customerId }).eq("id", reserved.data.id).eq("status", "pending").select("id").single();
    if (bound.error) throw bound.error;
  } catch (error) {
    // This block ends before createSubscription. Release only this attempt if it
    // is still pending and unbound; never clear an uncertain remote subscription.
    const released = await db.from("subscriptions").update({ status: "expired" })
      .eq("id", reserved.data.id).eq("user_id", userId).eq("provider", "asaas")
      .eq("status", "pending").is("external_id", null).is("external_customer_id", null);
    if (released.error) console.error("Could not release unbound checkout reservation");
    throw error;
  }
  const subscription = await provider.createSubscription({ customerId, amountCents: quoted, method: input.method, description: `Eternal — ${plan.data.name} (mensal)`, userId, referenceId: reserved.data.id });
  const saved = await db.from("subscriptions").update({ external_id: subscription.externalId, external_customer_id: customerId }).eq("id", reserved.data.id);
  if (saved.error) throw saved.error;
  if (input.method === "PIX") return { kind: "pix" as const, url: null, subscriptionId: reserved.data.id };
  const url = await provider.firstInvoiceUrl(subscription.externalId);
  if (!url) throw new Error("A assinatura foi preparada; consulte novamente para abrir a cobrança.");
  return { kind: "card" as const, url, subscriptionId: reserved.data.id };
}