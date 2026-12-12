import type { BillingMethod, PlanId } from "./provider.server";
import { asaasConnectionCall, asaasConnectionProvider, assertLiveBillingReady } from "./asaas-connection.server";

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

export async function productionCheckout(db: Admin, userId: string, email: string, input: { plan: PlanId; method: BillingMethod; cpf: string }) {
  assertLiveBillingReady();
  const provider = asaasConnectionProvider();
  const plan = await db.from("subscription_plans").select("id, name, price_cents").eq("id", input.plan).single();
  if (plan.error) throw plan.error;
  if (plan.data.price_cents !== (input.plan === "eternal" ? 500 : 1000)) throw new Error("O preço do plano precisa ser verificado pela equipe.");
  const active = await db.from("subscriptions").select("id, plan, status, external_id, billing_type")
    .eq("user_id", userId).eq("provider", "asaas").in("status", ["active", "pending", "past_due", "paused"]);
  if (active.error) throw active.error;
  if (active.data.some(s => s.status !== "pending")) throw new Error("Gerencie ou cancele a assinatura atual antes de iniciar outra.");
  const pending = active.data.find(s => s.status === "pending");
  if (pending) {
    if (pending.plan !== input.plan || pending.billing_type !== input.method) throw new Error("Você já tem uma assinatura aguardando pagamento. Gerencie-a em Minha assinatura.");
    let externalId = pending.external_id;
    if (!externalId) {
      const remote = await asaasConnectionCall<{ data: { id: string }[] }>(`subscriptions?externalReference=${pending.id}`);
      externalId = remote.data[0]?.id ?? null;
      if (!externalId) throw new Error("A tentativa anterior ainda precisa ser verificada. Nenhuma nova cobrança foi criada; procure a equipe.");
      const update = await db.from("subscriptions").update({ external_id: externalId }).eq("id", pending.id);
      if (update.error) throw update.error;
    }
    const url = await provider.firstInvoiceUrl(externalId);
    if (!url) throw new Error("A cobrança ainda não está disponível. Tente consultar novamente.");
    return { url };
  }
  // The partial unique index makes exactly one concurrent request the creator.
  const reserved = await db.from("subscriptions").insert({ user_id: userId, plan: input.plan, provider: "asaas", status: "pending", billing_type: input.method }).select("id").single();
  if (reserved.error) {
    if (reserved.error.code === "23505") throw new Error("Uma assinatura já está sendo preparada. Consulte Minha assinatura.");
    throw reserved.error;
  }
  const profile = await db.from("profiles").select("username, display_name").eq("id", userId).single();
  if (profile.error) throw profile.error;
  const stored = await db.from("billing_customers").select("external_customer_id").eq("user_id", userId).eq("provider", "asaas").maybeSingle();
  if (stored.error) throw stored.error;
  const customerId = stored.data?.external_customer_id ?? await provider.createCustomer({ name: profile.data.display_name || profile.data.username, email, cpf: input.cpf, userId });
  // Pix customers must receive the new payment link every cycle.
  if (stored.data) await asaasConnectionCall(`customers/${customerId}`, { method: "PUT", body: { notificationDisabled: false } });
  const customer = await db.from("billing_customers").upsert({ user_id: userId, provider: "asaas", external_customer_id: customerId });
  if (customer.error) throw customer.error;
  const subscription = await provider.createSubscription({ customerId, amountCents: plan.data.price_cents!, method: input.method, description: `Eternal — ${plan.data.name} (mensal)`, userId, referenceId: reserved.data.id });
  const saved = await db.from("subscriptions").update({ external_id: subscription.externalId, external_customer_id: customerId }).eq("id", reserved.data.id);
  if (saved.error) throw saved.error;
  const url = await provider.firstInvoiceUrl(subscription.externalId);
  if (!url) throw new Error("A assinatura foi preparada; consulte novamente para abrir a cobrança.");
  return { url };
}